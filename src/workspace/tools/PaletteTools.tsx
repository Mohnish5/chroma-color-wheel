import { useState, type CSSProperties } from 'react'
import { fromHex, hex } from '../../color/color'
import { contrast, redistribute, simulate, simulations, suggestText, type Simulation } from '../../color/toolColors'

export function PaletteChoice({ label, palette, index, setIndex }: {
  label: string
  palette: readonly string[]
  index: number
  setIndex: (index: number) => void
}) {
  return <label className="field">{label}
    <select aria-label={label} value={Math.min(index, palette.length - 1)} onChange={(event) => setIndex(Number(event.target.value))}>
      {palette.map((color, i) => <option key={i} value={i}>{i + 1} · {color}</option>)}
    </select>
  </label>
}

export function ContrastChecker({ palette }: { palette: string[] }) {
  const [foreground, setForeground] = useState('#191919')
  const [background, setBackground] = useState('#ffffff')
  const [goal, setGoal] = useState(4.5)
  const text = fromHex(foreground)
  const surface = fromHex(background)
  const ratio = contrast(text, surface)
  const suggestion = ratio < goal ? suggestText(text, surface, goal) : undefined
  const fields = [
    { label: 'Foreground', value: foreground, change: setForeground },
    { label: 'Background', value: background, change: setBackground },
  ]
  return <div className="tool-stack">
    <div className="tool-fields">
      {fields.map(({ label, value, change }) => <fieldset key={label} className="tool-color-field">
        <legend>{label}</legend>
        <label><input type="color" aria-label={label + ' color'} value={value} onChange={(event) => change(event.target.value)} /> <code>{value}</code></label>
        <label className="field">Choose {label.toLowerCase()} from palette
          <select value="" onChange={(event) => { if (event.target.value) change(event.target.value) }}>
            <option value="">Working colors</option>
            {palette.map((color, i) => <option key={i} value={color}>{i + 1} · {color}</option>)}
          </select>
        </label>
      </fieldset>)}
    </div>
    <div className="tool-row">
      <button onClick={() => { setForeground(background); setBackground(foreground) }}>Swap foreground and background</button>
      <output className="contrast-ratio" aria-label="Contrast ratio" title={String(ratio)}>{ratio.toFixed(4)}:1</output>
    </div>
    <div className="contrast-preview" style={{ color: foreground, backgroundColor: background }}>
      <strong>Color in context</strong>
      <p>Readable type depends on the contrast between text and its surface.</p>
    </div>
    <table className="contrast-table">
      <caption className="visually-hidden">WCAG text contrast results</caption>
      <thead><tr><th scope="col">Text</th><th scope="col">AA</th><th scope="col">AAA</th></tr></thead>
      <tbody>{[['Normal', 4.5, 7], ['Large', 3, 4.5]].map(([label, aa, aaa]) =>
        <tr key={label}><th scope="row">{label}</th>{[Number(aa), Number(aaa)].map((limit) =>
          <td key={limit}>{ratio >= limit ? 'Pass' : 'Fail'} ({limit}:1)</td>)}</tr>)}</tbody>
    </table>
    <div className="tool-row">
      <label className="field">Suggestion target
        <select value={goal} onChange={(event) => setGoal(Number(event.target.value))}>
          <option value="3">AA large text</option><option value="4.5">AA normal / AAA large</option><option value="7">AAA normal text</option>
        </select>
      </label>
      {suggestion && <button onClick={() => setForeground(hex(suggestion))}>
        <i className="tool-chip" style={{ backgroundColor: hex(suggestion) }} />Use {hex(suggestion)}
      </button>}
    </div>
    <p className="note">{ratio >= goal ? 'This pair meets the selected target.' : !suggestion ? 'Change the background to reach this target.' : 'The suggestion adjusts the foreground toward black or white.'} Large text is at least 24px regular or 18.67px bold. These results cover text contrast only.</p>
  </div>
}

