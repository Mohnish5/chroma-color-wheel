import { additions, bands, hues, inks, names, tracks, values, type Face } from '../color/fixtures'
import { contains, flags, gray, slots, type Slot } from '../wheel/geometry/layout'
import { baseAngle, delta, relative, sector, type Pose, type Layer } from './angles'

export type Sample = { id: string; name: string; hex: string }
type Polar = { r: number; angle: number }
type Hit = { layer: Layer; sample?: Sample }
function rim(face: Face, i: number): Sample {
  return { id: face + '-hue-' + i, name: names[i]!, hex: hues[i]! }
}
function patch(face: Face, slot: Slot, i: number): Sample {
  const kind = face === 'front' ? ' + ' + additions[slot.row] : ' · ' + bands[slot.row]
  return {
    id: [face, slot.angle, slot.row, i].join('/'),
    name: names[i] + kind + ' (sample)',
    hex: tracks[face][slot.row]![i]!,
  }
}
const neutral = (i: number) => ({ id: 'value-' + i, name: 'Value ' + (i + 1), hex: values[i]! })
const ink = (i: number) => ({ id: 'ink-' + i, name: 'Add ' + additions[i], hex: inks[i]! })

export function exposed(p: Pose): Sample[] {
  const list = names.map((_, i) => rim(p.face, i))
  for (const slot of slots[p.face]) {
    const center = relative(p) + slot.angle
    names.forEach((_, i) => {
      if (Math.abs(delta(center, i * 30)) < 15 + slot.half) list.push(patch(p.face, slot, i))
    })
  }
  if (p.face === 'front')
    list.push(...values.map((_, i) => neutral(i)), ...inks.map((_, i) => ink(i)))
  return list
}

export function pick(p: Pose, top: Polar, base: Polar, underside = top): Hit | undefined {
  if (top.r < 8) return
  const a = top.angle - p[p.face]
  const i = sector(base.angle - baseAngle(p))
  if (top.r > 84) {
    if (base.r > 100 || base.r < 84 || underside.r <= 84) return
    return { layer: 'rim', sample: rim(p.face, i) }
  }
  const window = slots[p.face].find((s) => contains(s, top.r, a))
  if (window && contains(window, underside.r, underside.angle - p[p.face])) {
    return { layer: 'rim', sample: patch(p.face, window, i) }
  }
  if (p.face === 'front') {
    const value = gray.find((s) => contains(s, top.r, a))
    if (value) return { layer: 'mask', sample: neutral(value.row) }
    const flag = flags.find((s) => contains(s, top.r, a))
    if (flag) return { layer: 'mask', sample: ink(flag.row) }
  }
  return { layer: 'mask' }
}
