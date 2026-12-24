import { useEffect, useState } from 'react'
import { editColor } from '../color/readouts'
import { readLocal, writeLocal } from './layout'
import type { FilePalette, LibraryBackup } from '../color/paletteFiles'

export type PaletteColor = { id: string; hex: string; locked: boolean; name?: string }
export type SavedPalette = { id: string; name: string; colors: PaletteColor[] }
const key = 'chroma-palettes-v1'
const id = () => crypto.getRandomValues(new Uint32Array(4)).join('-')

export function paletteColor(value: string): PaletteColor | undefined {
  const result = editColor(value.trim(), 'HEX')
  if ('hex' in result) return { id: id(), hex: result.hex, locked: false }
}

function load(): SavedPalette[] {
  const stored = readLocal(key)
  if (!Array.isArray(stored)) return []
  const ids = new Set<string>()
  return stored.flatMap((entry) => {
    if (!entry || typeof entry.id !== 'string' || ids.has(entry.id) ||
        typeof entry.name !== 'string' || !entry.name.trim() || !Array.isArray(entry.colors)) return []
    ids.add(entry.id)
    const colors: PaletteColor[] = []
    for (const item of entry.colors) {
      if (!item || typeof item.hex !== 'string') continue
      const parsed = paletteColor(item.hex)
      if (parsed) colors.push({ ...parsed, locked: item.locked === true,
        ...(typeof item.name === 'string' && item.name.trim() ? { name: item.name.trim().slice(0, 256) } : {}) })
    }
    return [{ id: entry.id, name: entry.name.trim().slice(0, 256), colors }]
  })
}

type History = { past: SavedPalette[][]; present: SavedPalette[]; future: SavedPalette[][] }

export function paletteForFile(palette: SavedPalette): FilePalette {
  return { name: palette.name, colors: palette.colors.map(({ name, hex, locked }, index) =>
    ({ name: name ?? 'Color ' + (index + 1), hex, locked })) }
}

function fromFile(palette: FilePalette): SavedPalette {
  return { id: id(), name: palette.name, colors: palette.colors.map(({ name, hex, locked }) =>
    ({ id: id(), name, hex, locked: locked === true })) }
}

export function usePaletteLibrary() {
  const [history, setHistory] = useState<History>(() => ({ past: [], present: load(), future: [] }))
  const [editing, setEditing] = useState<string>()
  const [working, setWorking] = useState(() => {
    const stored = readLocal('chroma-working-palette')
    return typeof stored === 'string' ? stored : undefined
  })
  useEffect(() => writeLocal(key, history.present), [history.present])
  useEffect(() => writeLocal('chroma-working-palette', working ?? null), [working])

  function commit(update: (palettes: SavedPalette[]) => SavedPalette[]) {
    setHistory(({ past, present }) => ({ past: [...past.slice(-49), present], present: update(present), future: [] }))
  }

  function create(name: string, colors: PaletteColor[] = []) {
    const palette = { id: id(), name: name.slice(0, 80), colors }
    commit((palettes) => [...palettes, palette])
    setEditing(palette.id)
  }

  function update(id: string, change: (palette: SavedPalette) => SavedPalette) {
    commit((palettes) => palettes.map((palette) => palette.id === id ? change(palette) : palette))
  }

  function undo() {
    setHistory(({ past, present, future }) => past.length
      ? { past: past.slice(0, -1), present: past.at(-1)!, future: [present, ...future] }
      : { past, present, future })
  }

  function redo() {
    setHistory(({ past, present, future }) => future.length
      ? { past: [...past, present], present: future[0]!, future: future.slice(1) }
      : { past, present, future })
  }

  return {
    palettes: history.present,
    selected: history.present.find((palette) => palette.id === editing),
    working: history.present.find((palette) => palette.id === working),
    setWorking, setEditing, create, update, undo, redo,
    canUndo: history.past.length > 0, canRedo: history.future.length > 0,
    importPalette: (file: FilePalette) => {
      const palette = fromFile(file)
      commit((palettes) => [...palettes, palette])
      setEditing(palette.id)
    },
    restoreLibrary: ({ palettes, working }: LibraryBackup) => {
      const restored = palettes.map(fromFile)
      commit(() => restored)
      setWorking(working === null ? undefined : restored[working]?.id)
      setEditing(undefined)
    },
    remove: (id: string) => commit((palettes) => palettes.filter((palette) => palette.id !== id)),
  }
}
