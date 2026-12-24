import { converter, type Color as CuloriColor } from 'culori/fn'
import { canonical, formats, fromHex, hex, rgb, rgbString } from './color'

export const copyFormats = ['HEX', 'RGB', 'HSL', 'HSV', 'OKLCH', 'CIELAB', 'CMYK'] as const
export type CopyFormat = (typeof copyFormats)[number]

const round = (value: number) => Number(value.toFixed(4))
const percent = (value: number) => round(value * 100) + '%'
const toRgb = converter('rgb')

export function colorCode(value: string, format: CopyFormat) {
  if (format === 'HEX') return value
  const color = fromHex(value)
  if (format === 'RGB') return rgbString(color)
  if (format === 'CMYK') {
    const max = Math.max(color.r, color.g, color.b)
    const inks = max === 0 ? [0, 0, 0] : [color.r, color.g, color.b].map((channel) => 1 - channel / max)
    return `cmyk(${[...inks, 1 - max].map(percent).join(' ')})`
  }
  const data = formats(color)
  if (format === 'HSL') {
    const { h = 0, s, l } = data.hsl
    return `hsl(${round(h)} ${percent(s)} ${percent(l)})`
  }
  if (format === 'HSV') {
    const { h = 0, s, v } = data.hsv
    return `hsv(${round(h)} ${percent(s)} ${percent(v)})`
  }
  if (format === 'OKLCH') {
    const { l, c, h = 0 } = data.oklch
    return `oklch(${percent(l)} ${round(c)} ${round(h)})`
  }
  const { l, a, b } = data.lab
  return `lab(${round(l)} ${round(a)} ${round(b)})`
}

type EditResult = { hex: string; clipped: boolean } | { error: string }
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/

function number(token: string, min: number, max: number, suffix = '') {
  if (suffix && !token.endsWith(suffix)) return NaN
  const raw = suffix ? token.slice(0, -suffix.length) : token
  const value = Number(raw)
  return decimal.test(raw) && value >= min && value <= max ? value : NaN
}

export function editColor(input: string, format: CopyFormat): EditResult {
  const value = input.trim().toLowerCase()
  if (format === 'HEX') {
    if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/.test(value))
      return { error: 'Enter a three- or six-digit HEX color, such as #369 or #336699.' }
    return { hex: value.length === 4 ? '#' + [...value.slice(1)].map((digit) => digit.repeat(2)).join('') : value, clipped: false }
  }
  const name = format === 'CIELAB' ? 'lab' : format.toLowerCase()
  const body = value.startsWith(name + '(') && value.endsWith(')') ? value.slice(name.length + 1, -1).trim() : ''
  const channels = body.includes(',') ? body.split(',').map((part) => part.trim()) : body.split(/\s+/)
  const example = colorCode('#336699', format)
  const invalid = { error: 'Use the format and channel ranges shown, for example ' + example + '.' }
  if (channels.length !== (format === 'CMYK' ? 4 : 3)) return invalid
  const [first, second, third] = channels as [string, string, string]
  const ratio = (token: string) => number(token, 0, 100, '%') / 100
  if (format === 'RGB' || format === 'CMYK') {
    const [a, b, c, k = 0] = channels.map(format === 'RGB' ? (token) => number(token, 0, 255) / 255 : ratio)
    if (![a, b, c, k].every(Number.isFinite)) return invalid
    return { hex: hex(format === 'RGB' ? rgb(a!, b!, c!) : rgb((1 - a!) * (1 - k), (1 - b!) * (1 - k), (1 - c!) * (1 - k))), clipped: false }
  }
  const hue = (token: string) => number(token, 0, 360)
  let color: CuloriColor
  switch (format) {
    case 'HSL': color = { mode: 'hsl', h: hue(first), s: ratio(second), l: ratio(third) }; break
    case 'HSV': color = { mode: 'hsv', h: hue(first), s: ratio(second), v: ratio(third) }; break
    case 'OKLCH': color = { mode: 'oklch', l: ratio(first), c: number(second, 0, 0.4), h: hue(third) }; break
    case 'CIELAB': color = { mode: 'lab', l: number(first, 0, 100), a: number(second, -125, 125), b: number(third, -125, 125) }; break
  }
  if (Object.values(color).some((channel) => typeof channel === 'number' && !Number.isFinite(channel))) return invalid
  const converted = toRgb(color)
  const channelsRgb = [converted.r, converted.g, converted.b]
  if (!channelsRgb.every(Number.isFinite)) return invalid
  return { hex: hex(canonical(converted)), clipped: channelsRgb.some((channel) => channel < -0.00001 || channel > 1.00001) }
}

export const channelRanges: Record<CopyFormat, string> = {
  HEX: '3 or 6 hexadecimal digits',
  RGB: 'Channels 0–255',
  HSL: 'Hue 0–360°, saturation and lightness 0–100%',
  HSV: 'Hue 0–360°, saturation and value 0–100%',
  OKLCH: 'Lightness 0–100%, chroma 0–0.4, hue 0–360°',
  CIELAB: 'D50 Lab. Lightness 0–100, a and b −125 to 125',
  CMYK: 'Four percentages from 0–100%. Profile-independent approximation',
}
