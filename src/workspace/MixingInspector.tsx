import { useState } from 'react'
import { Copy } from 'lucide-react'
import { fromHex, hex, rgbString } from '../color/color'
import { additives, models, type Model } from '../color/mixing'
import { ryb } from '../color/ryb'
import { nearestValue } from '../color/value'
import type { Instrument } from '../interaction/instrument'
import type { Sample } from '../interaction/pick'

function Swatch({ label, name, color }: { label: string; name: string; color: string }) {
  return (
    <div className="mix-swatch">
      <dt>{label}</dt>
      <dd>
        <span aria-hidden="true" style={{ backgroundColor: color }} />
        {name}
      </dd>
    </div>
  )
}

function Result({ selected }: { selected: Sample & { mixing: NonNullable<Sample['mixing']> } }) {
  const base = ryb[selected.mixing.base]!
  const added = additives[selected.mixing.row]!
  const result = fromHex(selected.hex)
  const resultName =
    ryb.find((family) => family.hex.toLowerCase() === selected.hex)?.name ??
    (selected.hex === '#ffffff' ? 'White' : selected.hex === '#000000' ? 'Black' : 'Mixture')
  const [status, setStatus] = useState('')
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setStatus(label + ' copied')
    } catch {
      setStatus('Clipboard unavailable. Select the value to copy it manually.')
    }
  }
  return (
    <>
      <dl className="mix-swatches">
        <Swatch label="Base" name={base.name} color={base.hex} />
        <Swatch label="Added" name={added.name} color={hex(added.color)} />
        <Swatch label="Result" name={resultName} color={selected.hex} />
      </dl>
      {[
        ['HEX', selected.hex],
        ['RGB', rgbString(result)],
      ].map(([label, value]) => (
        <div className="mix-code" key={label}>
          <span>{label}</span>
          <code>{value}</code>
          <button
            type="button"
            onClick={() => void copy(label!, value!)}
            aria-label={'Copy result ' + label}
            title={'Copy ' + label}
          >
            <Copy />
          </button>
        </div>
      ))}
      <p role="status" className="mix-status">
        {status}
      </p>
    </>
  )
}

export function MixingInspector({ tool, selected }: { tool: Instrument; selected?: Sample }) {
  const { model, ratio } = tool.mixing
  const percent = Math.round(ratio * 100)
  return (
    <aside className="mix-inspector" aria-labelledby="mix-title">
      <h2 id="mix-title">Mixing</h2>
      <fieldset disabled={tool.flipping}>
        <label className="mix-field">
          <span>Mixing model</span>
          <select
            value={model}
            onChange={(event) => tool.setMixing({ model: event.target.value as Model, ratio })}
          >
            {Object.entries(models).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="mix-field">
          <span>
            Added color <output>{percent}%</output>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={percent}
            aria-label="Added color"
            aria-valuetext={percent + '% added color'}
            onChange={(event) => tool.setMixing({ model, ratio: event.target.valueAsNumber / 100 })}
          />
        </label>
      </fieldset>
      {model === 'additive' && (
        <p>At 50%, both lights are at full intensity. Combined channels clip at their maximum.</p>
      )}
      {model === 'pigment' && (
        <p>
          Digital subtractive approximation. Paint results vary with the pigments and materials.
        </p>
      )}
      {selected?.mixing ? (
        <Result
          key={selected.id + selected.hex}
          selected={{ ...selected, mixing: selected.mixing }}
        />
      ) : (
        <p>
          {selected
            ? selected.name +
              ' · Nearest value ' +
              (nearestValue(fromHex(selected.hex)) + 1) +
              ' of 10'
            : 'Select an exposed mixing result for its color values.'}
        </p>
      )}
    </aside>
  )
}
