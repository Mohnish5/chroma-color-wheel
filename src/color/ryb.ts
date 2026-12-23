import { fromHex } from './color'

export const SECTOR_WIDTH = 30
export const ryb = (
  [
    ['yellow', 'Yellow', 'FFD329', 'primary', 'warm'],
    ['yellow-orange', 'Yellow-orange', 'FFA126', 'tertiary', 'warm'],
    ['orange', 'Orange', 'F77820', 'secondary', 'warm'],
    ['red-orange', 'Red-orange', 'EF4927', 'tertiary', 'warm'],
    ['red', 'Red', 'D82E3D', 'primary', 'warm'],
    ['red-violet', 'Red-violet', 'AF396F', 'tertiary', 'warm'],
    ['violet', 'Violet', '753F9A', 'secondary', 'cool'],
    ['blue-violet', 'Blue-violet', '514DA9', 'tertiary', 'cool'],
    ['blue', 'Blue', '2867B5', 'primary', 'cool'],
    ['blue-green', 'Blue-green', '138D98', 'tertiary', 'cool'],
    ['green', 'Green', '399454', 'secondary', 'cool'],
    ['yellow-green', 'Yellow-green', '95BC38', 'tertiary', 'cool'],
  ] as const
).map(([id, name, code, family, temperature], index) => ({
  id,
  name,
  hex: '#' + code,
  color: fromHex('#' + code),
  index,
  angle: index * SECTOR_WIDTH,
  family,
  temperature,
}))

export type Face = 'front' | 'rear'
