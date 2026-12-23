import { additions, hues, inks, names, values, type Face } from '../color/fixtures'
import {
  hueFamilies,
  rearKey,
  relationshipOffsets,
  variations,
  wrapSector,
  type HueModel,
  type Variation,
} from '../color/harmony'
import {
  contains,
  defaultRear,
  flags,
  gray,
  slots,
  type RearPlate,
  type Slot,
} from '../wheel/geometry/layout'
import { alignedSector, baseAngle, delta, relative, type Pose, type Layer } from './angles'
import { defaultTracks } from '../color/mixing'

export type Sample = {
  id: string
  name: string
  hex: string
  mixing?: { row: number; base: number }
  harmony?: {
    model: HueModel
    hue: string
    index: number
    angle: number
    variation: Variation
    strength: number
    member: boolean
  }
}
type Polar = { r: number; angle: number }
type Hit = { layer: Layer; sample?: Sample }
function rearSample(rear: RearPlate, key: number, row: number, i: number) {
  const { model, strength, relationship } = rear.settings
  const family = hueFamilies(model)[i]!
  return {
    name: family.name + ' · ' + variations[row],
    hex: rear.colors[row]![i]!,
    harmony: {
      model,
      hue: family.id,
      index: i,
      angle: family.angle,
      variation: row as Variation,
      strength: row ? strength : 0,
      member: relationshipOffsets(relationship, rear.settings).some(
        (offset) => wrapSector(key + offset) === i,
      ),
    },
  }
}
function rim(face: Face, i: number, rear: RearPlate, key: number): Sample {
  const id = (face === 'rear' && rear.settings.model === 'rgb' ? 'rear-rgb' : face) + '-hue-' + i
  return face === 'rear'
    ? { id, ...rearSample(rear, key, 0, i) }
    : { id, name: names[i]!, hex: hues[i]! }
}
function patch(
  face: Face,
  slot: Slot,
  i: number,
  front: string[][],
  rear: RearPlate,
  key: number,
): Sample {
  const id = [
    face === 'rear' && rear.settings.model === 'rgb' ? 'rear-rgb' : face,
    slot.angle,
    slot.row,
    i,
  ].join('/')
  if (face === 'rear') return { id, ...rearSample(rear, key, slot.row, i) }
  return {
    id,
    name: names[i] + ' + ' + additions[slot.row],
    hex: front[slot.row]![i]!,
    mixing: { row: slot.row, base: i },
  }
}
const neutral = (i: number) => ({ id: 'value-' + i, name: 'Value ' + (i + 1), hex: values[i]! })
const ink = (i: number) => ({ id: 'ink-' + i, name: 'Add ' + additions[i], hex: inks[i]! })

export function exposed(p: Pose, front = defaultTracks, rear = defaultRear): Sample[] {
  const key = rearKey(p.base, p.rear)
  const list = names.map((_, i) => rim(p.face, i, rear, key))
  for (const slot of p.face === 'rear' ? rear.slots : slots.front) {
    const center = relative(p) + slot.angle
    names.forEach((_, i) => {
      if (Math.abs(delta(center, i * 30)) < 15 + slot.half)
        list.push(patch(p.face, slot, i, front, rear, key))
    })
  }
  if (p.face === 'front')
    list.push(...values.map((_, i) => neutral(i)), ...inks.map((_, i) => ink(i)))
  return list
}

export function pick(
  p: Pose,
  top: Polar,
  base: Polar,
  underside = top,
  front = defaultTracks,
  rear = defaultRear,
): Hit | undefined {
  if (top.r < 8) return
  const a = top.angle - p[p.face]
  const i = alignedSector(baseAngle(p), 0, base.angle)
  const key = rearKey(p.base, p.rear)
  if (top.r > 84) {
    if (base.r > 100 || base.r < 84 || underside.r <= 84) return
    return { layer: 'rim', sample: rim(p.face, i, rear, key) }
  }
  const window = (p.face === 'rear' ? rear.slots : slots.front).find((s) => contains(s, top.r, a))
  if (window && contains(window, underside.r, underside.angle - p[p.face])) {
    return { layer: 'rim', sample: patch(p.face, window, i, front, rear, key) }
  }
  if (p.face === 'front') {
    const value = gray.find((s) => contains(s, top.r, a))
    if (value) return { layer: 'mask', sample: neutral(value.row) }
    const flag = flags.find((s) => contains(s, top.r, a))
    if (flag) return { layer: 'mask', sample: ink(flag.row) }
  }
  return { layer: 'mask' }
}
