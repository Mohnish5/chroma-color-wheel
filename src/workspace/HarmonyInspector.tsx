import { useState, useSyncExternalStore } from 'react'
import { Copy } from 'lucide-react'
import { formats, fromHex, rgbString } from '../color/color'
import {
  harmonyPalette,
  hueFamilies,
  relationships,
  variations,
  type HarmonySettings,
} from '../color/harmony'
import type { Instrument } from '../interaction/instrument'
import type { Sample } from '../interaction/pick'

const copyFormats = ['HEX', 'RGB', 'HSL'] as const
export type HarmonyCopyFormat = (typeof copyFormats)[number]

function colorCode(code: string, format: HarmonyCopyFormat) {
  if (format === 'HEX') return code
  const color = fromHex(code)
  if (format === 'RGB') return rgbString(color)
  const { h = 0, s, l } = formats(color).hsl
  const round = (value: number) => Number(value.toFixed(4))
  return `hsl(${round(h)} ${round(s * 100)}% ${round(l * 100)}%)`
}

function Choices<T extends string | number>({
  label,
  value,
  options,
  change,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  change: (value: T) => void
}) {
  return (
    <label className={label === 'Relationship' ? 'mix-field harmony-wide' : 'mix-field'}>
      <span>{label}</span>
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

type Props = {
  tool: Instrument
  selected?: Sample
  format: HarmonyCopyFormat
  setFormat: (format: HarmonyCopyFormat) => void
}

const degreeOptions = Array.from({ length: 11 }, (_, index) => ({
  value: index + 1,
  label: (index + 1) * 30 + '°',
}))
const options = <T extends string | number>(values: readonly T[]) =>
  values.map((value) => ({ value, label: String(value) }))

export function HarmonyInspector({ tool, selected, format, setFormat }: Props) {
  const key = useSyncExternalStore(tool.subscribe, tool.rearKey)
  const { settings, colors } = tool.rearPlate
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
  const palette = harmonyPalette(settings, key, colors)
  const update = (change: Partial<HarmonySettings>) => tool.setHarmony({ ...settings, ...change })
  const [feedback, setFeedback] = useState<{ message: string; fallback?: string }>({ message: '' })

  async function copy(value: string, description: string) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback({ message: description + ' copied' })
    } catch {
      setFeedback({
        message: 'Clipboard unavailable. Select the text below and copy it manually.',
        fallback: value,
      })
    }
  }

  return (
    <aside className="mix-inspector harmony-inspector" aria-labelledby="harmony-title">
      <h2 id="harmony-title">Harmony</h2>
      <fieldset className="harmony-settings" disabled={tool.flipping}>
        <Choices<HarmonySettings['model']>
          label="Color model"
          value={model}
          options={[
            { value: 'ryb', label: 'RYB' },
            { value: 'rgb', label: 'RGB (HSL)' },
          ]}
          change={(model) => update({ model })}
        />
        <Choices
          label="Key color"
          value={key}
          options={families.map((family) => ({ label: family.name, value: family.index }))}
          change={(index) => tool.setRearKey(index)}
        />
        <Choices<HarmonySettings['relationship']>
          label="Relationship"
          value={relationship}
          options={(Object.keys(relationships) as HarmonySettings['relationship'][]).map(
            (value) => ({ value, label: relationships[value][0] }),
          )}
          change={(relationship) => update({ relationship })}
        />
        <Choices<HarmonySettings['diagram']>
          label="Diagram"
          value={diagram}
          options={[
            { value: 'focused', label: 'Focused' },
            { value: 'reference', label: 'Reference' },
          ]}
          change={(diagram) => update({ diagram })}
        />
        <p className="harmony-wide">{relationships[relationship][1]}</p>
        {relationship === 'analogous' && (
          <>
            <Choices
              label="Number of colors"
              value={analogousCount}
              options={options([3, 4, 5] as const)}
              change={(analogousCount) => update({ analogousCount })}
            />
            <Choices<1 | 2>
              label="Neighbor spacing"
              value={analogousWidth}
              options={[
                { value: 1, label: '30°' },
                { value: 2, label: '60°' },
              ]}
              change={(analogousWidth) => update({ analogousWidth })}
            />
          </>
        )}
        {relationship === 'tetradic' && (
          <Choices
            label="Pair spacing"
            value={spacing}
            options={degreeOptions.slice(0, 5)}
            change={(spacing) => update({ spacing })}
          />
        )}
        {relationship === 'custom' && (
          <section className="harmony-wide custom-offsets" aria-label="Custom offsets">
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
        {relationship === 'monochromatic' ? (
          <p className="harmony-wide">Pure hue, tint, tone and shade</p>
        ) : (
          <Choices<HarmonySettings['variation']>
            label="Palette variation"
            value={variation}
            options={variations.map((label, value) => ({
              label,
              value: value as HarmonySettings['variation'],
            }))}
            change={(variation) => update({ variation })}
          />
        )}
        <label className="mix-field harmony-wide">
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
      </fieldset>
      <section className="harmony-results" aria-label="Harmony palette">
        <div className="harmony-copy">
          <Choices
            label="Copy format"
            value={format}
            options={options(copyFormats)}
            change={setFormat}
          />
          <button
            type="button"
            className="harmony-copy-all"
            onClick={() =>
              void copy(palette.map((color) => colorCode(color.hex, format)).join('\n'), 'Palette')
            }
          >
            Copy palette
          </button>
        </div>
        <ul className="harmony-palette">
          {palette.map((color) => (
            <li key={color.id}>
              <span
                className="harmony-chip"
                style={{ backgroundColor: color.hex }}
                aria-hidden="true"
              />
              <span>
                {color.name}
                <br />
                <code>{color.hex}</code>
              </span>
              <button
                type="button"
                aria-label={`Copy ${color.name} ${format}`}
                onClick={() => void copy(colorCode(color.hex, format), color.name)}
              >
                <Copy />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {selected?.harmony && (
        <section className="harmony-selection" aria-label="Selected rear color">
          <h3>{selected.name}</h3>
          {copyFormats.map((encoding) => (
            <div className="mix-code" key={encoding}>
              <span>{encoding}</span>
              <code>{colorCode(selected.hex, encoding)}</code>
              <button
                type="button"
                aria-label={'Copy selected ' + encoding}
                onClick={() => void copy(colorCode(selected.hex, encoding), encoding)}
              >
                <Copy />
              </button>
            </div>
          ))}
        </section>
      )}
      <p role="status" className="mix-status">
        {feedback.message}
      </p>
      {feedback.fallback && (
        <textarea
          readOnly
          aria-label="Color values to copy"
          value={feedback.fallback}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </aside>
  )
}
