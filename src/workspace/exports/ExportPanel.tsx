import { useEffect, useRef, useState } from 'react'
import {
  ase, backupDocument, filename, paletteFormats, paletteSvg, paletteText, readPaletteDocument,
  type FilePalette, type LibraryBackup, type PaletteFormat,
} from '../../color/paletteFiles'
import { wheelSvg } from '../../wheel/render/print'
import type { WheelCapture } from '../../wheel/render/Viewport'
import { paletteForFile, type usePaletteLibrary } from '../savedPalettes'
import './exports.css'

type Task = 'palette' | 'wheel' | 'library'
type WheelFormat = 'SVG' | 'Flat PNG' | '3D PNG'
type Props = {
  live: FilePalette
  library: ReturnType<typeof usePaletteLibrary>
  wheel: Parameters<typeof wheelSvg>[0]
  capture?: WheelCapture
}
const paletteNames: Record<PaletteFormat, string> = {
  ASE: 'Adobe Swatch Exchange (.ase)', GPL: 'GIMP Palette (.gpl)', SVG: 'Editable SVG', PNG: 'High-resolution PNG',
  JSON: 'Chroma JSON', CSS: 'CSS custom properties', HEX: 'Plain text HEX', RGB: 'Plain text RGB', HSL: 'Plain text HSL',
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = name
  link.href = url
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000)
}

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(Error('The browser could not encode this PNG.')), 'image/png'))
}

async function svgPng(markup: string, width: number, height: number) {
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw Error('PNG rendering is unavailable.')
    context.drawImage(image, 0, 0)
    return await png(canvas)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function OfflineStatus() {
  const [status, setStatus] = useState('Offline availability is checked in the production app.')
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const serviceWorker = navigator.serviceWorker
    let active = true
    let current: ServiceWorkerRegistration | undefined
    const watched = new Set<ServiceWorker>()
    function observe(registration: ServiceWorkerRegistration) {
      if (!active) return
      const installing = registration.installing
      if (installing && !watched.has(installing)) {
        watched.add(installing)
        installing.addEventListener('statechange', refresh)
      }
      setStatus(registration.waiting
        ? 'An update is ready. Close all Chroma tabs and app windows, then reopen Chroma to use it.'
        : serviceWorker.controller
          ? 'Offline assets are ready. Use your browser’s install option when available.'
          : 'Offline assets are being prepared. Keep this page open until they are ready.')
    }
    function refresh() {
      void serviceWorker.getRegistration().then((registration) => {
        if (!active) return
        if (registration && current !== registration) {
          current?.removeEventListener('updatefound', refresh)
          current = registration
          current.addEventListener('updatefound', refresh)
        }
        if (registration) observe(registration)
        else setStatus('Offline setup is unavailable in this browser session.')
      }).catch(() => { if (active) setStatus('Offline setup is unavailable in this browser session.') })
    }
    void serviceWorker.ready.then((registration) => observe(registration))
    serviceWorker.addEventListener('controllerchange', refresh)
    refresh()
    return () => {
      active = false
      current?.removeEventListener('updatefound', refresh)
      for (const worker of watched) worker.removeEventListener('statechange', refresh)
      serviceWorker.removeEventListener('controllerchange', refresh)
    }
  }, [])
  return <p className="note" role="status">{status}</p>
}