export function VisionSimulation({ palette }: { palette: readonly string[] }) {
  const [mode, setMode] = useState<Simulation>('Deuteranopia')
  return <div className="tool-stack">
    <label className="field">Simulation
      <select aria-label="Simulation" value={mode} onChange={(event) => setMode(event.target.value as Simulation)}>
        {simulations.map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
    <table className="contrast-table vision-table">
      <thead><tr><th scope="col">Original</th><th scope="col">{mode} approximation</th></tr></thead>
      <tbody>{palette.map((color, index) => {
        const adapted = hex(simulate(fromHex(color), mode))
        return <tr key={index}>{[color, adapted].map((value, column) => <td key={column}>
          <i className="tool-chip" style={{ backgroundColor: value }} /><code>{value}</code>
        </td>)}</tr>
      })}</tbody>
    </table>
    <p className="note">Approximate display simulation. Machado, Oliveira &amp; Fernandes (2009) at full severity. Grayscale uses relative luminance.</p>
  </div>
}

const standard: [number, number, number] = [60, 30, 10]

function useRoles(palette: readonly string[]) {
  const [indices, setIndices] = useState([0, 1, 2])
  return {
    indices,
    colors: indices.map((index) => palette[Math.min(index, palette.length - 1)]!),
    assign: (role: number, index: number) => setIndices((current) => current.map((value, i) => i === role ? index : value)),
    swap: (a: number, b: number) => setIndices((current) => current.map((value, i) => i === a ? current[b]! : i === b ? current[a]! : value)),
  }
}

export function Distribution({ palette }: { palette: readonly string[] }) {
  const roles = ['Dominant', 'Secondary', 'Accent']
  const { colors, indices, assign, swap } = useRoles(palette)
  const [amounts, setAmounts] = useState(standard)
  const [pair, setPair] = useState('01')
  const style = {
    '--dominant': colors[0], '--secondary-color': colors[1], '--accent-color': colors[2],
    '--columns': 'minmax(0,' + amounts[0] + 'fr) minmax(0,' + (amounts[1] + amounts[2]) + 'fr)',
    '--rows': 'minmax(0,' + amounts[1] + 'fr) minmax(0,' + amounts[2] + 'fr)',
  } as CSSProperties
  return <div className="tool-stack">
    <div className="tool-fields">
      {roles.map((role, i) => <div key={role} className="tool-stack">
        <PaletteChoice label={role + ' color'} palette={palette} index={indices[i]!} setIndex={(index) => assign(i, index)} />
        <label className="field">{role} share · {amounts[i]}%
          <input type="range" min="0" max="100" value={amounts[i]}
            onChange={(event) => setAmounts(redistribute(amounts, i, event.target.valueAsNumber))} />
        </label>
      </div>)}
    </div>
    <div className="tool-row">
      <label className="field">Roles to swap <select value={pair} onChange={(event) => setPair(event.target.value)}>
        <option value="01">Dominant and secondary</option><option value="02">Dominant and accent</option><option value="12">Secondary and accent</option>
      </select></label>
      <button onClick={() => swap(Number(pair[0]), Number(pair[1]))}>Swap roles</button>
      <button onClick={() => setAmounts(standard)}>Reset 60–30–10</button>
    </div>
    <div className="distribution-art" style={style} role="img"
      aria-label={roles.map((role, i) => role + ' ' + colors[i] + ' ' + amounts[i] + '%').join(', ')}>
      <i /><div><i /><i /></div>
    </div>
    <p className="note">The composition allocates 100% of its area across the three roles.</p>
  </div>
}

const templates = ['Editorial', 'Poster', 'Brand identity', 'Website', 'Light and dark'] as const
export function DesignPreviews({ palette }: { palette: readonly string[] }) {
  const [template, setTemplate] = useState<typeof templates[number]>('Editorial')
  const { colors, indices, assign } = useRoles(palette)
  const style = { '--preview-bg': colors[0], '--preview-ink': colors[1], '--preview-accent': colors[2] } as CSSProperties
  return <div className="tool-stack">
    <label className="field">Composition
      <select aria-label="Composition" value={template} onChange={(event) => setTemplate(event.target.value as typeof templates[number])}>
        {templates.map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
    <div className="tool-fields">
      {['Background', 'Text', 'Accent'].map((role, i) =>
        <PaletteChoice key={role} label={'Preview ' + role.toLowerCase()} palette={palette} index={indices[i]!} setIndex={(index) => assign(i, index)} />)}
    </div>
    <div className="design-proof" style={style} data-template={template}>
      {template === 'Editorial' && <article><p>Field notes</p><h3>The edge of the tide</h3><p>At low water, the coast reveals a second landscape. Small pools hold the sky between bands of dark stone.</p><i /></article>}
      {template === 'Poster' && <article><p>Print workshop</p><h3>Pressure<br />&amp; paper</h3><i /><p>Saturday mornings · Studio 4</p></article>}
      {template === 'Brand identity' && <article><i className="brand-mark" /><h3>Reed &amp; Loom</h3><p>Woven goods for everyday use</p></article>}
      {template === 'Website' && <article><header>Common Ground <span>Journal · About</span></header><h3>Room to grow</h3><p>Seasonal notes for small gardens.</p><span className="proof-action">Read the journal</span></article>}
      {template === 'Light and dark' && <div className="two-mats">
        <article><h3>Light ground</h3><i /><p>Accent on paper</p></article>
        <article><h3>Dark ground</h3><i /><p>Accent after dusk</p></article>
      </div>}
    </div>
    <p className="note">These proofs use your assigned colors. Use the contrast checker to evaluate text pairs.</p>
  </div>
}
