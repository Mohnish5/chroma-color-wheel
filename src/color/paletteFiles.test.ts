import { describe, expect, it } from 'vitest'
import { ase, backupDocument, filename, paletteDocument, paletteSvg, paletteText, readPaletteDocument } from './paletteFiles'

const palette = { name: 'Studio & field', colors: [
  { name: 'Étain <mat>', hex: '#336699', locked: true },
  { name: 'Blanc', hex: '#ffffff', locked: false },
] }

describe('palette files', () => {
  it('creates portable download names, including Windows device names', () => {
    expect(filename('CON')).toBe('chroma-con')
    expect(filename('Étain / mat')).toBe('etain-mat')
    expect(filename('照明')).toBe('chroma')
    expect(filename('a'.repeat(71) + ' b')).toBe('a'.repeat(71))
  })
  it('encodes ASE group and color blocks with big endian UTF-16 and RGB floats', () => {
    const view = new DataView(ase(palette))
    expect(view.getUint32(0)).toBe(0x41534546)
    expect(view.getUint16(4)).toBe(1)
    expect(view.getUint16(6)).toBe(0)
    expect(view.getUint32(8)).toBe(4)
    let offset = 12
    const blocks = []
    while (offset < view.byteLength) {
      const type = view.getUint16(offset)
      const length = view.getUint32(offset + 2)
      const start = offset + 6
      if (type === 0xc002) blocks.push([type, length])
      else {
        const count = view.getUint16(start)
        const name = Array.from({ length: count - 1 }, (_, i) => String.fromCharCode(view.getUint16(start + 2 + i * 2))).join('')
        const next = start + 2 + count * 2
        expect(view.getUint16(next - 2)).toBe(0)
        if (type === 1) {
          expect(view.getUint32(next)).toBe(0x52474220)
          expect(view.getUint16(next + 16)).toBe(2)
          blocks.push([type, name, [4, 8, 12].map((position) => Math.round(255 * view.getFloat32(next + position)))])
        } else blocks.push([type, name])
      }
      offset = start + length
    }
    expect(offset).toBe(view.byteLength)
    expect(blocks).toEqual([[0xc001, palette.name], [1, 'Étain <mat>', [51, 102, 153]], [1, 'Blanc', [255, 255, 255]], [0xc002, 0]])
  })

  it('preserves channel values and names in GPL and creates valid unique CSS properties', () => {
    expect(paletteText(palette, 'GPL')).toBe('GIMP Palette\nName: Studio & field\nColumns: 0\n#\n51 102 153\tÉtain <mat>\n255 255 255\tBlanc\n')
    expect(paletteText(palette, 'CSS')).toBe(':root {\n  --studio-field-1-etain-mat: #336699;\n  --studio-field-2-blanc: #ffffff;\n}\n')
    expect(paletteText(palette, 'HEX')).toBe('#336699\n#ffffff\n')
    expect(paletteText(palette, 'RGB')).toContain('rgb(51, 102, 153)')
    expect(paletteText(palette, 'HSL')).toContain('hsl(210')
  })

  it('round trips files and refuses a library with even one invalid palette', () => {
    expect(readPaletteDocument(paletteDocument(palette))).toEqual({ kind: 'palette', palette })
    const backup = { palettes: [palette], working: 0 }
    expect(readPaletteDocument(backupDocument(backup))).toEqual({ kind: 'library', ...backup })
    expect(() => readPaletteDocument(backupDocument({ palettes: [palette, { ...palette, colors: [
      { name: 'Broken', hex: '#abcdef00' },
    ] }], working: 0 }))).toThrow(/six-digit HEX/)
    expect(() => readPaletteDocument(backupDocument({ ...backup, working: 1 }))).toThrow(/working palette/)
  })

  it('escapes editable labels and fits the requested raster edge in either layout', () => {
    const landscape = paletteSvg(palette, { vertical: false, labels: true }, 4096)
    const portrait = paletteSvg(palette, { vertical: true, labels: false, background: '#123456' }, 2048)
    expect(landscape.width).toBe(4096)
    expect(landscape.width).toBeGreaterThan(landscape.height)
    expect(landscape.markup).toContain('Étain &lt;mat&gt;')
    expect(landscape.markup).toContain('fill="#336699"')
    expect(portrait.height).toBe(2048)
    expect(portrait.height).toBeGreaterThan(portrait.width)
    expect(portrait.markup).not.toContain('<text ')
  })
})
