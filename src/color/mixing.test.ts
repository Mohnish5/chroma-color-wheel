import { describe, expect, it } from 'vitest'
import { canonical, formats, fromHex, hex, lightness, luminance, parseColor, rgb } from './color'
import { additives, additiveLight, mix, models, referenceMix, shade, tint, tone } from './mixing'
import { ryb } from './ryb'
import { grayscale, nearestValue, valueSteps } from './value'
import { alignedSector } from '../interaction/angles'
import { slots } from '../wheel/geometry/layout'
import { pick } from '../interaction/pick'

const red = fromHex('#ff0000')
const green = fromHex('#00ff00')
const blue = fromHex('#0000ff')
const white = fromHex('#ffffff')
const black = fromHex('#000000')
const bytePattern = /^#[0-9a-f]{6}$/

describe('mixing models', () => {
  it('preserves endpoints and identical inputs in every model', () => {
    for (const model of Object.keys(models) as (keyof typeof models)[]) {
      expect(mix(red, blue, { model, ratio: 0 })).toBe(red)
      expect(mix(red, blue, { model, ratio: 1 })).toBe(blue)
      expect(mix(red, red, { model, ratio: 0.3 })).toBe(red)
      expect(hex(mix(red, blue, { model, ratio: 0.25 }))).toMatch(bytePattern)
    }
  })

  it('hits the digital RYB secondary anchors at equal parts', () => {
    for (const [a, b, target] of [
      [4, 0, 2],
      [0, 8, 10],
      [8, 4, 6],
    ] as const) {
      expect(hex(mix(ryb[a]!.color, ryb[b]!.color, referenceMix))).toBe(
        ryb[target]!.hex.toLowerCase(),
      )
      expect(hex(mix(ryb[b]!.color, ryb[a]!.color, referenceMix))).toBe(
        ryb[target]!.hex.toLowerCase(),
      )
    }
    expect(hex(mix(ryb[0]!.color, ryb[2]!.color, referenceMix))).toBe('#ffa126')
  })

  it('keeps the interpolation continuous across the RYB midpoint', () => {
    const a = ryb[0]!.color
    const b = ryb[8]!.color
    for (const ratio of [0.4999, 0.5001]) {
      const result = mix(a, b, { model: 'ryb', ratio })
      expect(result.g).toBeCloseTo(ryb[10]!.color.g, 3)
      expect(result.r).toBeCloseTo(ryb[10]!.color.r, 3)
      expect(result.b).toBeCloseTo(ryb[10]!.color.b, 3)
    }
  })

  it('adds two full-intensity light channels at the midpoint', () => {
    expect(hex(additiveLight(red, green, 0.5))).toBe('#ffff00')
    expect(hex(additiveLight(green, blue, 0.5))).toBe('#00ffff')
    expect(hex(additiveLight(red, blue, 0.5))).toBe('#ff00ff')
    expect(hex(additiveLight(red, red, 0.5))).toBe('#ff0000')
    expect(hex(additiveLight(black, white, 0.25))).toBe('#bcbcbc')
  })

  it('interpolates approximate density with valid, symmetric results', () => {
    const a = mix(red, blue, { model: 'pigment', ratio: 0.25 })
    expect(hex(a)).toBe(hex(mix(blue, red, { model: 'pigment', ratio: 0.75 })))
    expect(luminance(a)).toBeLessThan(luminance(red))
    expect(hex(a)).toMatch(bytePattern)
    expect(hex(mix(red, fromHex('#4ab388'), { model: 'pigment', ratio: 0.4 }))).toMatch(bytePattern)
  })
})

describe('value and formats', () => {
  it('preserves exact tint, tone and shade endpoints with monotone lightness', () => {
    const gray = rgb(0.35, 0.35, 0.35)
    expect(tint(red, 0)).toBe(red)
    expect(shade(red, 0)).toBe(red)
    expect(tone(red, 0, 0.35)).toBe(red)
    expect(tint(red, 1)).toEqual(white)
    expect(shade(red, 1)).toEqual(black)
    expect(tone(red, 1, 0.35)).toEqual(gray)
    for (const fn of [tint, shade, tone]) {
      const values = [0, 0.25, 0.5, 0.75, 1].map((ratio) => lightness(fn(blue, ratio)))
      expect(values).toEqual([...values].sort((a, b) => (values[4]! >= values[0]! ? a - b : b - a)))
      expect(Math.abs(fn(gray, 0.5).r - fn(gray, 0.5).g)).toBeLessThan(1e-6)
      expect(hex(fn(red, 0.5))).toMatch(bytePattern)
    }
  })

  it('uses luminance-preserving grayscale and ten perceptually matched steps', () => {
    expect(luminance(red)).toBeCloseTo(0.2126, 4)
    expect(luminance(grayscale(red))).toBeCloseTo(luminance(red), 6)
    expect(valueSteps.map(nearestValue)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(hex(valueSteps[0]!)).toBe('#000000')
    expect(hex(valueSteps[9]!)).toBe('#ffffff')
  })

  it('uses one byte rounding rule and handles neutral and invalid colors', () => {
    const color = fromHex('#ae804f')
    expect(formats(color).rgb).toEqual([174, 128, 79])
    expect(formats(color).hex).toBe('#ae804f')
    expect(formats(red).hsl).toMatchObject({ h: 0, s: 1, l: 0.5 })
    expect(formats(blue).hsv).toMatchObject({ h: 240, s: 1, v: 1 })
    expect(formats(white).lab.l).toBeCloseTo(100, 3)
    expect(formats(black).oklch.l).toBe(0)
    expect(formats(fromHex('#808080')).hsl.h).toBeUndefined()
    expect(parseColor('invalid')).toBeUndefined()
    expect(parseColor('#f008')).toBeUndefined()
    expect(() => rgb(NaN, 0, 0)).toThrow()
    expect(hex(canonical({ mode: 'rgb', r: 1.5, g: -0.1, b: 0 }))).toBe('#ff0000')
  })
})

it('aligns five independent windows at every stop with wrap and base movement', () => {
  const offset = slots.front.map((slot) => slot.angle)
  const windowIndices = (mask: number, carrier: number) =>
    offset.map((angle) => alignedSector(carrier, mask, angle))
  expect(windowIndices(0, 0)).toEqual([10, 11, 0, 1, 2])
  expect(windowIndices(30, 0)).toEqual([11, 0, 1, 2, 3])
  expect(windowIndices(360, 0)).toEqual(windowIndices(0, 0))
  expect(windowIndices(0, 30)).toEqual(windowIndices(-30, 0))
  expect(windowIndices(-1, 0)).toEqual(windowIndices(359, 0))
  for (let mask = 0; mask < 360; mask += 30)
    slots.front.forEach((slot, row) => {
      const base = ryb[windowIndices(mask, 0)[row]!]!
      const polar = { angle: mask + slot.angle, r: (slot.inner + slot.outer) / 2 }
      const sample = pick({ face: 'front', front: mask, base: 0, rear: 0 }, polar, polar)?.sample
      expect(sample?.mixing).toEqual({ row, base: base.index })
      expect(sample?.hex).toBe(hex(mix(base.color, additives[row]!.color, referenceMix)))
    })
})
