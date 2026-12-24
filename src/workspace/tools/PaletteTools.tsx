import { useEffect, useState, type CSSProperties } from 'react'
import { fromHex, hex } from '../../color/color'
import { contrast, redistribute, simulate, simulations, suggestText, type Simulation } from '../../color/toolColors'
import { CopyColor } from '../CopyColor'

function HexField({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const valid = /^#[0-9a-f]{6}$/i.test(draft)
  return <label className="field">
    <input type="text" value={draft} dir="ltr" maxLength={7} spellCheck={false} aria-invalid={!valid}
      aria-label={label + ' HEX'} aria-describedby={valid ? undefined : label + '-error'}
      onBlur={() => { if (!valid) setDraft(value) }}
      onChange={(event) => {
        const next = event.target.value
        setDraft(next)
        if (/^#[0-9a-f]{6}$/i.test(next)) change(next.toLowerCase())
      }} />
    {!valid && <span className="note" id={label + '-error'}>Use # and six hexadecimal digits. Incomplete edits revert on blur.</span>}
  </label>
}

export function PaletteChoice({ label, palette, index, setIndex }: {
  label: string
  palette: readonly string[]
  index: number
  setIndex: (index: number) => void
}) {
  return <label className="field">{label}
    <select aria-label={label} value={Math.min(index, palette.length - 1)} onChange={(event) => setIndex(Number(event.target.value))}>
      {palette.map((color, i) => <option key={i} value={i}>{i + 1} · {'\u2066' + color + '\u2069'}</option>)}
    </select>
  </label>
}

export function ContrastChecker({ palette }: { palette: string[] }) {
  const [foreground, setForeground] = useState('#263953')
  const [background, setBackground] = useState('#f2dfbd')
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
    <div className="contrast-preview" style={{ color: foreground, backgroundColor: background }}>
      <strong>Read the room.</strong>
      <p>Color sets the mood. Contrast determines whether the words are easy to read.</p>
    </div>
    <div className="contrast-summary">
      <div><span>Contrast ratio</span><output className="contrast-ratio" aria-label="Contrast ratio" title={String(ratio)}>{ratio.toFixed(4)}:1</output></div>
      <table className="contrast-table">
        <caption className="visually-hidden">WCAG text contrast results</caption>
        <thead><tr><th scope="col">Text</th><th scope="col">AA</th><th scope="col">AAA</th></tr></thead>
        <tbody>{[['Normal', 4.5, 7], ['Large', 3, 4.5]].map(([label, aa, aaa]) =>
          <tr key={label}><th scope="row">{label}</th>{[Number(aa), Number(aaa)].map((limit) =>
            <td key={limit}>{ratio >= limit ? 'Pass' : 'Fail'} ({limit}:1)</td>)}</tr>)}</tbody>
      </table>
    </div>
    <div className="tool-row">
      <button onClick={() => { setForeground('#263953'); setBackground('#f2dfbd') }}>Readable example</button>
      <button onClick={() => { setForeground('#c49771'); setBackground('#f2dfbd') }}>Low-contrast example</button>
      <button onClick={() => { setForeground(background); setBackground(foreground) }}>Swap foreground and background</button>
      <CopyColor value={foreground + '\n' + background} label="Copy contrast pair" text="Copy pair" />
    </div>
    <div className="tool-fields">
      {fields.map(({ label, value, change }) => <fieldset key={label} className="tool-color-field">
        <legend>{label}</legend>
        <div className="color-field-inputs">
          <input type="color" aria-label={label + ' color'} value={value} onChange={(event) => change(event.target.value)} />
          <HexField label={label} value={value} change={change} />
        </div>
        <label className="field">
          <select aria-label={'Choose ' + label.toLowerCase() + ' from palette'} value="" onChange={(event) => { if (event.target.value) change(event.target.value) }}>
            <option value="">Choose from palette</option>
            {palette.map((color, i) => <option key={i} value={color}>{i + 1} · {'\u2066' + color + '\u2069'}</option>)}
          </select>
        </label>
      </fieldset>)}
    </div>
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

function VisionProof({ title, palette }: { title: string; palette: readonly string[] }) {
  const [first, second = first, third = second] = palette
  return <section className="vision-proof">
    <h2>{title}</h2>
    <div className="specimen-stripe vision-strip">{palette.slice(0, 12).map((color, i) => <i key={i} style={{ background: color }} />)}</div>
    <dl>
      <div><dt>Chart</dt><dd className="vision-chart">
        {[first, second, third].map((color, index) => <span key={index}>
          <i style={{ background: color, inlineSize: [56, 90, 70][index] + '%' }} />{['A', 'B', 'C'][index]}
        </span>)}
      </dd></div>
      <div><dt>Status</dt><dd className="vision-status"><span><i style={{ background: first }} /> Ready</span><span><i style={{ background: second }} /> Hold</span></dd></div>
      <div><dt>Text on background</dt><dd className="vision-text" style={{ background: first, color: second }}>Sample text</dd></div>
      <div><dt>Brand colors</dt><dd className="vision-brand"><i style={{ background: first }} /><i style={{ background: second }} /><i style={{ background: third }} /></dd></div>
    </dl>
  </section>
}

export function VisionSimulation({ palette }: { palette: readonly string[] }) {
  const [mode, setMode] = useState<Simulation>('Deuteranopia')
  const adapted = palette.map((color) => hex(simulate(fromHex(color), mode)))
  return <div className="tool-stack">
    <label className="field">Simulation
      <select aria-label="Simulation" value={mode} onChange={(event) => setMode(event.target.value as Simulation)}>
        {simulations.map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
    <div className="vision-proofs"><VisionProof title="Original" palette={palette} /><VisionProof title={mode + ' approximation'} palette={adapted} /></div>
    <p>Check whether the bars, states and brand colors are still distinguishable. Pair color with labels, patterns or shapes when the distinction carries meaning.</p>
    <details className="tool-details">
    <summary>Compare HEX values</summary>
    <table className="contrast-table vision-table">
      <thead><tr><th scope="col">Original</th><th scope="col">{mode} approximation</th></tr></thead>
      <tbody>{palette.map((color, index) => {
        return <tr key={index}>{[color, adapted[index]].map((value, column) => <td key={column}>
          <i className="tool-chip" style={{ backgroundColor: value }} /><code dir="ltr">{value}</code>
        </td>)}</tr>
      })}</tbody>
    </table>
    <CopyColor value={adapted.join('\n')} label="Copy simulated HEX values" text="Copy simulated HEX" />
    </details>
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
  const inks = colors.map((color) => {
    const sample = fromHex(color)
    return contrast(sample, fromHex('#191919')) > contrast(sample, fromHex('#ffffff')) ? '#191919' : '#ffffff'
  })
  const specimen = ['Open studio', 'Print room', 'Sat 24']
  const style = {
    '--dominant': colors[0], '--secondary-color': colors[1], '--accent-color': colors[2],
    '--columns': 'minmax(0,' + amounts[0] + 'fr) minmax(0,' + (amounts[1] + amounts[2]) + 'fr)',
    '--rows': 'minmax(0,' + amounts[1] + 'fr) minmax(0,' + amounts[2] + 'fr)',
  } as CSSProperties
  return <div className="tool-stack">
    <div className="distribution-strip" aria-label="Color proportions">
      {colors.map((color, i) => <i key={i} style={{ flexGrow: amounts[i], background: color }} />)}
    </div>
    <div className="distribution-proofs">
      <div><h2>Equal shares</h2><div className="distribution-plate equal" style={style} aria-label="Open studio poster with equal shares" role="img">
        {specimen.map((label, i) => <i key={label} style={{ color: inks[i] }}>{label}</i>)}
      </div></div>
      <div><h2>Current composition</h2><div className="distribution-art distribution-plate" style={style} role="img"
        aria-label={roles.map((role, i) => role + ' ' + colors[i] + ' ' + amounts[i] + '%').join(', ')}>
        <i style={{ color: inks[0] }}>{amounts[0] >= 20 ? specimen[0] : ''}</i>
        <div>{[1, 2].map((i) => <i key={i} style={{ color: inks[i] }}>{amounts[i]! >= 8 ? specimen[i] : ''}</i>)}</div>
      </div></div>
    </div>
    <p>Strong colors compete at equal sizes. Try 60% for the background, 30% for a supporting color and 10% for emphasis.</p>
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
    <CopyColor value={roles.map((role, i) => role + ' ' + amounts[i] + '% ' + colors[i]).join('\n')}
      label="Copy color distribution" text="Copy proportions and colors" />
  </div>
}

const templates = ['Editorial', 'Poster', 'Brand identity', 'Website', 'Light and dark'] as const
export function DesignPreviews({ palette }: { palette: readonly string[] }) {
  const [template, setTemplate] = useState<typeof templates[number]>('Editorial')
  const { colors, indices, assign, swap } = useRoles(palette)
  const style = { '--preview-bg': colors[0], '--preview-ink': colors[1], '--preview-accent': colors[2] } as CSSProperties
  return <div className="tool-stack">
    <label className="field">Composition
      <select aria-label="Composition" value={template} onChange={(event) => setTemplate(event.target.value as typeof templates[number])}>
        {templates.map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
    <div className="design-proof" style={style} data-template={template}>
      {template === 'Editorial' && <article><p>Field notes / Coast</p><h3>The edge of the tide</h3><p>At low water, the coast reveals a second landscape. Small pools hold the sky between bands of dark stone.</p><i /></article>}
      {template === 'Poster' && <article><p>Print workshop</p><h3>Pressure<br />&amp; paper</h3><i /><p>Saturday mornings · Studio 4</p></article>}
      {template === 'Brand identity' && <article><i className="brand-mark" /><h3>Reed &amp; Loom</h3><p>Woven goods for everyday use</p><div className="identity-signature">Reed &amp; Loom</div></article>}
      {template === 'Website' && <article><header>Common Ground <span>Journal · About</span></header><div className="site-layout"><div><h3>Room to grow</h3><p>Seasonal notes for small gardens.</p><span className="proof-action">Read the journal</span></div><i /></div></article>}
      {template === 'Light and dark' && <div className="two-mats">
        <article><h3>Light ground</h3><i /><p>Accent on paper</p></article>
        <article><h3>Dark ground</h3><i /><p>Accent after dusk</p></article>
      </div>}
    </div>
    <div className="tool-fields">
      {['Background', 'Text', 'Accent'].map((role, i) =>
        <PaletteChoice key={role} label={'Preview ' + role.toLowerCase()} palette={palette} index={indices[i]!} setIndex={(index) => assign(i, index)} />)}
    </div>
    <div className="tool-row">
      <button onClick={() => swap(0, 1)}>Swap background and text</button>
      <button onClick={() => { [0, 1, 2].forEach((role) => assign(role, role)); setTemplate('Editorial') }}>Reset example</button>
      <CopyColor value={colors.join('\n')} label="Copy preview colors" text="Copy role colors" />
    </div>
    <p className="note">These proofs use your assigned colors. Use the contrast checker to evaluate text pairs.</p>
  </div>
}
