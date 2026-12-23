import { baseAngle, correction, delta, rad, relative, turn, type Layer, type Pose } from './angles'
import { exposed, pick, type Sample } from './pick'
import type { Face } from '../color/fixtures'
import { rearKey, type HarmonySettings } from '../color/harmony'
import { defaultRear, rearPlate } from '../wheel/geometry/layout'
import { SECTOR_WIDTH } from '../color/ryb'
import { defaultTracks, frontTracks, referenceMix, type Mixing } from '../color/mixing'

const limit = (value: number, max = 35) => Math.min(max, Math.max(-max, value))
export const fit = 0.91
type Pointer = Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerId' | 'pointerType'>
const defaults = { pitch: 4, yaw: 0, zoom: 1 }
type View = typeof defaults

// Inverse orthographic projection through Rx(pitch) Ry(yaw) at each sheet depth.
// Once a flip ends both active faces have the same viewer-local frame.
export function project(e: Pointer, rect: DOMRect, view: View, flat: boolean) {
  const scale = (rect.width * fit) / 200
  const x = (e.clientX - rect.left - rect.width / 2) / scale
  const y = (rect.top + rect.height / 2 - e.clientY) / scale
  const a = flat ? 0 : view.pitch * rad,
    b = flat ? 0 : view.yaw * rad
  return (depth: number) => {
    const u = (x - Math.sin(b) * depth) / Math.cos(b)
    const v = (y - Math.sin(a) * (Math.sin(b) * u - Math.cos(b) * depth)) / Math.cos(a)
    return { r: Math.hypot(u, v), angle: Math.atan2(u, v) / rad }
  }
}

function target(e: Pointer, rect: DOMRect, tool: Instrument) {
  const at = project(e, rect, tool.view, tool.flat)
  return pick(tool.pose, at(0.72), at(0.36), at(0.42), tool.frontColors, tool.rearPlate)
}

function gesture(
  e: Pointer,
  rect: DOMRect,
  tool: Instrument,
  layer: Layer,
  interrupted?: () => void,
) {
  const pose = { ...tool.pose },
    view = { ...tool.view }
  const startX = e.clientX,
    startY = e.clientY
  const sample = target(e, rect, tool)?.sample
  const threshold = e.pointerType === 'touch' ? 8 : 5
  let dragging = false,
    previous: number | undefined
  return {
    id: e.pointerId,
    move(event: Pointer) {
      const dx = event.clientX - startX,
        dy = event.clientY - startY
      if (!dragging && Math.hypot(dx, dy) < threshold) return
      dragging = true
      if (tool.inspect) {
        tool.view.pitch = limit(view.pitch + (dy * 100) / rect.width)
        tool.view.yaw = limit(view.yaw + (dx * 100) / rect.width)
      } else {
        const pos = project(event, rect, view, tool.flat)(layer === 'rim' ? 0.36 : 0.72)
        if (pos.r < 8) {
          previous = undefined
          return
        }
        if (previous !== undefined) turn(tool.pose, layer, delta(previous, pos.angle))
        previous = pos.angle
      }
      tool.draw()
    },
    finish(event?: Pointer) {
      if (!event) {
        tool.pose = pose
        tool.view = view
      } else if (!tool.inspect) {
        if (dragging && tool.snap) return tool.align(layer, true)
        if (!dragging && sample && target(event, rect, tool)?.sample?.id === sample.id)
          tool.selected[pose.face] = sample
      }
      if (interrupted && (!event || !dragging)) return interrupted()
      tool.commit()
    },
  }
}

