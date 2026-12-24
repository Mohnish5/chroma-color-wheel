import { useSyncExternalStore } from 'react'
import { hueFamilies, relationships, variations, type HarmonySettings } from '../color/harmony'
import type { Instrument } from '../interaction/instrument'
import { Disclosure } from './layout'

function Choices<T extends string | number>({
  label,
  compact,
  value,
  options,
  change,
}: {
  label: string
  compact?: string
  value: T
  options: readonly { value: T; label: string }[]
  change: (value: T) => void
}) {
  return (
    <label className={compact ? 'field inline-field' : 'field'}>
      <span>{compact ?? label}</span>
      <select
        aria-label={label}
        value={String(value)}
        onChange={(event) => {
          const option = options[event.target.selectedIndex]
          if (option) change(option.value)
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}


const degreeOptions = Array.from({ length: 11 }, (_, index) => ({
  value: index + 1,
  label: (index + 1) * 30 + '°',
}))
const options = <T extends string | number>(values: readonly T[]) =>
  values.map((value) => ({ value, label: String(value) }))

export function HarmonyControls({ tool }: { tool: Instrument }) {
  const key = useSyncExternalStore(tool.subscribe, tool.rearKey)
  const { settings } = tool.rearPlate
  const {
    model,
    relationship,
    diagram,
    variation,
    strength,
    analogousCount,
    analogousWidth,
    spacing,
    custom,
  } = settings
  const families = hueFamilies(model)
  const update = (change: Partial<HarmonySettings>) => tool.setHarmony({ ...settings, ...change })
  return (
      <fieldset className="settings harmony-settings" disabled={tool.flipping}>
        <Choices<HarmonySettings['model']>
          label="Color model"
          compact="Model"
          value={model}
          options={[
            { value: 'ryb', label: 'RYB' },
            { value: 'rgb', label: 'RGB (HSL)' },
          ]}
          change={(model) => update({ model })}
        />
        <Choices
          label="Key color"
          compact="Key color"
          value={key}
          options={families.map((family) => ({ label: family.name, value: family.index }))}
          change={(index) => tool.setRearKey(index)}
        />
        <Choices<HarmonySettings['relationship']>
          label="Relationship"
          value={relationship}
          options={(Object.keys(relationships) as HarmonySettings['relationship'][]).map(
            (value) => ({ value, label: value === 'doubleSplit' ? 'Double split' : relationships[value][0] }),
          )}
          change={(relationship) => update({ relationship })}
        />
        <p className="note">{relationships[relationship][1]}</p>
        {relationship === 'analogous' && (
          <div className="analogous-options">
            <Choices
              label="Number of colors"
              compact="Colors"
              value={analogousCount}
              options={options([3, 4, 5] as const)}
              change={(analogousCount) => update({ analogousCount })}
            />
            <Choices<1 | 2>
              label="Neighbor spacing"
              compact="Spacing"
              value={analogousWidth}
              options={[
                { value: 1, label: '30°' },
                { value: 2, label: '60°' },
              ]}
              change={(analogousWidth) => update({ analogousWidth })}
            />
          </div>
        )}
        {relationship === 'tetradic' && (
          <Choices
            label="Pair spacing"
            compact="Pair spacing"
            value={spacing}
            options={degreeOptions.slice(0, 5)}
            change={(spacing) => update({ spacing })}
          />
        )}
        {relationship === 'custom' && (
          <section className="note custom-offsets" aria-label="Custom offsets">
            {custom.map((offset, index) => (
              <div key={index}>
                <Choices
                  label={'Offset ' + (index + 1)}
                  value={offset}
                  options={degreeOptions.filter(
                    (item) => item.value === offset || !custom.includes(item.value),
                  )}
                  change={(value) =>
                    update({ custom: custom.map((point, i) => (i === index ? value : point)) })
                  }
                />
                <button
                  type="button"
                  aria-label={'Remove offset ' + (index + 1)}
                  onClick={() => update({ custom: custom.filter((_, i) => i !== index) })}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              disabled={custom.length === degreeOptions.length}
              onClick={() => {
                const next = degreeOptions.find((item) => !custom.includes(item.value))
                if (next) update({ custom: [...custom, next.value] })
              }}
            >
              Add offset
            </button>
          </section>
        )}
        <Disclosure section="harmonyAdvanced" label="Advanced" className="harmony-advanced">
          <Choices<HarmonySettings['diagram']>
            label="Diagram"
            compact="Diagram"
            value={diagram}
            options={[
              { value: 'focused', label: 'Focused' },
              { value: 'reference', label: 'Reference' },
            ]}
            change={(diagram) => update({ diagram })}
          />
          {relationship === 'monochromatic' ? (
            <p className="note">Pure hue, tint, tone and shade</p>
          ) : (
            <Choices<HarmonySettings['variation']>
              label="Palette variation"
              compact="Palette"
              value={variation}
              options={variations.map((label, value) => ({
                label,
                value: value as HarmonySettings['variation'],
              }))}
              change={(variation) => update({ variation })}
            />
          )}
          <label className="field note">
            <span>
              Variation strength <output>{Math.round(strength * 100)}%</output>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(strength * 100)}
              aria-label="Variation strength"
              onChange={(event) => update({ strength: event.target.valueAsNumber / 100 })}
            />
          </label>
        </Disclosure>
      </fieldset>

  )
}
