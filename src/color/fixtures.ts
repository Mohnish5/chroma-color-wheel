// Registration prints only. Phase 3 and 4 can supply calculated rows in this order.
export const names = [
  'Yellow',
  'Yellow-orange',
  'Orange',
  'Red-orange',
  'Red',
  'Red-violet',
  'Violet',
  'Blue-violet',
  'Blue',
  'Blue-green',
  'Green',
  'Yellow-green',
]

function row(values: string) {
  const colors = values.split(' ').map((hex) => '#' + hex)
  if (colors.length !== 12) throw Error('Incomplete print track')
  return colors
}

export const hues = row(
  'FFD329 FFA126 F77820 EF4927 D82E3D AF396F 753F9A 514DA9 2867B5 138D98 399454 95BC38',
)
export const additions = ['Red', 'Yellow', 'Blue', 'White', 'Black']
export const inks = ['#d82e3d', '#ffd329', '#2867b5', '#ffffff', '#181818']
export const values = [
  '#000000',
  '#1c1c1c',
  '#393939',
  '#555555',
  '#717171',
  '#8e8e8e',
  '#aaaaaa',
  '#c6c6c6',
  '#e3e3e3',
  '#ffffff',
]
export const bands = ['Pure', 'Tint', 'Tone', 'Shade']
const tint = row(
  'FFED98 FFD595 FFB47D FFA08B F78F97 E8A4C4 C9A0DE ABA9E1 8DB9E6 87D4D4 9AD8AA CEE38D',
)
const shade = row(
  '977220 955319 8D3F17 7D2118 771B24 601838 431658 282558 143965 0E484D 1C5129 516723',
)
export const tracks = {
  front: [
    row('F77820 F75A23 F34521 EA3929 D82E3D C13254 B43170 953E83 753F9A 804353 82412E AC5E27'),
    row('FFD329 FFB920 FFA126 FB9024 F77820 CD7034 927244 668048 399454 66AA44 95BC38 C6C838'),
    row('399454 657242 745B48 734154 753F9A 6247A4 514DA9 3955AF 2867B5 147BA7 138D98 2E955F'),
    tint,
    shade,
  ],
  rear: [
    hues,
    tint,
    row('BCA652 BF9056 BB794F B96254 A85660 975973 785D90 686495 526F99 4A858A 5E8967 899C5A'),
    shade,
  ],
}
export type Face = keyof typeof tracks
