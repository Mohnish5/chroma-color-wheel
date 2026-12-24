import { useEffect, useMemo, useRef, useState } from 'react'
import { fromHex, hex, rgbString } from '../../color/color'
import { dominantColors, pixelColor } from '../../color/toolColors'
import { CopyColor } from '../CopyColor'
import type { SavedPalette } from '../savedPalettes'

const maxBytes = 20 * 1024 * 1024
const maxPixels = 24_000_000
const formats = 'image/png,image/jpeg,image/webp,image/avif,image/bmp,image/gif'

function previewSize(image: ImageBitmap, bound: number) {
  const scale = Math.min(1, bound / Math.max(image.width, image.height))
  return { width: Math.max(1, Math.round(image.width * scale)), height: Math.max(1, Math.round(image.height * scale)) }
}

export function ImageColors({ palettes, addColors, setKey }: {
  palettes: SavedPalette[]
  addColors: (id: string, colors: string[]) => void
  setKey: (color: string) => void
}) {
  const [image, setImage] = useState<{ bitmap: ImageBitmap; name: string; pixels: Uint8ClampedArray }>()
  const [size, setSize] = useState(5)
  const [point, setPoint] = useState<[string, string]>(['0', '0'])
  const [selected, setSelected] = useState<string>()
  const [destination, setDestination] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sampleCanvas = useRef<CanvasRenderingContext2D | null>(null)
  useEffect(() => () => { request.current++ }, [])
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
  const extracted = useMemo(() => image ? dominantColors(image.pixels, size) : [], [image, size])

  async function load(file: File) {
    const current = ++request.current
    setError('')
    setMessage('')
    setLoading(false)
    if (!formats.split(',').includes(file.type)) {
      setError('Choose a PNG, JPEG, WebP, AVIF, BMP or GIF image.')
      return
    }
    if (file.size > maxBytes) {
      setError('Choose an image no larger than 20 MiB.')
      return
    }
    setLoading(true)
    let bitmap: ImageBitmap | undefined
    try {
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
      setImage({ bitmap, name: file.name, pixels })
      bitmap = undefined
      setPoint(['0', '0'])
      setSelected(dominantColors(pixels, 1)[0])
      setMessage('Image ready to sample.')
    } catch {
      if (request.current === current) setError('This image could not be decoded in your browser.')
    } finally {
      bitmap?.close()
      if (request.current === current) setLoading(false)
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
    <div className="tool-stack">
      <div className="tool-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
        event.preventDefault()
        const file = event.dataTransfer.files[0]
        if (file) void load(file)
      }}>
        <label className="field">{image ? 'Replace image' : 'Choose or drop an image'}
          <input ref={fileInput} type="file" accept={formats} aria-invalid={!!error}
            aria-describedby={error ? 'image-error' : 'image-help'} onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void load(file)
              event.target.value = ''
            }} />
        </label>
        <p className="note" id="image-help">Images stay in this browser. Up to 20 MiB and 24 megapixels.</p>
      </div>
      {error && <p id="image-error" role="alert">{error}</p>}
      <p role="status" className="note">{loading ? 'Decoding image…' : message}</p>
      {image && <>
        <div className="tool-row">
          <p>{image.name} · {image.bitmap.width} × {image.bitmap.height}</p>
          <button onClick={() => {
            request.current++
            setLoading(false)
            setImage(undefined)
            setSelected(undefined)
            setError('')
            setMessage('Image cleared.')
            fileInput.current?.focus()
          }}>Clear image</button>
        </div>
        <canvas ref={canvas} className="tool-image" role="img" aria-label={'Pixel sampling preview of ' + image.name}
          style={{ inlineSize: 'min(100%, ' + (43 * image.bitmap.width / image.bitmap.height) + 'dvh)' }}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            pick((event.clientX - rect.left) * image.bitmap.width / rect.width,
              (event.clientY - rect.top) * image.bitmap.height / rect.height)
          }} />
        <p className="note">Click the image or enter original pixel coordinates. Translucent pixels are shown over white.</p>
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
        <label className="field">Maximum palette size · {size}
          <input type="range" min="2" max="12" value={size} onChange={(event) => setSize(event.target.valueAsNumber)} />
        </label>
        <div className="tool-row">
          {extracted.map((color) => <button key={color} aria-pressed={selected === color}
            onClick={() => { setSelected(color); setMessage('Selected ' + color) }}>
            <i className="tool-chip" style={{ backgroundColor: color }} /><code>{color}</code>
          </button>)}
        </div>
        {!extracted.length && <p>No opaque or translucent colors were found.</p>}
        {selected && <div className="tool-row">
          <i className="tool-chip" style={{ backgroundColor: selected }} />
          <code>{selected} · {rgbString(fromHex(selected))}</code>
          <CopyColor value={selected} label="Copy HEX from image" text="Copy HEX" />
          <CopyColor value={rgbString(fromHex(selected))} label="Copy RGB from image" text="Copy RGB" />
          <button onClick={() => setKey(selected)}>Use as harmony key</button>
        </div>}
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
    </div>
  )
}
