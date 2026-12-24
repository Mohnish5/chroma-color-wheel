import 'culori/css'
import { converter, parse, wcagLuminance, type Color as CuloriColor } from 'culori/fn'

export type Color = Readonly<{ mode: 'rgb'; r: number; g: number; b: number }>
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
const toRgb = converter('rgb')
const toLinear = converter('lrgb')
const toOklch = converter('oklch')
const toHsl = converter('hsl')
const toHsv = converter('hsv')
const toLab = converter('lab')

export function rgb(r: number, g: number, b: number): Color {
  if (![r, g, b].every(Number.isFinite)) throw new RangeError('Color channels must be finite')
  return { mode: 'rgb', r: clamp(r), g: clamp(g), b: clamp(b) }
}

export function canonical(input: CuloriColor): Color {
  const { r, g, b } = toRgb(input)
  return rgb(r, g, b)
}

export function parseColor(input: string): Color | undefined {
  const color = parse(input.trim())
  if (!color || (color.alpha !== undefined && color.alpha !== 1)) return
  try {
    return canonical(color)
  } catch {
    return undefined
  }
}

export function fromHex(hex: string): Color {
  const color = /^#[0-9a-f]{6}$/i.test(hex) && parseColor(hex)
  if (!color) throw new RangeError('Expected a six-digit HEX color')
  return color
}

export const rgbBytes = ({ r, g, b }: Color) =>
  [r, g, b].map((channel) => Math.round(255 * channel))
export const hex = (color: Color) =>
  '#' +
  rgbBytes(color)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
export const rgbString = (color: Color) => 'rgb(' + rgbBytes(color).join(', ') + ')'
export const linear = (color: Color) => toLinear(color)
export const luminance = (color: Color) => wcagLuminance(color)!
export const lightness = (color: Color) => toOklch(color).l
export const formats = (color: Color) => ({
  hex: hex(color),
  rgb: rgbBytes(color),
  hsl: toHsl(color),
  hsv: toHsv(color),
  oklch: toOklch(color),
  lab: toLab(color),
  luminance: luminance(color),
})
