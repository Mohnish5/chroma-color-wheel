import { expect, it } from 'vitest'
import { canonical, formats, fromHex, hex } from './color'
import {
  defaultHarmony,
  harmonyPalette,
  hueFamilies,
  rearKey,
  rearSwatches,
  relationshipOffsets,
  relationships,
} from './harmony'
import { shade, tint, tone } from './mixing'
import { rearPlate } from '../wheel/geometry/layout'
import { exposed, pick } from '../interaction/pick'

const colors = rearSwatches('ryb', 0.5)
const palette = (relationship: keyof typeof relationships, key: number) =>
  harmonyPalette({ ...defaultHarmony, relationship }, key, colors)

it('computes traditional complements and triads', () => {
  for (const [key, expected] of [
    [0, ['Yellow', 'Violet']],
    [8, ['Blue', 'Orange']],
    [4, ['Red', 'Green']],
  ] as const)
    expect(palette('complementary', key).map((color) => color.name)).toEqual(expected)
  expect(palette('triadic', 0).map((color) => color.name)).toEqual(['Yellow', 'Red', 'Blue'])
  expect(palette('triadic', 2).map((color) => color.name)).toEqual(['Orange', 'Violet', 'Green'])
})

it('produces ordered, distinct offsets for all relationships', () => {
  expect(relationshipOffsets('analogous')).toEqual([0, 1, 11])
  expect(
    relationshipOffsets('analogous', { ...defaultHarmony, analogousCount: 5, analogousWidth: 2 }),
  ).toEqual([0, 2, 4, 8, 10])
  expect(relationshipOffsets('split')).toEqual([0, 5, 7])
  expect(relationshipOffsets('square')).toEqual([0, 3, 6, 9])
  expect(relationshipOffsets('doubleSplit')).toEqual([1, 5, 7, 11])
  for (let spacing = 1; spacing <= 5; spacing++)
    expect(relationshipOffsets('tetradic', { ...defaultHarmony, spacing })).toEqual([
      0,
      spacing,
      6,
      spacing + 6,
    ])
  expect(
    relationshipOffsets('custom', { ...defaultHarmony, custom: [0, 4, 4, -1, 11, 12] }),
  ).toEqual([0, 4, 11])
  expect(
    Object.keys(relationships).map((kind) => palette(kind as keyof typeof relationships, 0).length),
  ).toEqual([2, 3, 3, 3, 4, 4, 4, 4, 3])
})

it('tracks the rear-view carrier sign, nearest stop, and full revolutions', () => {
  expect([-361, -30, -16, -15, -1, 0, 14, 15, 30, 390].map((angle) => rearKey(0, angle))).toEqual([
    0, 11, 11, 0, 0, 0, 0, 1, 1, 1,
  ])
  for (let key = 0; key < 12; key++) expect(rearKey(85, key * 30 - 85)).toBe(key)
})

it('separates digitally calibrated HSL hue angles from traditional anchors', () => {
  const digital = hueFamilies('rgb')
  expect(digital.map((family) => formats(family.color).hsl.h)).toEqual(
    digital.map((family) => family.angle),
  )
  const settings = {
    ...defaultHarmony,
    model: 'rgb' as const,
    relationship: 'complementary' as const,
  }
  expect(harmonyPalette(settings, 0, rearSwatches('rgb', 0.5)).map((color) => color.hex)).toEqual([
    '#ff0000',
    '#00ffff',
  ])
  expect(hex(canonical({ mode: 'hsl', h: 180, s: 1, l: 0.5 }))).toBe('#00ffff')
  expect(palette('complementary', 0).map((color) => color.hex)).toEqual(['#ffd329', '#753f9a'])
})

it('uses Phase 3 variation functions, and exposes four versions of the same hue', () => {
  const yellow = hueFamilies('ryb')[0]!.color
  const expected = [yellow, tint(yellow, 0.5), tone(yellow, 0.5), shade(yellow, 0.5)].map(hex)
  expect(palette('monochromatic', 0).map((color) => color.hex)).toEqual(expected)
  for (const value of expected) {
    const converted = formats(fromHex(value))
    expect(converted.hex).toBe(value)
    expect(converted.rgb.every((channel) => Number.isInteger(channel))).toBe(true)
    expect(converted.hsl.l).toBeGreaterThanOrEqual(0)
  }
})

it('shares the color and membership of each snapped window with the palette', () => {
  for (const model of ['ryb', 'rgb'] as const)
    for (const kind of Object.keys(relationships) as (keyof typeof relationships)[]) {
      const settings = { ...defaultHarmony, model, relationship: kind, variation: 2 as const }
      const plate = rearPlate(settings)
      for (let key = 0; key < 12; key++) {
        const pose = { face: 'rear' as const, base: 30, rear: key * 30 - 30, front: 0 }
        for (const swatch of harmonyPalette(settings, key, plate.colors)) {
          const [offset, row, index] = swatch.id.split('/').map(Number)
          const slot = plate.slots.find((slot) => slot.angle === offset! * 30 && slot.row === row)!
          const p = { angle: pose.rear + slot.angle, r: (slot.inner + slot.outer) / 2 }
          const sample = pick(pose, p, p, p, undefined, plate)?.sample
          expect(sample?.hex).toBe(swatch.hex)
          expect(sample?.harmony).toMatchObject({ model, index, variation: row, member: true })
          expect(exposed(pose, undefined, plate)).toContainEqual(sample)
        }
      }
    }
})

it('admits focused, reference, and straddling fragments through actual slots', () => {
  const settings = { ...defaultHarmony, relationship: 'complementary' as const }
  const focused = rearPlate(settings)
  const reference = rearPlate({ ...settings, diagram: 'reference' })
  const pose = { face: 'rear' as const, base: 0, rear: 15, front: 0 }
  const hidden = { angle: 135, r: 75 }
  expect(pick(pose, hidden, hidden, hidden, undefined, focused)?.sample).toBeUndefined()
  expect(pick(pose, hidden, hidden, hidden, undefined, reference)?.sample?.harmony?.member).toBe(
    false,
  )
  const left = { angle: 14, r: 75 },
    right = { angle: 16, r: 75 }
  expect(pick(pose, left, left, left, undefined, focused)?.sample?.harmony?.index).toBe(0)
  expect(pick(pose, right, right, right, undefined, focused)?.sample?.harmony?.index).toBe(1)
})
