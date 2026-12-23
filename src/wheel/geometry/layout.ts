import type { Face } from '../../color/fixtures'
import { delta, rad } from '../../interaction/angles'
import {
  defaultHarmony,
  harmonyDiagrams,
  rearSwatches,
  type HarmonySettings,
} from '../../color/harmony'

export type Slot = { angle: number; inner: number; outer: number; half: number; row: number }
export function rearSlots(steps: number[]) {
  return steps.flatMap((step) =>
    [70, 58, 46, 34].map((inner, row) => ({
      angle: step * 30,
      inner,
      outer: inner + 10,
      half: 11,
      row,
    })),
  )
}
export function rearPlate(settings: HarmonySettings) {
  const diagrams = harmonyDiagrams(settings)
  const steps = [...new Set([0, ...diagrams.flatMap((diagram) => diagram.offsets)])]
  return {
    settings,
    diagrams,
    slots: rearSlots(steps),
    colors: rearSwatches(settings.model, settings.strength),
  }
}
export const defaultRear = rearPlate(defaultHarmony)
export type RearPlate = ReturnType<typeof rearPlate>
export const slots: Record<Face, Slot[]> = {
  front: [66, 56, 46, 36, 26].map((inner, row) => ({
    angle: (row - 2) * 30,
    inner,
    outer: inner + 8,
    half: 11,
    row,
  })),
  rear: defaultRear.slots,
}
export const gray = Array.from({ length: 10 }, (_, row) => ({
  angle: 247.5 - row * 15,
  inner: 59,
  outer: 75,
  half: 7.5,
  row,
}))
export const flags = slots.front.map(({ angle, row }) => ({
  angle,
  row,
  inner: 76,
  outer: 84,
  half: 14.9,
}))
export function contains(s: Slot, r: number, angle: number) {
  const d = delta(s.angle, angle)
  return r >= s.inner && r <= s.outer && d >= -s.half && d < s.half
}
export function point(r: number, angle: number): [number, number] {
  return [r * Math.sin(angle * rad), -r * Math.cos(angle * rad)]
}
// Same vertices for the SVG outlines and extruded openings, in print coordinates.
export function contour(s: Slot) {
  const count = Math.ceil(2 * s.half)
  const arc = (r: number) =>
    Array.from({ length: count + 1 }, (_, i) =>
      point(r, s.angle - s.half + (i * 2 * s.half) / count),
    )
  return [...arc(s.outer), ...arc(s.inner).reverse()]
}

export const frontCells = slots.front.flatMap((slot) =>
  Array.from({ length: 12 }, (_, index) => ({
    row: slot.row,
    index,
    angle: index * 30,
    half: 15,
    inner: slot.inner - 1.1,
    outer: slot.outer + 1.1,
  })),
)
