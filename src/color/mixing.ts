import { interpolate } from 'culori/fn'
import { canonical, clamp, fromHex, hex, linear, rgb, type Color } from './color'
import { ryb } from './ryb'

export const models = {
  ryb: 'Artistic RYB',
  additive: 'Additive RGB light',
  pigment: 'Approximate pigment',
}
export type Model = keyof typeof models
export type Mixing = Readonly<{ model: Model; ratio: number }>
export const referenceMix: Mixing = { model: 'ryb', ratio: 0.5 }
export const white = rgb(1, 1, 1)
export const black = rgb(0, 0, 0)
const neutralMidpoint = fromHex('#766c58')
export const additives = [
  ryb[4]!,
  ryb[0]!,
  ryb[8]!,
  { name: 'White', color: white },
  { name: 'Black', color: black },
]

function same(a: Color, b: Color) {
  return a.r === b.r && a.g === b.g && a.b === b.b
}

function perceptual(a: Color, b: Color, t: number) {
  if (t === 0 || same(a, b)) return a
  if (t === 1) return b
  return canonical(interpolate([a, b], 'oklab')(t))
}

export const tint = (base: Color, ratio: number) => perceptual(base, white, clamp(ratio))
export const shade = (base: Color, ratio: number) => perceptual(base, black, clamp(ratio))
export const tone = (base: Color, ratio: number, gray = 0.5) =>
  perceptual(base, rgb(gray, gray, gray), clamp(ratio))

export function additiveLight(base: Color, added: Color, ratio: number): Color {
  const a = linear(base)
  const b = linear(added)
  const baseGain = Math.min(1, 2 * (1 - ratio))
  const addedGain = Math.min(1, 2 * ratio)
  return canonical({
    mode: 'lrgb',
    r: clamp(a.r * baseGain + b.r * addedGain),
    g: clamp(a.g * baseGain + b.g * addedGain),
    b: clamp(a.b * baseGain + b.b * addedGain),
  })
}

function pigment(base: Color, added: Color, ratio: number): Color {
  const a = linear(base)
  const b = linear(added)
  // Weighted optical-density proxy using three broad linear-light channels.
  const floor = 0.01
  const blend = (x: number, y: number) =>
    clamp((x + floor) ** (1 - ratio) * (y + floor) ** ratio - floor)
  return canonical({ mode: 'lrgb', r: blend(a.r, b.r), g: blend(a.g, b.g), b: blend(a.b, b.b) })
}

function artistic(base: Color, added: Color, ratio: number): Color {
  if (same(added, white)) return tint(base, ratio)
  if (same(added, black)) return shade(base, ratio)
  const a = ryb.findIndex((family) => same(family.color, base))
  const b = ryb.findIndex((family) => same(family.color, added))
  if (a < 0 || b < 0) return perceptual(base, added, ratio)
  const arc = ((b - a + 18) % 12) - 6
  const midpointIndex = (a + arc / 2 + 12) % 12
  const lowerIndex = Math.floor(midpointIndex)
  const midpoint =
    Math.abs(arc) === 6
      ? neutralMidpoint
      : perceptual(ryb[lowerIndex]!.color, ryb[(lowerIndex + 1) % 12]!.color, midpointIndex % 1)
  return ratio <= 0.5
    ? perceptual(base, midpoint, 2 * ratio)
    : perceptual(midpoint, added, 2 * ratio - 1)
}

export function mix(base: Color, added: Color, { model, ratio }: Mixing): Color {
  if (!Number.isFinite(ratio)) throw new RangeError('Mixing ratio must be finite')
  const t = clamp(ratio)
  if (t === 0 || same(base, added)) return base
  if (t === 1) return added
  if (model === 'additive') return additiveLight(base, added, t)
  if (model === 'pigment') return pigment(base, added, t)
  return artistic(base, added, t)
}

export const frontTracks = (settings: Mixing) =>
  additives.map((added) => ryb.map((base) => hex(mix(base.color, added.color, settings))))
export const defaultTracks = frontTracks(referenceMix)
