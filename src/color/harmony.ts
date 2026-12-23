import { canonical, hex, type Color } from './color'
import { shade, tint, tone } from './mixing'
import { ryb, SECTOR_WIDTH } from './ryb'

export const relationships = {
  complementary: ['Complementary', 'Two hues opposite each other.'],
  split: ['Split complementary', 'The key and the two neighbors of its complement.'],
  analogous: ['Analogous', 'Neighboring hues on either side of the key.'],
  triadic: ['Triadic', 'Three hues evenly spaced around the wheel.'],
  tetradic: ['Tetradic', 'Two complementary pairs with adjustable spacing.'],
  square: ['Square', 'Four hues at right angles around the wheel.'],
  monochromatic: ['Monochromatic', 'Four variations of the key hue.'],
  doubleSplit: [
    'Double split complementary',
    'Two neighbors of the key and two neighbors of its complement.',
  ],
  custom: ['Custom', 'Place your own points relative to the key.'],
} as const

export type Relationship = keyof typeof relationships
export type HueModel = 'ryb' | 'rgb'
export const variations = ['Pure', 'Tint', 'Tone', 'Shade'] as const
export type Variation = 0 | 1 | 2 | 3
export type HarmonySettings = {
  model: HueModel
  relationship: Relationship
  diagram: 'focused' | 'reference'
  variation: Variation
  strength: number
  analogousCount: 3 | 4 | 5
  analogousWidth: 1 | 2
  spacing: number
  custom: number[]
}
export const defaultHarmony: HarmonySettings = {
  model: 'ryb',
  relationship: 'triadic',
  diagram: 'focused',
  variation: 0,
  strength: 0.5,
  analogousCount: 3,
  analogousWidth: 1,
  spacing: 2,
  custom: [4, 8],
}
export const wrapSector = (index: number) => ((index % 12) + 12) % 12
const rgbNames = [
  'Red',
  'Orange',
  'Yellow',
  'Chartreuse',
  'Green',
  'Spring green',
  'Cyan',
  'Azure',
  'Blue',
  'Violet',
  'Magenta',
  'Rose',
]
const digital = rgbNames.map((name, index) => ({
  id: 'rgb-' + index,
  name,
  index,
  angle: SECTOR_WIDTH * index,
  color: canonical({ mode: 'hsl', h: SECTOR_WIDTH * index, s: 1, l: 0.5 }),
}))
export const hueFamilies = (model: HueModel) => (model === 'ryb' ? ryb : digital)

export function relationshipOffsets(kind: Relationship, settings = defaultHarmony): number[] {
  const step = settings.analogousWidth
  switch (kind) {
    case 'complementary':
      return [0, 6]
    case 'split':
      return [0, 5, 7]
    case 'analogous':
      return [
        0,
        step,
        ...(settings.analogousCount >= 4 ? [2 * step] : []),
        ...(settings.analogousCount === 5 ? [-2 * step] : []),
        -step,
      ].map(wrapSector)
    case 'triadic':
      return [0, 4, 8]
    case 'tetradic':
      return [0, settings.spacing, 6, 6 + settings.spacing]
    case 'square':
      return [0, 3, 6, 9]
    case 'monochromatic':
      return [0]
    case 'doubleSplit':
      return [1, 5, 7, 11]
    case 'custom':
      return [...new Set([0, ...settings.custom.map(wrapSector)])]
  }
}

// Clockwise from twelve as viewed from the rear. The bonded carrier is reversed.
export function rearKey(base: number, mask: number) {
  return wrapSector(Math.floor((mask + base + SECTOR_WIDTH / 2) / SECTOR_WIDTH))
}

export function variationColor(base: Color, variation: Variation, strength: number) {
  return [null, tint, tone, shade][variation]?.(base, strength) ?? base
}

export function rearSwatches(model: HueModel, strength: number) {
  return variations.map((_, row) =>
    hueFamilies(model).map((family) =>
      hex(variationColor(family.color, row as Variation, strength)),
    ),
  )
}

export type RearSwatches = ReturnType<typeof rearSwatches>

export function harmonyPalette(settings: HarmonySettings, key: number, colors: RearSwatches) {
  const offsets = relationshipOffsets(settings.relationship, settings)
  const families = hueFamilies(settings.model)
  const rows = settings.relationship === 'monochromatic' ? [0, 1, 2, 3] : [settings.variation]
  return offsets.flatMap((offset) =>
    rows.map((row) => {
      const index = wrapSector(key + offset)
      const family = families[index]!
      return {
        id: [offset, row, index].join('/'),
        name: family.name + (row ? ' · ' + variations[row] : ''),
        hex: colors[row]![index]!,
      }
    }),
  )
}

export function harmonyDiagrams(settings: HarmonySettings) {
  const selected = settings.relationship
  const kinds =
    settings.diagram === 'focused'
      ? [selected]
      : [
          ...(Object.keys(relationships) as Relationship[]).filter(
            (kind) => kind !== selected && kind !== 'custom',
          ),
          selected,
        ]
  return kinds.map((kind) => ({
    kind,
    active: kind === selected,
    offsets: relationshipOffsets(kind, settings),
  }))
}
