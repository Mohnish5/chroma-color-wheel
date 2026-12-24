import { useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Save } from 'lucide-react'
import { harmonyPalette, hueFamilies, relationships, variations } from '../color/harmony'
import { additions } from '../color/fixtures'
import { alignedSector, relative } from '../interaction/angles'
import type { Instrument } from '../interaction/instrument'
import { pick, type Sample } from '../interaction/pick'
import { slots } from '../wheel/geometry/layout'
import { colorCode, copyFormats, type CopyFormat } from '../color/readouts'
import { CopyColor } from './CopyColor'
import { LayoutPreferences } from './layout'
import { additives } from '../color/mixing'
import { hex } from '../color/color'
import { ryb } from '../color/ryb'
import type { FileSwatch } from '../color/paletteFiles'

// Move only the rail. A wheel tap must never scroll the page.
function revealPick(list: HTMLUListElement) {
  const cell = list.querySelector('[data-selected="true"]')
  if (!cell) return
  const rect = cell.getBoundingClientRect()
  const bounds = list.getBoundingClientRect()
  const left = Math.min(0, rect.left - bounds.left) + Math.max(0, rect.right - bounds.right)
  if (Math.abs(left) > 0.5) list.scrollBy({ left })
  return Array.from(list.children).indexOf(cell)
}

