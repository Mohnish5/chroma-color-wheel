import { useState } from 'react'
import { canonical, formats, fromHex, hex, rgb } from '../../color/color'
import { defaultHarmony, hueFamilies, relationshipOffsets, relationships, type Relationship } from '../../color/harmony'
import { mix, shade, tint, tone } from '../../color/mixing'
import { ryb } from '../../color/ryb'

const topics = {
  attributes: 'Hue, saturation, value and chroma',
  families: 'Primary, secondary and tertiary',
  variations: 'Tints, tones and shades',
  temperature: 'Warm and cool colors',
  harmonies: 'Color harmonies',
  simultaneous: 'Simultaneous contrast',
  mixing: 'Additive and subtractive mixing',
  models: 'RYB, RGB and CMYK',
}
type Topic = keyof typeof topics

function Examples({ entries }: { entries: { name: string; color: string }[] }) {
  return <ul className="theory-swatches">{entries.map(({ name, color }) => (
    <li key={name}><i style={{ backgroundColor: color }} /><span>{name}</span><code>{color}</code></li>
  ))}</ul>
}

export function Theory() {
  const [topic, setTopic] = useState<Topic>('attributes')
  const [hue, setHue] = useState(42)
  const [saturation, setSaturation] = useState(75)
  const [value, setValue] = useState(85)
  const [amount, setAmount] = useState(45)
  const [family, setFamily] = useState('primary')
  const [relationship, setRelationship] = useState<Relationship>('triadic')
  const [key, setKey] = useState(0)
  const [light, setLight] = useState(true)
  const [model, setModel] = useState('RYB')
  const color = canonical({ mode: 'hsv', h: hue, s: saturation / 100, v: value / 100 })
  return <div className="tool-stack">
    <label className="field">Reference topic
      <select aria-label="Reference topic" value={topic} onChange={(event) => setTopic(event.target.value as Topic)}>
        {Object.entries(topics).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    {topic === 'attributes' && <>
      <p>Hue names a color family. HSV saturation measures colorfulness relative to value, which is the largest RGB channel. OKLCH chroma measures distance from the neutral axis at the same lightness.</p>
      <div className="tool-fields">
        <label className="field">Hue · {hue}°<input type="range" min="0" max="359" value={hue} onChange={(e) => setHue(e.target.valueAsNumber)} /></label>
        <label className="field">Saturation · {saturation}%<input type="range" min="0" max="100" value={saturation} onChange={(e) => setSaturation(e.target.valueAsNumber)} /></label>
        <label className="field">Value · {value}%<input type="range" min="0" max="100" value={value} onChange={(e) => setValue(e.target.valueAsNumber)} /></label>
      </div>
      <Examples entries={[{ name: 'OKLCH chroma ' + formats(color).oklch.c.toFixed(3), color: hex(color) }]} />
    </>}
    {topic === 'families' && <>
      <p>In the traditional RYB model, red, yellow and blue are primaries. A pair of primaries yields a secondary. A primary and adjacent secondary define a tertiary.</p>
      <label className="field">RYB family<select value={family} onChange={(e) => setFamily(e.target.value)}>
        <option value="primary">Primary</option><option value="secondary">Secondary</option><option value="tertiary">Tertiary</option>
      </select></label>
      <Examples entries={ryb.filter((entry) => entry.family === family).map(({ name, hex: color }) => ({name, color}))} />
    </>}
    {topic === 'variations' && <>
      <p>White creates a tint, neutral gray a tone, and black a shade. This example varies a single blue.</p>
      <label className="field">Variation strength · {amount}%<input type="range" min="0" max="100" value={amount} onChange={(e) => setAmount(e.target.valueAsNumber)} /></label>
      <Examples entries={[tint, tone, shade].map((vary, i) => ({
        name: ['Tint', 'Tone', 'Shade'][i]!, color: hex(vary(fromHex(ryb[8]!.hex), amount / 100)),
      }))} />
    </>}
    {topic === 'temperature' && <>
      <p>Yellows through reds tend to feel warm, while blues and blue greens tend to feel cool. Temperature is relative to neighboring hues and the lighting context.</p>
      <Examples entries={[0, 4, 8, 9].map((i) => ({ name: ryb[i]!.name + ' · ' + ryb[i]!.temperature, color: ryb[i]!.hex }))} />
    </>}
    {topic === 'harmonies' && <>
      <p>{relationships[relationship][1]}</p>
      <div className="tool-fields">
        <label className="field">Reference harmony<select value={relationship} onChange={(e) => setRelationship(e.target.value as Relationship)}>
          {Object.entries(relationships).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        <label className="field">Reference key<select value={key} onChange={(e) => setKey(Number(e.target.value))}>
          {ryb.map(({ name }, i) => <option key={name} value={i}>{name}</option>)}
        </select></label>
      </div>
      <Examples entries={relationship === 'monochromatic'
        ? [fromHex(ryb[key]!.hex), tint(fromHex(ryb[key]!.hex), .45), tone(fromHex(ryb[key]!.hex), .45), shade(fromHex(ryb[key]!.hex), .45)]
          .map((sample, i) => ({ name: ['Pure', 'Tint', 'Tone', 'Shade'][i]!, color: hex(sample) }))
        : relationshipOffsets(relationship, defaultHarmony).map((offset) => {
          const hue = ryb[(key + offset + 12) % 12]!
          return { name: hue.name, color: hue.hex }
        })} />
    </>}
    {topic === 'simultaneous' && <>
      <p>The two center patches share the same HEX. A change in the surround can shift how light or warm that patch appears.</p>
      <div className="simultaneous" role="img" aria-label="Identical gray squares on white and charcoal backgrounds">
        <div><i /></div><div><i /></div>
      </div>
    </>}
    {topic === 'mixing' && <>
      <label className="field">Mixing method<select value={light ? 'light' : 'pigment'} onChange={(e) => setLight(e.target.value === 'light')}>
        <option value="light">Additive light</option><option value="pigment">Subtractive pigment</option>
      </select></label>
      <p>{light ? 'Additive mixing adds light. Red and green light together create yellow.' :
        'Colorants absorb parts of the light that strikes them. Traditional blue and yellow paints can yield green, depending on the pigments.'}</p>
      <Examples entries={[{ name: 'Equal mix', color: light
        ? hex(mix(rgb(1, 0, 0), rgb(0, 1, 0), { model: 'additive', ratio: .5 }))
        : hex(mix(fromHex(ryb[8]!.hex), fromHex(ryb[0]!.hex), { model: 'ryb', ratio: .5 })) }]} />
    </>}
    {topic === 'models' && <>
      <label className="field">Color model<select value={model} onChange={(e) => setModel(e.target.value)}>
        <option>RYB</option><option>RGB</option><option>CMYK</option>
      </select></label>
      <p>{model === 'RYB' ? 'Red, yellow and blue organize a traditional artist’s wheel for pigment relationships.' :
        model === 'RGB' ? 'Red, green and blue channels describe combinations of emitted light on screens.' :
        'Cyan, magenta and yellow inks absorb light. Black ink improves shadows and neutral detail. These on-screen swatches are illustrative. Print depends on ink, paper and the color profile.'}</p>
      <Examples entries={model === 'CMYK' ? [
        { name: 'Cyan', color: '#00ffff' }, { name: 'Magenta', color: '#ff00ff' },
        { name: 'Yellow', color: '#ffff00' }, { name: 'Black', color: '#000000' },
      ] : [0, 4, 8].map((index) => {
        const hue = hueFamilies(model === 'RYB' ? 'ryb' : 'rgb')[index]!
        return { name: hue.name, color: hex(hue.color) }
      })} />
    </>}
  </div>
}
