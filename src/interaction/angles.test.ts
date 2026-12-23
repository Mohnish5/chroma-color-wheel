import { describe, expect, it } from 'vitest'
import { correction, delta, relative, sector, turn, wrap, type Pose } from './angles'
import { exposed, pick } from './pick'
import { project } from './instrument'
import { slots } from '../wheel/geometry/layout'

const initial: Pose = { face: 'front', front: 0, base: 0, rear: 0 }
describe('disc alignment', () => {
  it('normalizes any number of turns', () => {
    expect(wrap(-721)).toBe(359)
    expect(wrap(1080)).toBe(0)
    expect(wrap(360.25)).toBe(0.25)
  })
  it('takes the short path over north in both directions', () => {
    expect(delta(359, 1)).toBe(2)
    expect(delta(1, 359)).toBe(-2)
    expect(delta(-719, 719)).toBe(-2)
  })
  it('assigns the clockwise sector at half steps', () => {
    expect([344.99, 345, 14.99, 15].map(sector)).toEqual([11, 0, 0, 1])
  })
  it('snaps relative angles, including ties', () => {
    expect([15, 16, -15, -16, 359, 360, 361].map(correction)).toEqual([15, 14, 15, -14, 1, 0, -1])
  })
  it('couples the base prints and preserves independent mask angles', () => {
    const p = { ...initial, front: 14, rear: 87, base: 6 }
    turn(p, 'mask', correction(relative(p)))
    expect(p.front).toBe(6)
    p.face = 'rear'
    expect(relative(p)).toBe(93)
    turn(p, 'rim', -correction(relative(p)))
    expect(p).toEqual({ face: 'rear', front: 6, rear: 87, base: 3 })
    expect(relative(p)).toBe(90)
  })
})
describe('print visibility', () => {
  const hit = (r: number, angle: number, p = initial) => pick(p, { r, angle }, { r, angle })
  it('exposes five independent cells and never samples through paper', () => {
    expect(slots.front.map((s) => hit(s.inner + 4, s.angle)?.sample?.name.split(' + ')[0])).toEqual(
      ['Green', 'Yellow-green', 'Yellow', 'Yellow-orange', 'Orange'],
    )
    expect(hit(60, 0)).toEqual({ layer: 'mask' })
    expect(hit(4, 0)).toBeUndefined()
    expect(hit(101, 0)).toBeUndefined()
    expect(exposed(initial)).toHaveLength(12 + 5 + 5 + 10)
  })
  it('distinguishes both fragments of a straddled aperture', () => {
    const p = { ...initial, front: 15 }
    expect(hit(50, 14, p)?.sample?.hex).toBe('#399454')
    expect(hit(50, 16, p)?.sample?.mixing).toEqual({ row: 2, base: 1 })
    expect(exposed(p)).toHaveLength(37)
  })
  it('matches all hit identities and plate rows across stops on both faces', () => {
    for (const face of ['front', 'rear'] as const)
      for (let i = 0; i < 12; i++) {
        const p = { ...initial, face, base: 30 * i }
        const visible = exposed(p)
        for (const s of slots[face]) {
          const h = hit(s.inner + 4, s.angle, p)
          expect(h?.layer).toBe('rim')
          expect(visible).toContainEqual(h?.sample)
          expect(h?.sample?.hex).toMatch(/^#[0-9a-f]{6}$/i)
        }
      }
  })
  it('inverts orthographic tilt at the sheet plane', () => {
    const a = 0.5,
      b = -0.4,
      z = 0.72,
      x = 50,
      y = 50
    const u = x * Math.cos(b) + z * Math.sin(b)
    const v = y * Math.cos(a) + Math.sin(a) * (Math.sin(b) * x - Math.cos(b) * z)
    const pos = project(
      { clientX: 100 + u * 0.91, clientY: 100 - v * 0.91, pointerId: 1, pointerType: 'mouse' },
      { left: 0, top: 0, width: 200, height: 200 } as DOMRect,
      { pitch: (a * 180) / Math.PI, yaw: (b * 180) / Math.PI, zoom: 1 },
      false,
    )(z)
    expect(pos.angle).toBeCloseTo(45)
    expect(pos.r).toBeCloseTo(Math.sqrt(5000))
  })
})
