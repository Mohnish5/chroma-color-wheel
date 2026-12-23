import type { Face } from '../color/fixtures'
import { SECTOR_WIDTH } from '../color/ryb'

export const rad = Math.PI / 180
export const wrap = (angle: number) => ((angle % 360) + 360) % 360
export const delta = (from: number, to: number) => wrap(to - from + 180) - 180
export const sector = (angle: number) => Math.floor(wrap(angle + SECTOR_WIDTH / 2) / SECTOR_WIDTH)
export const alignedSector = (base: number, mask: number, offset: number) =>
  sector(mask + offset - base)
export const correction = (relative: number) => 15 - wrapStep(relative + 15)
function wrapStep(value: number) {
  return ((value % 30) + 30) % 30
}

export type Pose = { face: Face; front: number; rear: number; base: number }
export const sign = (face: Face) => (face === 'front' ? 1 : -1)
export const baseAngle = (p: Pose) => p.base * sign(p.face)
export const relative = (p: Pose) => p[p.face] - baseAngle(p)
export type Layer = 'mask' | 'rim'
export function turn(p: Pose, layer: Layer, degrees: number) {
  if (layer === 'rim') p.base += degrees * sign(p.face)
  else p[p.face] += degrees
}
