import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { harmonyPalette, hueFamilies, variations } from '../color/harmony'
import { additions } from '../color/fixtures'
import { alignedSector, relative } from '../interaction/angles'
import type { Instrument } from '../interaction/instrument'
import { pick, type Sample } from '../interaction/pick'
import { slots } from '../wheel/geometry/layout'
import { colorCode, copyFormats, type CopyFormat } from '../color/readouts'
import { CopyColor } from './CopyColor'

function paletteEntries(tool: Instrument) {
  const { pose, rearPlate, frontColors } = tool
  if (pose.face === 'rear') {
    const key = tool.rearKey()
    const { settings, colors } = rearPlate
    return harmonyPalette(settings, key, colors).map(({ id }) => {
      const [offset, row, index] = id.split('/').map(Number)
      const angle = pose.rear + offset! * 30
      const slot = rearPlate.slots.find((slot) => slot.angle === offset! * 30 && slot.row === row)!
      const point = { angle, r: (slot.inner + slot.outer) / 2 }
      const sample = pick(pose, point, point, point, frontColors, rearPlate)!.sample!
      const caption = settings.relationship === 'monochromatic' ? variations[row!]! : hueFamilies(settings.model)[index!]!.name
      return { key: offset + '/' + row, sample, caption }
    })
  }
  return slots.front.map((slot) => {
    const point = { angle: pose.front + slot.angle, r: (slot.inner + slot.outer) / 2 }
    const sample = pick(pose, point, point, point, frontColors, rearPlate)!.sample!
    return { key: String(slot.row), sample, caption: 'Add ' + additions[slot.row]!.toLowerCase() }
  })
}

export function Palette({ tool, selected, select, format, setFormat }: {
  tool: Instrument
  selected?: Sample
  select: (sample: Sample) => void
  format: CopyFormat
  setFormat: (format: CopyFormat) => void
}) {
  useSyncExternalStore(tool.subscribe, () => tool.pose.face === 'rear' ? String(tool.rearKey()) :
    slots.front.map((slot) => alignedSector(0, relative(tool.pose), slot.angle)).join(','))
  const entries = paletteEntries(tool)
  const rail = useRef<HTMLUListElement>(null)
  const ribbon = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ overflow: false, start: true, end: true })
  const [active, setActive] = useState(0)
  const current = Math.min(active, entries.length - 1)
  const front = tool.pose.face === 'front'
  useLayoutEffect(() => {
    const list = rail.current!
    const container = ribbon.current!
    const update = () => {
      const overflow = list.firstElementChild
        ? parseFloat(getComputedStyle(list.firstElementChild).minWidth) * entries.length > container.clientWidth
        : false
      const first = list.firstElementChild?.getBoundingClientRect()
      const last = list.lastElementChild?.getBoundingClientRect()
      const rect = list.getBoundingClientRect()
      const rtl = getComputedStyle(list).direction === 'rtl'
      const start = !first || (rtl ? first.right <= rect.right + 1 : first.left >= rect.left - 1)
      const end = !last || (rtl ? last.left >= rect.left - 1 : last.right <= rect.right + 1)
      setEdges((old) => old.overflow === overflow && old.start === start && old.end === end ? old : { overflow, start, end })
    }
    const observer = new ResizeObserver(update)
    observer.observe(container)
    observer.observe(list)
    list.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      observer.disconnect()
      list.removeEventListener('scroll', update)
    }
  }, [entries.length])
  const scroll = (direction: number) => {
    const list = rail.current!
    const sign = getComputedStyle(list).direction === 'rtl' ? -1 : 1
    list.scrollBy({ left: (list.firstElementChild?.clientWidth ?? 0) * direction * sign })
  }

  return (
    <section className="palette" aria-label={front ? 'Live mixes' : 'Harmony palette'}>
      <div className="palette-actions">
        <h2>{front ? 'Mixes' : 'Harmony'}</h2>
        <div>
          <select aria-label="Copy format" title="Preferred copy format" value={format} onChange={(event) => setFormat(event.target.value as CopyFormat)}>
            {copyFormats.map((item) => <option key={item}>{item}</option>)}
          </select>
          <CopyColor value={entries.map(({ sample }) => colorCode(sample.hex, format)).join('\n')} label="Copy palette" text="Copy palette" />
        </div>
      </div>
      <div ref={ribbon} className="ribbon">
        {edges.overflow && <button className="rail-arrow" aria-label="Previous swatches" disabled={edges.start} onClick={() => scroll(-1)}><ChevronLeft /></button>}
        <ul ref={rail} className="harmony-palette" aria-label="Palette swatches">
          {entries.map(({ key, sample, caption }, index) => {
            const chosen = selected?.id === sample.id || (
              !!selected?.harmony && !!sample.harmony && selected.id.includes('-hue-') &&
              sample.harmony.variation === 0 && selected.harmony.hue === sample.harmony.hue
            )
            return (
              <li key={key} className="palette-cell" data-selected={chosen}>
                <button className="swatch-pick" aria-pressed={chosen} aria-label={sample.name + ' ' + sample.hex}
                  tabIndex={current === index ? 0 : -1} aria-disabled={tool.flipping}
                  onFocus={() => setActive(index)} onClick={() => select(sample)}
                  onKeyDown={(event) => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
                    event.preventDefault()
                    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
                    const by = (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
                    const next = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 :
                      Math.max(0, Math.min(entries.length - 1, index + by))
                    rail.current!.querySelectorAll<HTMLButtonElement>('.swatch-pick')[next]?.focus()
                  }}>
                  <span className="palette-color" style={{ backgroundColor: sample.hex }} />
                  <span className="palette-caption"><span>{caption}</span><code dir="ltr">{sample.hex}</code></span>
                </button>
                <CopyColor value={colorCode(sample.hex, format)} label={'Copy ' + sample.name + ' ' + format} />
              </li>
            )
          })}
        </ul>
        {edges.overflow && <button className="rail-arrow" aria-label="Next swatches" disabled={edges.end} onClick={() => scroll(1)}><ChevronRight /></button>}
      </div>
    </section>
  )
}
