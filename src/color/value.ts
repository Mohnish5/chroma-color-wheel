import { canonical, hex, lightness, luminance, rgb, type Color } from './color'

export const grayscale = (color: Color) => {
  const y = luminance(color)
  return canonical({ mode: 'lrgb', r: y, g: y, b: y })
}

export const valueSteps = Array.from({ length: 10 }, (_, index) => {
  const value = Math.round((255 * index) / 9) / 255
  return rgb(value, value, value)
})
export const values = valueSteps.map(hex)

export function nearestValue(color: Color): number {
  const target = lightness(color)
  return valueSteps.reduce(
    (nearest, candidate, index) =>
      Math.abs(lightness(candidate) - target) < Math.abs(lightness(valueSteps[nearest]!) - target)
        ? index
        : nearest,
    0,
  )
}
