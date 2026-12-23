import { describe, expect, it } from 'vitest'
import { colorCode, copyFormats, editColor } from './readouts'

describe('inspector color values', () => {
  it('round-trips rounded sRGB samples in every supported format', () => {
    for (const value of ['#336699', '#ff0000', '#808080', '#000000', '#ffffff', '#2867b5']) {
      for (const format of copyFormats) {
        expect(editColor(colorCode(value, format), format), format + ' ' + value).toMatchObject({ hex: value })
      }
    }
  })

  it('reports clipping for perceptual coordinates outside sRGB', () => {
    expect(editColor('oklch(65% 0.4 40)', 'OKLCH')).toMatchObject({ clipped: true })
  })

  it('rejects invalid channels, missing units, and transparency', () => {
    expect(editColor('#12345678', 'HEX')).toHaveProperty('error')
    expect(editColor('rgb(256, 0, 0)', 'RGB')).toHaveProperty('error')
    expect(editColor('rgb(50,, 12, 30)', 'RGB')).toHaveProperty('error')
    expect(editColor('hsl(20 50 50%)', 'HSL')).toHaveProperty('error')
    expect(editColor('hsv(20 50% 101%)', 'HSV')).toHaveProperty('error')
    expect(editColor('lab(50 126 0)', 'CIELAB')).toHaveProperty('error')
    expect(editColor('cmyk(20% 0% 0% -1%)', 'CMYK')).toHaveProperty('error')
  })

  it('uses conventional black extraction for approximate CMYK', () => {
    expect(colorCode('#000000', 'CMYK')).toBe('cmyk(0% 0% 0% 100%)')
    expect(colorCode('#ff0000', 'CMYK')).toBe('cmyk(0% 100% 100% 0%)')
  })
})