// One mutable pose per workspace. Subscribers redraw the scene on movement.
// React receives only committed changes.
export class Instrument {
  constructor() {
    const gl = document.createElement('canvas').getContext('webgl2')
    this.unavailable = this.flat = !gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  pose: Pose = { face: 'front', front: 0, rear: 0, base: 0 }
  view = { ...defaults }
  flipAngle = 0
  snap = true
  inspect = false
  flat = false
  unavailable = false
  selected: Partial<Record<Face, Sample>> = {}
  mixing = referenceMix
  frontColors = defaultTracks
  rearPlate = defaultRear
  setHarmony(settings: HarmonySettings) {
    this.change(
      () => {
        this.rearPlate = rearPlate(settings)
      },
      undefined,
      settings.diagram !== this.rearPlate.settings.diagram,
    )
  }
  setRearKey(index: number) {
    this.change(() => {
      this.pose.rear = index * SECTOR_WIDTH - this.pose.base
    })
  }
  rearKey = () => rearKey(this.pose.base, this.pose.rear)
  setMixing(settings: Mixing) {
    this.change(() => {
      this.mixing = settings
      this.frontColors = frontTracks(settings)
    })
  }
  private active?: ReturnType<typeof gesture>
  private frame = 0
  private animation?: Animation
  private finishSnap?: () => void
  private listeners = new Set<() => void>()
  changed = () => {}
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  draw() {
    this.listeners.forEach((fn) => fn())
  }
  commit(keepRearSelection = false) {
    for (const face of ['front', 'rear'] as const) {
      const selected = this.selected[face]
      if (selected) {
        const visible = exposed({ ...this.pose, face }, this.frontColors, this.rearPlate).find(
          (sample) => sample.id === selected.id,
        )
        if (visible || face === 'front' || (!keepRearSelection && this.pose.face === 'rear'))
          this.selected[face] = visible
      }
    }
    this.draw()
    this.changed()
  }
  get flipping() {
    return this.flipAngle !== (this.pose.face === 'front' ? 0 : 180)
  }
  stop() {
    cancelAnimationFrame(this.frame)
    this.animation?.cancel()
    this.animation = undefined
    this.finishSnap = undefined
  }
  private tween(animate: boolean, flip: boolean, duration: number, apply: (t: number) => void) {
    this.stop()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const finish = () => {
      this.stop()
      apply(1)
      this.commit(flip)
    }
    if (!animate || reduced.matches || (flip && this.flat)) return finish()
    // Use the browser timing function as the clock for the object transform.
    const effect = new KeyframeEffect(null, [], {
      duration,
      fill: 'both',
      easing: flip ? 'cubic-bezier(.77,0,.175,1)' : 'cubic-bezier(.2,0,0,1)',
    })
    this.animation = new Animation(effect, document.timeline)
    if (!flip) this.finishSnap = finish
    this.animation.play()
    const tick = () => {
      const t = effect.getComputedTiming().progress ?? 0
      if (t >= 1 || reduced.matches) return finish()
      apply(t)
      this.draw()
      this.frame = requestAnimationFrame(tick)
    }
    tick()
  }
  align(layer: Layer, animate: boolean) {
    const amount = correction(relative(this.pose)) * (layer === 'rim' ? -1 : 1)
    const initial = { ...this.pose }
    // Short corrections settle sooner while a half-step keeps the 150 ms budget.
    const duration = 150 * Math.max(0.5, Math.abs(amount) / 15)
    this.tween(animate && Math.abs(amount) > 0.01, false, duration, (t) => {
      Object.assign(this.pose, initial)
      turn(this.pose, layer, amount * t)
    })
  }
  flip(animate: boolean) {
    if (this.active) return
    this.finishSnap?.()
    const start = this.flipAngle
    this.pose.face = this.pose.face === 'front' ? 'rear' : 'front'
    const end = this.pose.face === 'front' ? 0 : 180
    this.changed()
    const distance = Math.abs(end - start)
    const duration = 250 * Math.max(0.5, distance / 180)
    this.tween(animate && distance > 0.01, true, duration, (t) => {
      this.flipAngle = t === 1 ? end : start + (end - start) * t
    })
  }
  change(fn: () => void, alignLayer?: Layer, keepRearSelection = false) {
    if (this.active || this.flipping) return
    this.finishSnap?.()
    this.stop()
    fn()
    if (this.snap && alignLayer) return this.align(alignLayer, false)
    this.commit(keepRearSelection)
  }
  step(layer: Layer, by: number) {
    this.change(() => turn(this.pose, layer, by), layer)
  }
  reset() {
    this.view = { ...defaults }
    this.inspect = false
  }
  setFlat(flat: boolean, failed = false) {
    this.cancel()
    this.finishSnap?.()
    this.stop()
    this.flat = flat
    this.unavailable = failed
    this.inspect = false
    this.flipAngle = this.pose.face === 'front' ? 0 : 180
    this.commit(true)
  }
  down(e: Pointer, rect: DOMRect) {
    if (this.active || this.flipping) return false
    const hit = target(e, rect, this)
    if (!hit && !this.inspect) return false
    const interrupted = this.finishSnap
    this.stop()
    this.active = gesture(e, rect, this, hit?.layer ?? 'mask', interrupted)
    return true
  }
  move(e: Pointer) {
    if (this.active?.id === e.pointerId) this.active.move(e)
  }
  up(e: Pointer) {
    if (this.active?.id !== e.pointerId) return
    const active = this.active
    this.active = undefined
    active.move(e)
    active.finish(e)
  }
  cancel(id?: number) {
    if (id !== undefined && id !== this.active?.id) return
    const active = this.active
    this.active = undefined
    active?.finish()
  }
  get angles() {
    return { rim: baseAngle(this.pose), mask: this.pose[this.pose.face] }
  }
}
