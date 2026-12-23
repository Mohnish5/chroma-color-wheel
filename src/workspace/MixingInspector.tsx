import { models, type Model } from '../color/mixing'
import type { Instrument } from '../interaction/instrument'

export function MixingControls({ tool }: { tool: Instrument }) {
  const { model, ratio } = tool.mixing
  const percent = Math.round(ratio * 100)
  return (
    <fieldset className="settings" disabled={tool.flipping}>
      <label className="field">
        <span>Mixing model</span>
        <select value={model} onChange={(event) => tool.setMixing({ model: event.target.value as Model, ratio })}>
          {Object.entries(models).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Added color <output>{percent}%</output></span>
        <input type="range" min="0" max="100" value={percent} aria-label="Added color"
          aria-valuetext={percent + '% added color'}
          onChange={(event) => tool.setMixing({ model, ratio: event.target.valueAsNumber / 100 })} />
      </label>
      {model === 'additive' && <p className="note">At 50%, both lights are at full intensity. Combined channels clip at their maximum.</p>}
      {model === 'pigment' && <p className="note">Digital subtractive approximation. Paint results vary with the pigments and materials.</p>}
    </fieldset>
  )
}
