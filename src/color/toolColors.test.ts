import { describe, expect, it } from 'vitest'
import { fromHex, hex } from './color'
import { contrast, dominantColors, pixelColor, redistribute, simulate, suggestText } from './toolColors'

describe('secondary color tools', () => {
  it('measures contrast without rounding before threshold decisions', () => {
    const white = fromHex('#ffffff')
    expect(contrast(fromHex('#000000'), white)).toBe(21)
    const almost = fromHex('#777777')
    expect(contrast(almost, white)).toBeCloseTo(4.478, 3)
    expect(contrast(almost, white)).toBeLessThan(4.5)
    expect(contrast(suggestText(almost, white, 4.5)!, white)).toBeGreaterThanOrEqual(4.5)
    expect(suggestText(almost, fromHex('#777777'), 7)).toBeUndefined()
  })

  it('applies the Machado transforms and grayscale to an sRGB primary', () => {
    const red = fromHex('#ff0000')
    expect(hex(simulate(red, 'Protanopia'))).toBe('#6d5f00')
    expect(hex(simulate(red, 'Deuteranopia'))).toBe('#a39000')
    expect(hex(simulate(red, 'Tritanopia'))).toBe('#ff000f')
    expect(hex(simulate(red, 'Grayscale'))).toBe('#7f7f7f')
  })

  it('orders populated buckets, skips transparency and composites partial alpha over white', () => {
    const pixels = new Uint8ClampedArray([255,0,0,255, 255,0,0,255, 0,0,255,255, 0,0,0,0])
    expect(dominantColors(pixels, 12)).toEqual(['#ff0000', '#0000ff'])
    expect(dominantColors(pixels, 1)).toEqual(['#ff0000'])
    expect(hex(pixelColor([255, 0, 0, 128])!)).toBe('#ff7f7f')
  })

  it('normalizes proportions even when all previous weight was in one role', () => {
    expect(redistribute([60, 30, 10], 0, 80)).toEqual([80, 15, 5])
    expect(redistribute([100, 0, 0], 0, 45)).toEqual([45, 28, 27])
    expect(redistribute([60, 30, 10], 2, 100)).toEqual([0, 0, 100])
  })

  it('includes a distinct image color instead of repeating nearby highlights', () => {
    const pixels = new Uint8ClampedArray([
      229, 201, 164, 255, 229, 201, 164, 255, 229, 201, 164, 255,
      239, 209, 169, 255, 239, 209, 169, 255, 33, 57, 148, 255,
    ])
    expect(dominantColors(pixels, 2)).toEqual(['#e5c9a4', '#213994'])
  })
})
