import { useId, useRef, useState } from 'react'
import { additives, models } from '../color/mixing'
import { fromHex, hex } from '../color/color'
import { ryb } from '../color/ryb'
import { variations } from '../color/harmony'
import { nearestValue } from '../color/value'
import type { Instrument } from '../interaction/instrument'
import type { Sample } from '../interaction/pick'
import { channelRanges, colorCode, copyFormats, editColor, type CopyFormat } from '../color/readouts'
import { CopyColor } from './CopyColor'
import { Disclosure } from './layout'

function source(sample: Sample) {
  if (sample.id.includes('/')) return 'Window'
  if (sample.id.startsWith('value-')) return 'Value scale'
  if (sample.id.startsWith('ink-')) return 'Addition'
  return 'Rim'
}

function colorTitle(sample: Sample) {
  if (sample.mixing) return ryb.find((family) => family.hex === sample.hex.toUpperCase())?.name ?? 'Mix result'
  if (sample.harmony?.variation) {
    const { variation, strength } = sample.harmony
    return Math.round(strength * 100) + '% ' + variations[variation]!.toLowerCase()
  }
  return source(sample) === 'Window' ? 'Pure hue' : source(sample)
}

function ColorValues({ selected, preferred }: {
  selected: Sample
  preferred: CopyFormat
}) {
  const hint = useId()
  const input = useRef<HTMLInputElement>(null)
  const [format, setFormat] = useState(preferred)
  const [draft, setDraft] = useState(() => colorCode(selected.hex, preferred))
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<{ hex: string; clipped: boolean }>()
  const active = preview?.hex ?? selected.hex
  const rows = (encodings: readonly CopyFormat[]) => encodings.map((encoding) => {
    const value = colorCode(active, encoding)
    return (
      <div className="mix-code" key={encoding}>
        <span>{encoding}</span>
        <code dir="ltr">{value}</code>
        <CopyColor value={value} label={'Copy ' + (preview ? 'preview ' : selected.mixing ? 'result ' : 'selected ') + encoding} />
      </div>
    )
  })
  return (
    <>
      <div className="flat-swatch" style={{ backgroundColor: active }} aria-hidden="true" />
      <h3>{preview ? 'Edited preview' : colorTitle(selected)}</h3>
      <Disclosure section="values" label="Color values">
        {rows(copyFormats.slice(0, 3))}
      </Disclosure>
      <Disclosure section="formats" label="More formats" className="more-formats">
        {rows(copyFormats.slice(3))}
        <p className="note">CMYK is a profile-independent approximation.</p>
      </Disclosure>
      <Disclosure section="editor" label="Edit color" className="color-editor" onOpen={() => {
        setFormat(preferred)
        setError('')
        setDraft(colorCode(active, preferred))
      }}>
          <form onSubmit={(event) => {
            event.preventDefault()
            const result = editColor(draft, format)
            if ('error' in result) {
              setError(result.error)
              input.current?.focus()
              return
            }
            setPreview(result)
            setDraft(colorCode(result.hex, format))
            setError('')
          }}>
            <label className="field">
              <span>Edit format</span>
              <select value={format} onChange={(event) => {
                const next = event.target.value as CopyFormat
                setFormat(next)
                setDraft(colorCode(active, next))
                setError('')
              }}>
                {copyFormats.map((encoding) => <option key={encoding}>{encoding}</option>)}
              </select>
            </label>
            <label className="field">
              <span>{format} value</span>
              <input ref={input} type="text" value={draft} aria-describedby={error ? hint + '-error ' + hint : hint} aria-invalid={!!error}
                spellCheck={false} autoCapitalize="none" autoComplete="off" dir="ltr"
                onChange={(event) => { setDraft(event.target.value); setError('') }} />
            </label>
            <p className="note" id={hint}>{channelRanges[format]}</p>
            {error && <p className="edit-error" id={hint + '-error'} role="alert">{error}</p>}
            <div className="editor-actions">
              <button type="submit">Apply preview</button>
              {preview && <button type="button" onClick={() => {
                setPreview(undefined)
                setDraft(colorCode(selected.hex, format))
                setError('')
              }}>Restore</button>}
            </div>
          </form>
      </Disclosure>
      {preview && <p className="note preview-note" role="status">
        {preview.clipped ? 'Preview clipped to sRGB. ' : ''}Wheel sample · {selected.name}
      </p>}
    </>
  )
}

export function ColorInspector({ tool, samples, selected, select, preferred }: {
  tool: Instrument
  samples: Sample[]
  selected?: Sample
  select: (sample?: Sample) => void
  preferred: CopyFormat
}) {
  const groups = new Map<string, Sample[]>()
  for (const sample of samples) {
    const key = source(sample)
    const group = groups.get(key)
    if (group) group.push(sample)
    else groups.set(key, [sample])
  }
  const mixing = selected?.mixing
  const harmony = selected?.harmony
  return (
    <div className="inspector-content">
      <Disclosure section="sample" label="Exposed color">
      <label className="field">
        <span className="visually-hidden">Exposed color</span>
        <select value={selected?.id ?? ''} disabled={tool.flipping}
          onChange={(event) => select(samples.find((sample) => sample.id === event.target.value))}>
          <option value="">Choose a color</option>
          {[...groups].map(([group, entries]) => (
            <optgroup key={group} label={group}>
              {entries.map((sample) => <option key={sample.id} value={sample.id}>{sample.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      </Disclosure>
      {selected ? (
        <section className={harmony ? 'sample-details harmony-selection' : 'sample-details'}>
          <ColorValues key={selected.id + ':' + selected.hex} selected={selected} preferred={preferred} />
          <Disclosure section="context" label={mixing ? 'Mix recipe' : 'Color information'} className="context-section">
          {mixing ? (
            <div className="sample-context">
              <dl>
                <dt>Base</dt>
                <dd><i style={{ backgroundColor: ryb[mixing.base]!.hex }} />{ryb[mixing.base]!.name}</dd>
                <dt>Added</dt>
                <dd><i style={{ backgroundColor: hex(additives[mixing.row]!.color) }} />{additives[mixing.row]!.name}</dd>
              </dl>
              <p className="note">{models[tool.mixing.model]} · {Math.round(tool.mixing.ratio * 100)}% added</p>
            </div>
          ) : harmony ? (
            <p className="sample-context note">
              {harmony.member ? 'In active relationship' : 'Outside active relationship'}
            </p>
          ) : (
            <p className="sample-context note">Nearest value {nearestValue(fromHex(selected.hex)) + 1} of 10</p>
          )}
          </Disclosure>
        </section>
      ) : <p className="note">Select a color on the wheel or palette.</p>}
    </div>
  )
}
