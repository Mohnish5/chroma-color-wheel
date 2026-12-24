import { fromHex, luminance, rgbBytes } from './color'
import { colorCode } from './readouts'

export type FileSwatch = { hex: string; name: string; locked?: boolean }
export type FilePalette = { name: string; colors: FileSwatch[] }
export type VisualOptions = { labels: boolean; vertical: boolean; background?: string }
export const paletteFormats = ['ASE', 'GPL', 'SVG', 'PNG', 'JSON', 'CSS', 'HEX', 'RGB', 'HSL'] as const
export type PaletteFormat = typeof paletteFormats[number]

export const xml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!)
const singleLine = (value: string) => value.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()
export function filename(value: string) {
  const stem = value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '').toLowerCase().slice(0, 72).replace(/-+$/, '') || 'chroma'
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(stem) ? 'chroma-' + stem : stem
}

export function ase(palette: FilePalette): ArrayBuffer {
  const group = singleLine(palette.name)
  const names = [group, ...palette.colors.map(({ name }) => singleLine(name))]
  const nameBytes = (name: string) => 2 + (name.length + 1) * 2
  const bytes = new ArrayBuffer(12 + 12 + nameBytes(group) + names.slice(1).reduce((sum, name) => sum + 24 + nameBytes(name), 0))
  const view = new DataView(bytes)
  let cursor = 0
  const u16 = (value: number) => { view.setUint16(cursor, value); cursor += 2 }
  const u32 = (value: number) => { view.setUint32(cursor, value); cursor += 4 }
  const text = (value: string) => {
    u16(value.length + 1)
    for (let index = 0; index < value.length; index++) u16(value.charCodeAt(index))
    u16(0)
  }
  u32(0x41534546)
  u16(1)
  u16(0)
  u32(palette.colors.length + 2)
  u16(0xc001)
  u32(nameBytes(group))
  text(group)
  palette.colors.forEach(({ hex }, index) => {
    const name = names[index + 1]!
    u16(1)
    u32(nameBytes(name) + 18)
    text(name)
    u32(0x52474220)
    for (const channel of rgbBytes(fromHex(hex))) {
      view.setFloat32(cursor, channel / 255)
      cursor += 4
    }
    u16(2)
  })
  u16(0xc002)
  u32(0)
  return bytes
}

export function paletteDocument(palette: FilePalette) {
  return JSON.stringify({ kind: 'chroma-palette', version: 1, palette }, null, 2) + '\n'
}

export function paletteText(palette: FilePalette, format: Exclude<PaletteFormat, 'SVG' | 'PNG' | 'ASE'>) {
  if (format === 'JSON') return paletteDocument(palette)
  if (format === 'GPL') {
    return ['GIMP Palette', 'Name: ' + singleLine(palette.name), 'Columns: 0', '#',
      ...palette.colors.map(({ hex, name }) => rgbBytes(fromHex(hex)).join(' ') + '\t' + singleLine(name)), ''].join('\n')
  }
  if (format === 'CSS') {
    const prefix = filename(palette.name)
    return ':root {\n' + palette.colors.map(({ hex, name }, index) =>
      '  --' + prefix + '-' + (index + 1) + '-' + filename(name) + ': ' + hex + ';').join('\n') + '\n}\n'
  }
  return palette.colors.map(({ hex }) => colorCode(hex, format)).join('\n') + '\n'
}

export function paletteSvg(palette: FilePalette, options: VisualOptions, resolution?: number) {
  const cellWidth = 164
  const cellHeight = 112
  const padding = 12
  const gap = 4
  const n = Math.max(1, palette.colors.length)
  const w = padding * 2 + cellWidth + (options.vertical ? 0 : (cellWidth + gap) * (n - 1))
  const h = padding * 2 + cellHeight + (options.vertical ? (cellHeight + gap) * (n - 1) : 0)
  const scale = resolution ? resolution / Math.max(w, h) : 1
  const width = Math.max(1, Math.round(w * scale))
  const height = Math.max(1, Math.round(h * scale))
  const swatches = palette.colors.map(({ hex, name }, i) => {
    const x = padding + (options.vertical ? 0 : i * (cellWidth + gap))
    const y = padding + (options.vertical ? i * (cellHeight + gap) : 0)
    const fg = luminance(fromHex(hex)) > 0.179 ? '#000000' : '#ffffff'
    const label = singleLine(name)
    const short = label.length > 22 ? label.slice(0, 21) + '…' : label
    return `<g transform="translate(${x} ${y})"><title>${xml(label)} ${hex}</title><rect width="${cellWidth}" height="${cellHeight}" fill="${hex}"/>` +
      (options.labels ? `<text x="10" y="83" font-size="11" fill="${fg}">${xml(short)}</text><text x="10" y="100" font-size="12" fill="${fg}">${hex}</text>` : '') + '</g>'
  }).join('')
  return {
    width, height,
    markup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${width}" height="${height}" font-family="Arial, sans-serif"><title>${xml(singleLine(palette.name))}</title>` +
      (options.background ? `<rect width="100%" height="100%" fill="${options.background}"/>` : '') + swatches + '</svg>',
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid Chroma document.')
  return value as Record<string, unknown>
}

function nameField(value: unknown) {
  if (typeof value !== 'string' || !singleLine(value) || value.length > 256) throw Error('Invalid palette or swatch name.')
  return singleLine(value)
}

function readPalette(value: unknown): FilePalette {
  const input = record(value)
  if (!Array.isArray(input.colors)) throw Error('Palette colors must be an array.')
  return { name: nameField(input.name), colors: input.colors.map((entry): FileSwatch => {
    const { name, hex, locked } = record(entry)
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex) || (locked !== undefined && typeof locked !== 'boolean'))
      throw Error('Each swatch must have a six-digit HEX value and an optional lock state.')
    return { name: nameField(name), hex: hex.toLowerCase(), locked }
  }) }
}

export type LibraryBackup = { palettes: FilePalette[]; working: number | null }
export function backupDocument(backup: LibraryBackup) {
  return JSON.stringify({ kind: 'chroma-library', version: 1, ...backup }, null, 2) + '\n'
}

export function readPaletteDocument(text: string): { kind: 'palette'; palette: FilePalette } | ({ kind: 'library' } & LibraryBackup) {
  const input = record(JSON.parse(text))
  if (input.version !== 1) throw Error('This Chroma file version is unsupported.')
  if (input.kind === 'chroma-palette') return { kind: 'palette', palette: readPalette(input.palette) }
  if (input.kind !== 'chroma-library' || !Array.isArray(input.palettes)) throw Error('Choose a Chroma palette or library JSON file.')
  const palettes = input.palettes.map(readPalette)
  const working = input.working
  if (working !== null && (typeof working !== 'number' || !Number.isInteger(working) || working < 0 || working >= palettes.length))
    throw Error('The working palette index is invalid.')
  return { kind: 'library', palettes, working }
}