export default function ExportPanel({ live, library, wheel, capture }: Props) {
  const [task, setTask] = useState<Task>('palette')
  const [source, setSource] = useState('')
  const [format, setFormat] = useState<PaletteFormat>('SVG')
  const [wheelFormat, setWheelFormat] = useState<WheelFormat>('SVG')
  const [options, setOptions] = useState({ labels: true, vertical: false, opaque: false, color: '#f6f6f6', resolution: 2048 })
  const [preview3D, setPreview3D] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<LibraryBackup>()
  const request = useRef(0)
  useEffect(() => () => { request.current++ }, [])
  const saved = library.palettes.find((item) => item.id === source)
  const palette = saved ? paletteForFile(saved) : live
  const visual = task === 'wheel' || format === 'SVG' || format === 'PNG'
  const raster = task === 'wheel' ? wheelFormat !== 'SVG' : format === 'PNG'
  const background = options.opaque ? options.color : undefined
  const paletteArt = task === 'palette' && visual
    ? paletteSvg(palette, { ...options, background }, raster ? options.resolution : undefined) : undefined
  const wheelArt = task === 'wheel' && wheelFormat !== '3D PNG'
    ? wheelSvg({ ...wheel, background, size: raster ? options.resolution : 1024 }) : undefined
  const artwork = paletteArt?.markup ?? wheelArt
  const change = (value: Partial<typeof options>) => setOptions((current) => ({ ...current, ...value }))

  useEffect(() => {
    if (task !== 'wheel' || wheelFormat !== '3D PNG') return
    if (!capture) { setWheelFormat('SVG'); return }
    try {
      setPreview3D(capture(520, background).toDataURL())
    } catch {
      setWheelFormat('SVG')
      setError('The 3D preview could not be rendered. Flat exports are available.')
    }
  }, [task, wheelFormat, capture, background])

  async function download() {
    setResult('')
    setError('')
    setBusy(true)
    try {
      if (task === 'wheel') {
        const name = filename('chroma-' + (wheel.face === 'rear' ? 'harmony' : 'mixing') + '-' + wheelFormat)
        if (wheelFormat === 'SVG') save(new Blob([wheelArt!], { type: 'image/svg+xml' }), name + '.svg')
        else if (wheelFormat === 'Flat PNG') save(await svgPng(wheelArt!, options.resolution, options.resolution), name.replace(/-png$/, '') + '.png')
        else if (capture) save(await png(capture(options.resolution, background)), name.replace(/-png$/, '') + '.png')
        else throw Error('3D is unavailable. Use flat PNG or SVG.')
      } else {
        const name = filename(palette.name)
        if (format === 'ASE') save(new Blob([ase(palette)], { type: 'application/octet-stream' }), name + '.ase')
        else if (format === 'SVG') save(new Blob([paletteArt!.markup], { type: 'image/svg+xml' }), name + '.svg')
        else if (format === 'PNG') save(await svgPng(paletteArt!.markup, paletteArt!.width, paletteArt!.height), name + '.png')
        else {
          const suffix = ['HEX', 'RGB', 'HSL'].includes(format) ? '-' + format.toLowerCase() + '.txt' : '.' + format.toLowerCase()
          const mime = format === 'GPL' ? 'application/x-gimp-palette' : format === 'JSON' ? 'application/json' :
            format === 'CSS' ? 'text/css' : 'text/plain'
          save(new Blob([paletteText(palette, format)], { type: mime + ';charset=utf-8' }), name + suffix)
        }
      }
      setResult('Download started.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The file could not be created.')
    } finally {
      setBusy(false)
    }
  }

  async function importFile(file: File) {
    const sequence = ++request.current
    setPending(undefined)
    setError('')
    setResult('')
    try {
      if (file.size > 20 * 1024 * 1024) throw Error('Choose a Chroma JSON file under 20 MiB.')
      const text = await file.text()
      if (request.current !== sequence) return
      const document = readPaletteDocument(text.replace(/^\uFEFF/, ''))
      if (document.kind === 'palette') {
        library.importPalette(document.palette)
        setResult('Added ' + document.palette.name + ' to saved palettes.')
      } else setPending(document)
    } catch (error) {
      if (request.current === sequence) setError(error instanceof SyntaxError
        ? 'The file contains invalid JSON.' : error instanceof Error ? error.message : 'The file could not be read.')
    }
  }

  return <div className="export-panel">
    <label className="field">Export task
      <select aria-label="Export task" value={task} onChange={(event) => {
        request.current++
        setTask(event.target.value as Task)
        setPending(undefined)
        setError('')
        setResult('')
      }}>
        <option value="palette">Palette export</option>
        <option value="wheel">Wheel export</option>
        <option value="library">Import and backup</option>
      </select>
    </label>
    {task === 'library' ? <>
      <p>Back up all saved palettes, including swatch names, order, locks and the loaded palette.</p>
      <div className="export-actions"><button onClick={() => {
        const working = library.palettes.findIndex((item) => item.id === library.working?.id)
        save(new Blob([backupDocument({ palettes: library.palettes.map(paletteForFile), working: working < 0 ? null : working })],
          { type: 'application/json' }), 'chroma-library.json')
        setResult('Backup download started.')
      }}>Download library backup</button></div>
      <label className="field">Import Chroma JSON
        <input type="file" accept=".json,application/json" aria-invalid={!!error}
          aria-describedby={error ? 'export-error' : 'import-help'} onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void importFile(file)
            event.target.value = ''
          }} />
      </label>
      <p id="import-help" className="note">A palette file adds a saved palette. A library backup can replace your current library.</p>
      {pending && <div className="export-confirm">
        <p>Replace {library.palettes.length} saved palettes with {pending.palettes.length} from this backup? You can undo the replacement from Saved palettes during this session.</p>
        <div className="export-actions">
          <button onClick={() => {
            library.restoreLibrary(pending)
            setPending(undefined)
            setResult('Library restored.')
          }}>Replace saved library</button>
          <button onClick={() => setPending(undefined)}>Cancel restore</button>
        </div>
      </div>}
    </> : <>
      <div className="export-fields">
        {task === 'palette' ? <>
          <label className="field">Palette source
            <select aria-label="Palette source" value={saved?.id ?? ''} onChange={(event) => setSource(event.target.value)}>
              <option value="">Current generated palette</option>
              {library.palettes.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
            </select>
          </label>
          <label className="field">Palette format
            <select aria-label="Palette format" value={format} onChange={(event) => setFormat(event.target.value as PaletteFormat)}>
              {paletteFormats.map((value) => <option key={value} value={value}>{paletteNames[value]}</option>)}
            </select>
          </label>
        </> : <>
          <label className="field">Wheel format
            <select aria-label="Wheel format" value={wheelFormat} onChange={(event) => setWheelFormat(event.target.value as WheelFormat)}>
              <option value="SVG">Editable flat SVG</option>
              <option>Flat PNG</option>
              {capture && <option>3D PNG</option>}
            </select>
          </label>
          <p className="note">{wheelFormat === '3D PNG'
            ? 'The rendered assembly includes tilt, lighting and materials.'
            : 'The flat view uses the wheel’s aligned print layers and canonical colors.'}
            {!capture && ' A rendered PNG is available when the 3D wheel is active.'}</p>
        </>}
      </div>
      {visual && <>
        <div className="export-fields">
          {task === 'palette' && <label className="field">Arrangement
            <select aria-label="Arrangement" value={options.vertical ? 'vertical' : 'horizontal'}
              onChange={(event) => change({ vertical: event.target.value === 'vertical' })}>
              <option value="horizontal">Horizontal</option><option value="vertical">Vertical</option>
            </select>
          </label>}
          {raster && <label className="field">Image resolution
            <select aria-label="Image resolution" value={options.resolution}
              onChange={(event) => change({ resolution: Number(event.target.value) })}>
              {[2048, 4096, 6144].map((size) => <option key={size} value={size}>{size} px on the long edge</option>)}
            </select>
          </label>}
        </div>
        <div className="export-actions">
          {task === 'palette' && <label className="checkbox"><input type="checkbox" checked={options.labels}
            onChange={(event) => change({ labels: event.target.checked })} /> Color labels</label>}
          <label className="checkbox"><input type="checkbox" checked={options.opaque}
            onChange={(event) => change({ opaque: event.target.checked })} /> Solid background</label>
          {options.opaque && <label className="checkbox">Background color <input type="color" value={options.color}
            onChange={(event) => change({ color: event.target.value })} /></label>}
        </div>
        {(artwork || preview3D) && <figure className="export-preview">
          <img alt={task === 'palette' ? 'Preview of ' + palette.name : 'Preview of the current wheel'}
            src={artwork ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork) : preview3D} />
          {raster && <figcaption>{paletteArt ? paletteArt.width + ' × ' + paletteArt.height : options.resolution + ' px on the long edge'}</figcaption>}
        </figure>}
      </>}
      {task === 'palette' && !palette.colors.length && <p className="note">This palette has no swatches. JSON can preserve an empty palette.</p>}
      <div className="export-actions">
        <button className="export-primary" disabled={busy || (task === 'palette' && format !== 'JSON' && !palette.colors.length)}
          onClick={() => void download()}>{busy ? 'Preparing file…' : task === 'palette' ? 'Download palette' : 'Download wheel'}</button>
      </div>
    </>}
    {error && <p id="export-error" role="alert">{error}</p>}
    <p role="status" className="note">{result}</p>
    <OfflineStatus />
  </div>
}
