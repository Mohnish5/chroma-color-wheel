import { additions, hues, inks, names, tracks, values, type Face } from '../../color/fixtures'
import { contour, flags, gray, overlays, point, slots, type Slot } from '../geometry/layout'

const paper = '#f7f5ef'
const black = '#21211f'
const each = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
const group = (a: number, content: string) => `<g transform="rotate(${a})">${content}</g>`
const label = (y: number, text: string, size = 3.6, weight = 600, fill = black, spacing = 0) =>
  `<text y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" letter-spacing="${spacing}">${text}</text>`
const path = (d: string, stroke = '#77756f', width = 0.23, dash = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash || 'none'}"/>`
const outline = (s: Slot) =>
  'M' +
  contour(s)
    .map(([x, y]) => x.toFixed(3) + ',' + y.toFixed(3))
    .join('L') +
  'Z'
const block = (s: Slot, color: string) => `<path d="${outline(s)}" fill="${color}"/>`
const ring = (r: number, color = '#aaa89f', width = 0.24) =>
  `<circle r="${r}" stroke="${color}" fill="none" stroke-width="${width}"/>`

function carrier(face: Face) {
  return (
    each(12, (i) => {
      const color = [0, 1, 2, 11].includes(i) ? black : '#fff'
      const wedge = { angle: 0, inner: 82, outer: 101, half: 15.05, row: 0 }
      const bottom = i > 3 && i < 9
      return group(
        i * 30,
        block(wedge, hues[i]!) +
          slots[face]
            .filter((s) => face === 'front' || s.angle === 0)
            .map((s) =>
              block(
                { ...wedge, inner: s.inner - 1.1, outer: s.outer + 1.1 },
                tracks[face][s.row]![i]!,
              ),
            )
            .join('') +
          group(-15, path('M0 -84V-100', '#242422', 0.22)) +
          group(
            bottom ? 180 : 0,
            label((bottom ? 93 : -93) + 1.3, names[i]!.toUpperCase(), 3.85, 700, color, 0.08),
          ) +
          each(15, (j) =>
            group(
              -14 + j * 2,
              path('M0 -85v-' + (j === 7 ? 2.6 : j % 5 === 2 ? 1.65 : 0.9), color, 0.24),
            ),
          ),
      )
    }) +
    each(6, (i) => ring(84 + i * 0.22, '#191815', 0.14 - i * 0.02)) +
    ring(99.7, '#282820', 0.22)
  )
}

function mixing() {
  return (
    flags
      .map(
        (s) =>
          block(s, inks[s.row]!) +
          group(
            s.angle,
            label(
              -78.7,
              'ADD ' + additions[s.row]!.toUpperCase(),
              3.55,
              700,
              [1, 3].includes(s.row) ? black : '#fff',
              0.14,
            ) +
              path('M0 -76V-' + (slots.front[s.row]!.outer + 1.2), black, 0.36) +
              `<path transform="translate(0 -${slots.front[s.row]!.outer + 1})" d="M0 0L-1 -1.5H1Z"/>`,
          ),
      )
      .join('') +
    each(6, (i) => group(-75 + 30 * i, path('M0 -84V-9', '#888780', 0.27))) +
    ring(8.8) +
    ring(6.5) +
    label(24, 'Chroma', 10.2, 700, black, -0.52) +
    label(31, 'COLOR MIXING', 3.15, 600, black, 0.8) +
    path('M-12 38H12') +
    label(51, 'VALUE SCALE', 3.35, 600, black, 0.48) +
    gray
      .map(
        (s) =>
          block(s, values[s.row]!) + group(s.angle - 180, label(80.2, String(s.row + 1), 3.7, 600)),
      )
      .join('') +
    path(outline({ ...gray[0]!, angle: 180, half: 75 }), black, 0.28) +
    each(16, (i) => group(105 + i * 10, path('M0 -56v-' + (i % 3 === 0 ? 2 : 1)))) +
    group(-90, label(-68, 'BLACK', 3.2, 600, black, 0.35)) +
    group(90, label(-68, 'WHITE', 3.2, 600, black, 0.35))
  )
}

function harmony() {
  const diagrams = Object.values(overlays)
    .map((steps, i) => {
      const points = steps.map((step) => point(30, step * 30).join(','))
      return path(
        'M' + points.join('L') + 'Z',
        i === 1 ? black : '#615f57',
        i === 1 ? 0.82 : 0.38,
        ['', '', '1 1', '3 1', '.4 .8'][i],
      )
    })
    .join('')
  return (
    ring(31) +
    ring(6.5) +
    diagrams +
    each(12, (i) => group(i * 30, '<circle cy="-30" r=".94"/>' + path('M0 -31v-2'))) +
    '<path d="M0 -83.8L-2 -80.5H2Z"/>' +
    group(
      -30,
      label(-70, 'KEY', 4, 700, black, 0.5) + path('M5 -71H15l-2 -1.5M15 -71l-2 1.5', black, 0.45),
    ) +
    group(
      30,
      ['PURE', 'TINT', 'TONE', 'SHADE'].map((t, i) => label(-74 + i * 12, t, 3.55)).join(''),
    ) +
    group(-30, label(-48, 'RYB', 4.2, 700, black, 0.5)) +
    group(-30, label(-42, '12', 3.4)) +
    group(
      -60,
      label(-61, 'HARMONY', 3.7, 700, black, 0.24) + path('M-10 -58H10') + label(-53, 'TRIAD', 3.2),
    ) +
    group(-30, path('M-7 -53H7')) +
    each(12, (i) => group(i * 30 + 15, path('M0 -34V-82', '#afada5', 0.2)))
  )
}

function mask(face: Face) {
  const holes = slots[face].map(outline).join('')
  return (
    `<path fill="${paper}" fill-rule="evenodd" d="M-84 0a84 84 0 1 0 168 0a84 84 0 1 0 -168 0${holes}"/>` +
    (face === 'front' ? mixing() : harmony()) +
    path(holes, '#403e36', 0.5) +
    ring(83.8, black, 0.35)
  )
}

// Both the flat renderer and 3D color maps use the same print plates.
export function plate(face: Face, layer: 'base' | 'mask') {
  const size = matchMedia('(pointer:coarse)').matches ? 1536 : 2048
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"
    viewBox="-100 -100 200 200" text-anchor="middle" font-family="Arial, sans-serif" fill="${black}">
    ${layer === 'base' ? carrier(face) : mask(face)}</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
