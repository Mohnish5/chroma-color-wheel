import { hex } from './color'
import { additives } from './mixing'
import { ryb } from './ryb'

export type { Face } from './ryb'
export { values } from './value'

export const names = ryb.map((family) => family.name)
export const hues = ryb.map((family) => family.hex)
export const additions = additives.map((color) => color.name)
export const inks = additives.map((color) => hex(color.color))