export function paletteEntries(tool: Instrument) {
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

export function Palette({ tool, selected, select, format, setFormat, save }: {
  tool: Instrument
  selected?: Sample
  select: (sample: Sample) => void
  format: CopyFormat
  setFormat: (format: CopyFormat) => void
  save: (name: string, colors: FileSwatch[]) => void
}) {
  const { layout, setOpen } = useContext(LayoutPreferences)
  useSyncExternalStore(tool.subscribe, () => tool.pose.face === 'rear' ? String(tool.rearKey()) :
    slots.front.map((slot) => alignedSector(0, relative(tool.pose), slot.angle)).join(','))
  const entries = paletteEntries(tool)
  const rail = useRef<HTMLUListElement>(null)
  const ribbon = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ overflow: false, start: true, end: true })
  const [active, setActive] = useState(0)
  const current = Math.min(active, entries.length - 1)
  const front = tool.pose.face === 'front'
  const face = tool.pose.face
  const open = layout[face]
  const title = front ? 'Mixes' : relationships[tool.rearPlate.settings.relationship][0]
  const trayName = front ? 'mixing tray' : 'harmony tray'
  useLayoutEffect(() => {
    const list = rail.current!
    const container = ribbon.current!
    let overflow = false
    const update = () => {
      const first = list.firstElementChild?.getBoundingClientRect()
      const last = list.lastElementChild?.getBoundingClientRect()
      const rect = list.getBoundingClientRect()
      const rtl = getComputedStyle(list).direction === 'rtl'
      const start = !first || (rtl ? first.right <= rect.right + 1 : first.left >= rect.left - 1)
      const end = !last || (rtl ? last.left >= rect.left - 1 : last.right <= rect.right + 1)
      setEdges((old) => old.overflow === overflow && old.start === start && old.end === end ? old : { overflow, start, end })
    }
    const fit = () => {
      if (!list.firstElementChild || !list.clientWidth) return
      const minimum = parseFloat(getComputedStyle(list.firstElementChild).minWidth)
      overflow = minimum * entries.length > container.clientWidth
      const count = Math.max(1, Math.floor(list.clientWidth / minimum))
      list.style.setProperty('--cell-width', 100 / Math.min(entries.length, count) + '%')
      if (!list.contains(document.activeElement)) revealPick(list)
      update()
    }
    const observer = new ResizeObserver(fit)
    observer.observe(container)
    observer.observe(list)
    list.addEventListener('scroll', update, { passive: true })
    fit()
    return () => {
      observer.disconnect()
      list.removeEventListener('scroll', update)
    }
  }, [entries.length])
  useLayoutEffect(() => {
    const index = revealPick(rail.current!)
    if (index !== undefined) setActive(index)
  }, [selected?.id, edges.overflow, entries.length])
  const scroll = (direction: number) => {
    const list = rail.current!
    const sign = getComputedStyle(list).direction === 'rtl' ? -1 : 1
    list.scrollBy({ left: (list.firstElementChild?.getBoundingClientRect().width ?? 0) * direction * sign })
  }

  return (
    <section className="palette" data-open={open} aria-label={front ? 'Live mixes' : 'Harmony palette'}>
      <div className="palette-actions">
        <header className="tray-header"><h2><button className="tray-toggle" aria-expanded={open} aria-controls="live-palette-ribbon"
          aria-label={(open ? 'Collapse ' : 'Expand ') + trayName}
          onClick={() => setOpen(face, !open)}><ChevronDown />{title}</button></h2>
          {open && <button className="icon-button" aria-label="Save current palette" data-tooltip="Save current palette"
            disabled={tool.flipping} onClick={() => save(title, entries.map(({ sample }) => ({ name: sample.name, hex: sample.hex })))}><Save /></button>}
        </header>
        <div className="live-palette-actions">
          <select hidden={!open} aria-label="Copy format" title="Preferred copy format" value={format} onChange={(event) => setFormat(event.target.value as CopyFormat)}>
            {copyFormats.map((item) => <option key={item}>{item}</option>)}
          </select>
          <CopyColor value={entries.map(({ sample }) => colorCode(sample.hex, format)).join('\n')} label="Copy palette" text={open ? 'Copy palette' : undefined} />
        </div>
      </div>
      {!open && <div className="mini-palette" aria-label={title + ' colors'}>
        {entries.map(({ key, sample }) => <button key={key} aria-label={'Inspect ' + sample.name + ' ' + sample.hex}
          aria-pressed={selected?.id === sample.id} disabled={tool.flipping} onClick={() => select(sample)}>
          <i style={{ backgroundColor: sample.hex }} />
        </button>)}
      </div>}
      <div ref={ribbon} className="ribbon" id="live-palette-ribbon" hidden={!open}>
        {edges.overflow && <button className="rail-arrow" aria-label="Previous swatches" data-tooltip="Previous swatches" disabled={edges.start} onClick={() => scroll(-1)}><ChevronLeft /></button>}
        <ul ref={rail} className="harmony-palette" aria-label="Palette swatches">
          {entries.map(({ key, sample, caption }, index) => {
            const chosen = selected?.id === sample.id || (
              !!selected?.harmony && !!sample.harmony && selected.id.includes('-hue-') &&
              sample.harmony.variation === 0 && selected.harmony.hue === sample.harmony.hue
            )
            return (
              <li key={key} className="palette-cell" data-selected={chosen}>
                <button className="swatch-pick" aria-pressed={chosen} aria-label={(front ? caption + ', ' : '') + sample.name + ' ' + sample.hex}
                  aria-description={sample.mixing ? 'Base ' + ryb[sample.mixing.base]!.hex +
                    ', added ' + hex(additives[sample.mixing.row]!.color) + ', result ' + sample.hex : undefined}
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
                  <span className="palette-color" style={{ backgroundColor: sample.hex }}>
                    {sample.mixing && <span className="mix-ingredients" aria-hidden="true">
                      <i title={'Base ' + ryb[sample.mixing.base]!.name + ' ' + ryb[sample.mixing.base]!.hex} style={{ backgroundColor: ryb[sample.mixing.base]!.hex }} />
                      <i title={'Added ' + additives[sample.mixing.row]!.name + ' ' + hex(additives[sample.mixing.row]!.color)} style={{ backgroundColor: hex(additives[sample.mixing.row]!.color) }} />
                    </span>}
                  </span>
                  <span className="palette-caption"><span>{caption}</span><code dir="ltr">{sample.hex}</code></span>
                </button>
                <CopyColor tabIndex={current === index ? 0 : -1} value={colorCode(sample.hex, format)} label={'Copy ' + sample.name + ' ' + format} />
              </li>
            )
          })}
        </ul>
        {edges.overflow && <button className="rail-arrow" aria-label="Next swatches" data-tooltip="Next swatches" disabled={edges.end} onClick={() => scroll(1)}><ChevronRight /></button>}
      </div>
    </section>
  )
}
