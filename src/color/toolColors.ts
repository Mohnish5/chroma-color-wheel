import { converter } from 'culori/fn'
import { canonical, fromHex, hex, linear, luminance, rgb, type Color } from './color'
import { shade, tint } from './mixing'
import { grayscale } from './value'

export const contrast = (a: Color, b: Color) => {
  const first = luminance(a)
  const second = luminance(b)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

const oklab = converter('oklab')
function distance(a: Color, b: Color) {
  const x = oklab(a)
  const y = oklab(b)
  return (x.l - y.l) ** 2 + (x.a - y.a) ** 2 + (x.b - y.b) ** 2
}

export function nearestColor<T extends { color: Color }>(color: Color, choices: readonly T[]): T | undefined {
  return choices.reduce<T | undefined>((best, next) =>
    !best || distance(color, next.color) < distance(color, best.color) ? next : best, undefined)
}

export function suggestText(text: Color, background: Color, threshold: number) {
  const choices: { color: Color }[] = []
  for (const blend of [shade, tint]) {
    for (let step = 0; step <= 255; step++) {
      const color = fromHex(hex(blend(text, step / 255)))
      if (contrast(color, background) >= threshold) {
        choices.push({ color })
        break
      }
    }
  }
  return nearestColor(text, choices)?.color
}

// Machado, Oliveira and Fernandes (2009), severity 1.0, applied to linear sRGB.
const matrices = {
  Protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  Deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  Tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
} as const
export const simulations = ['Protanopia', 'Deuteranopia', 'Tritanopia', 'Grayscale'] as const
export type Simulation = typeof simulations[number]

export function simulate(color: Color, mode: Simulation) {
  if (mode === 'Grayscale') return grayscale(color)
  const { r, g, b } = linear(color)
  const [red, green, blue] = matrices[mode].map(([x, y, z]) => x * r + y * g + z * b)
  return canonical({ mode: 'lrgb', r: red!, g: green!, b: blue! })
}

export function pixelColor(bytes: ArrayLike<number>, index = 0) {
  const alpha = bytes[index + 3]! / 255
  if (alpha === 0) return undefined
  // Show and sample translucent pixels over the same white mat.
  const channel = (offset: number) => ((bytes[index + offset]! / 255) * alpha + 1 - alpha)
  return rgb(channel(0), channel(1), channel(2))
}

// Rank 5-bit RGB buckets by population and skip perceptually close swatches.
export function dominantColors(bytes: Uint8ClampedArray, count: number) {
  const histogram = new Map<number, { r: number; g: number; b: number; count: number }>()
  for (let index = 0; index < bytes.length; index += 4) {
    const color = pixelColor(bytes, index)
    if (!color) continue
    const { r, g, b } = color
    const key = (Math.floor(r * 31) << 10) | (Math.floor(g * 31) << 5) | Math.floor(b * 31)
    const bucket = histogram.get(key)
    if (bucket) { bucket.r += r; bucket.g += g; bucket.b += b; bucket.count++ }
    else histogram.set(key, { r, g, b, count: 1 })
  }
  const selected: Color[] = []
  for (const bucket of [...histogram.values()].sort((a, b) => b.count - a.count)) {
    if (selected.length >= count) break
    const sample = rgb(bucket.r / bucket.count, bucket.g / bucket.count, bucket.b / bucket.count)
    if (selected.every((color) => distance(sample, color) >= 0.096 ** 2)) selected.push(sample)
  }
  return selected.map(hex)
}

export function redistribute(values: readonly [number, number, number], index: number, next: number): [number, number, number] {
  const others = [0, 1, 2].filter((item) => item !== index)
  const [a, b] = others as [0 | 1 | 2, 0 | 1 | 2]
  const remaining = 100 - next
  const weight = values[a] + values[b]
  const result: [number, number, number] = [...values]
  result[index] = next
  result[a] = Math.round(remaining * (weight ? values[a] / weight : 0.5))
  result[b] = remaining - result[a]
  return result
}
