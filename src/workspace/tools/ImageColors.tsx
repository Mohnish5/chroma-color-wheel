import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { fromHex, hex, rgbString } from '../../color/color'
import { dominantColors, pixelColor } from '../../color/toolColors'
import { CopyColor } from '../CopyColor'
import type { SavedPalette } from '../savedPalettes'

const maxBytes = 20 * 1024 * 1024
const maxPixels = 24_000_000
const maxPaletteSize = 12
const formats = 'image/png,image/jpeg,image/webp,image/avif,image/bmp,image/gif'

function previewSize(image: ImageBitmap, bound: number) {
  const scale = Math.min(1, bound / Math.max(image.width, image.height))
  return { width: Math.max(1, Math.round(image.width * scale)), height: Math.max(1, Math.round(image.height * scale)) }
}

export function ImageColors({ demo, palettes, addColors, setKey }: {
  demo: string
  palettes: SavedPalette[]
  addColors: (id: string, colors: string[]) => void
  setKey: (color: string) => void
}) {
  const [image, setImage] = useState<{ bitmap: ImageBitmap; name: string; colors: string[] }>()
  const [size, setSize] = useState(5)
  const [point, setPoint] = useState<[string, string]>(['0', '0'])
  const [selected, setSelected] = useState<string>()
  const [destination, setDestination] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef(0)
  const fetchExample = useRef<AbortController>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sampleCanvas = useRef<CanvasRenderingContext2D | null>(null)
  const startExample = useEffectEvent(() => { void load(demo) })
  useEffect(() => {
    startExample()
    return () => {
      request.current++
      fetchExample.current?.abort()
    }
  }, [])
  useEffect(() => {
    if (!image) return
    const { bitmap } = image
    const target = canvas.current!
    const dimensions = previewSize(bitmap, 1000)
    target.width = dimensions.width
    target.height = dimensions.height
    target.getContext('2d')?.drawImage(bitmap, 0, 0, target.width, target.height)
    return () => bitmap.close()
  }, [image])
  const extracted = image?.colors.slice(0, size) ?? []

  async function load(source: File | string) {
    const current = ++request.current
    fetchExample.current?.abort()
    setError('')
    setMessage('')
    setLoading(false)
    if (typeof source !== 'string' && !formats.split(',').includes(source.type)) {
      setError('Choose a PNG, JPEG, WebP, AVIF, BMP or GIF image.')
      return
    }
    if (typeof source !== 'string' && source.size > maxBytes) {
      setError('Choose an image no larger than 20 MiB.')
      return
    }
    setLoading(true)
    const controller = typeof source === 'string' ? new AbortController() : null
    fetchExample.current = controller
    let bitmap: ImageBitmap | undefined
    try {
      const file = typeof source === 'string' ? await fetch(source, { signal: controller?.signal }).then((response) => {
        if (!response.ok) throw Error('Example image unavailable')
        return response.blob()
      }) : source
      if (current !== request.current) return
      bitmap = await createImageBitmap(file)
      if (current !== request.current) return
      if (bitmap.width * bitmap.height > maxPixels || Math.max(bitmap.width, bitmap.height) > 12000) {
        setError('Choose an image with at most 24 megapixels and no side longer than 12,000 pixels.')
        return
      }
      const small = document.createElement('canvas')
      Object.assign(small, previewSize(bitmap, 192))
      const context = small.getContext('2d', { willReadFrequently: true })
      if (!context) throw Error('Image processing unavailable')
      context.drawImage(bitmap, 0, 0, small.width, small.height)
      const pixels = context.getImageData(0, 0, small.width, small.height).data
      const colors = dominantColors(pixels, maxPaletteSize)
      setImage({ bitmap, name: typeof source === 'string' ? 'Studio still life' : source.name, colors })
      bitmap = undefined
      setPoint(['0', '0'])
      setSelected(colors[0])
      setMessage('')
    } catch {
      if (request.current === current) setError(typeof source === 'string' ? 'The example image could not load. You can still choose an image.' : 'This image could not be decoded in your browser.')
    } finally {
      bitmap?.close()
      if (request.current === current) {
        fetchExample.current = null
        setLoading(false)
      }
    }
  }

  function pick(x: number, y: number) {
    if (!image) return
    const { bitmap } = image
    const column = Math.max(0, Math.min(bitmap.width - 1, Math.floor(x)))
    const row = Math.max(0, Math.min(bitmap.height - 1, Math.floor(y)))
    setPoint([String(column), String(row)])
    if (!sampleCanvas.current) {
      const pixel = document.createElement('canvas')
      pixel.width = pixel.height = 1
      sampleCanvas.current = pixel.getContext('2d', { willReadFrequently: true })
    }
    const context = sampleCanvas.current
    if (!context) return
    context.clearRect(0, 0, 1, 1)
    context.drawImage(bitmap, column, row, 1, 1, 0, 0, 1, 1)
    const color = pixelColor(context.getImageData(0, 0, 1, 1).data)
    setSelected(color ? hex(color) : undefined)
    setMessage(color ? 'Pixel ' + column + ', ' + row + ' · ' + hex(color) : 'This pixel is transparent.')
  }
  const destinationValid = destination === '' || palettes.some(({ id }) => id === destination)
  return (
    <div className="tool-stack tool-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
        event.preventDefault()
        const file = event.dataTransfer.files[0]
        if (file) void load(file)
      }}>
      <div className="tool-row">
        <label className="image-chooser">Choose or drop an image
          <input ref={fileInput} type="file" accept={formats} aria-invalid={!!error} aria-label="Choose or drop an image"
            aria-describedby={error ? 'image-error' : 'image-help'} onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void load(file)
              event.target.value = ''
            }} />
        </label>
        <button aria-label="Reset example" onClick={() => void load(demo)}>Reset</button>
      </div>
      <p className="note" id="image-help">Up to 20 MiB and 24 MP. Images stay in this browser.</p>
      {error && <p id="image-error" role="alert">{error}</p>}
      {loading && <p role="status" className="note">Decoding image…</p>}
      {image && <>
        <div className="tool-row">
          <p>{image.name} · {image.bitmap.width} × {image.bitmap.height}</p>
          <button onClick={() => {
            request.current++
            fetchExample.current?.abort()
            fetchExample.current = null
            setLoading(false)
            setImage(undefined)
            setSelected(undefined)
            setError('')
            setMessage('Image cleared.')
            fileInput.current?.focus()
          }}>Clear image</button>
        </div>
        <canvas ref={canvas} className="tool-image" role="img" aria-label={'Pixel sampling preview of ' + image.name}
          style={{ inlineSize: 'min(100%, ' + (72 * image.bitmap.width / image.bitmap.height) + 'svh)' }}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            pick((event.clientX - rect.left) * image.bitmap.width / rect.width,
              (event.clientY - rect.top) * image.bitmap.height / rect.height)
          }} />
        <label className="field">Maximum palette size · {size}
          <input type="range" min="2" max={maxPaletteSize} value={size} onChange={(event) => setSize(event.target.valueAsNumber)} />
        </label>
        <div className="tool-row">
          {extracted.map((color) => <button key={color} aria-pressed={selected === color}
            onClick={() => { setSelected(color); setMessage('Selected ' + color) }}>
            <i className="tool-chip" style={{ backgroundColor: color }} /><code dir="ltr">{color}</code>
          </button>)}
        </div>
        {!extracted.length && <p>No opaque or translucent colors were found.</p>}
        {selected && <div className="tool-row">
          <i className="tool-chip" style={{ backgroundColor: selected }} />
          <code dir="ltr">{selected} · {rgbString(fromHex(selected))}</code>
          <CopyColor value={selected} label="Copy HEX from image" text="Copy HEX" />
          <CopyColor value={rgbString(fromHex(selected))} label="Copy RGB from image" text="Copy RGB" />
          <button onClick={() => setKey(selected)}>Use as harmony key</button>
        </div>}
        <details className="tool-details">
          <summary>Sample by pixel coordinates</summary>
          <form className="tool-row" onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            pick(Number(data.get('x')), Number(data.get('y')))
          }}>
            <label className="field">Pixel x <input name="x" type="number" min="0" max={image.bitmap.width - 1} value={point[0]}
              onChange={(event) => setPoint([event.target.value, point[1]])} required /></label>
            <label className="field">Pixel y <input name="y" type="number" min="0" max={image.bitmap.height - 1} value={point[1]}
              onChange={(event) => setPoint([point[0], event.target.value])} required /></label>
            <button>Sample pixel</button>
          </form>
          <p className="note">Select a point on the image or enter original pixel coordinates. Translucent pixels are shown over white.</p>
        </details>
        <p className="note">Harmony uses the nearest swatch in the active wheel model.</p>
        <div className="tool-row">
          <label className="field">Save to palette
            <select value={destinationValid ? destination : ''} onChange={(event) => setDestination(event.target.value)}>
              <option value="">New image palette</option>
              {palettes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <button disabled={!extracted.length} onClick={() => {
            addColors(destinationValid ? destination : '', extracted)
            setMessage('Added ' + extracted.length + ' colors to the palette library.')
          }}>Save extracted colors</button>
          <button disabled={!selected} onClick={() => {
            if (selected) addColors(destinationValid ? destination : '', [selected])
            setMessage('Added selected color to the palette library.')
          }}>Save selected color</button>
        </div>
      </>}
      <p role="status" className={message ? 'note' : 'visually-hidden'}>{message}</p>
      {image && <p>Sample a shadow and a highlight from one object to build a pair of related brand colors.</p>}
    </div>
  )
}
