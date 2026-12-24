import { useContext, useRef, useState, type RefObject } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, Lock, Trash2, Unlock, X } from 'lucide-react'
import { colorCode, type CopyFormat } from '../color/readouts'
import { CopyColor } from './CopyColor'
import { paletteColor, type SavedPalette, type usePaletteLibrary } from './savedPalettes'
import { LayoutPreferences } from './layout'

type Library = ReturnType<typeof usePaletteLibrary>

function PaletteEditor({ palette, library, format, close }: {
  palette: SavedPalette
  library: Library
  format: CopyFormat
  close: () => void
}) {
  const [error, setError] = useState('')
  const dragged = useRef<string | null>(null)
  const [remove, setRemove] = useState(false)
  const { colors, id } = palette
  const updateColors = (next: SavedPalette['colors']) => library.update(id, (entry) => ({ ...entry, colors: next }))
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || from === to || to >= colors.length) return
    const next = [...colors]
    next.splice(to, 0, next.splice(from, 1)[0]!)
    updateColors(next)
  }

  return (
    <section className="library-editor" aria-label="Edit saved palette">
      <form className="library-actions" key={palette.name} onSubmit={(event) => {
        event.preventDefault()
        const name = String(new FormData(event.currentTarget).get('name')).trim()
        if (name && name !== palette.name) library.update(id, (entry) => ({ ...entry, name }))
      }}>
        <label className="field">Palette name <input name="name" defaultValue={palette.name} maxLength={80} required /></label>
        <button>Rename</button>
      </form>
      <div className="library-actions">
        <button onClick={() => { library.setWorking(id); close() }}>Load into tray</button>
        {colors.length > 0 && <CopyColor label="Copy saved palette" text="Copy palette" value={colors.map((color) => colorCode(color.hex, format)).join('\n')} />}
        <details>
          <summary>Palette actions</summary>
          <div className="library-actions">
            <button onClick={() => library.create(palette.name.slice(0, 75) + ' copy', colors.map((color) => ({ ...color })))}>Duplicate</button>
            <button disabled={colors.every((color) => color.locked)} onClick={() => updateColors(colors.map((color) => {
              if (color.locked) return color
              const value = Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0')
              return { ...color, hex: paletteColor('#' + value)!.hex }
            }))}>Randomize unlocked</button>
            <button onClick={() => setRemove(true)}>Delete palette</button>
          </div>
        </details>
      </div>
      {remove && <div className="library-actions">
        <p>Delete {palette.name}?</p>
        <button onClick={() => library.remove(id)}>Confirm delete</button>
        <button onClick={() => setRemove(false)}>Cancel</button>
      </div>}
      <ol className="library-colors">
        {colors.map((color, index) => <li key={color.id}
          onDragOver={(event) => { if (dragged.current) event.preventDefault() }}
          onDrop={(event) => {
            event.preventDefault()
            move(colors.findIndex((item) => item.id === dragged.current), index)
            dragged.current = null
          }}>
          <span className="drag-grip" draggable title="Drag to reorder"
            onDragStart={(event) => { dragged.current = color.id; event.dataTransfer.setData('text/plain', color.hex) }}
            onDragEnd={() => { dragged.current = null }}><GripVertical /></span>
          <i style={{ backgroundColor: color.hex }} />
          <code>{color.hex}</code>
          <button className="icon-button" aria-label={'Lock ' + color.hex} aria-pressed={color.locked} data-tooltip={color.locked ? 'Unlock color' : 'Lock color'}
            onClick={() => updateColors(colors.map((item) => item.id === color.id ? { ...item, locked: !item.locked } : item))}>
            {color.locked ? <Lock /> : <Unlock />}
          </button>
          <button className="icon-button" data-tooltip="Move up" aria-label={'Move ' + color.hex + ' up'} disabled={!index} onClick={() => move(index, index - 1)}><ArrowUp /></button>
          <button className="icon-button" data-tooltip="Move down" aria-label={'Move ' + color.hex + ' down'} disabled={index === colors.length - 1} onClick={() => move(index, index + 1)}><ArrowDown /></button>
          <button className="icon-button" data-tooltip="Remove color" aria-label={'Remove ' + color.hex} onClick={() => updateColors(colors.filter((item) => item.id !== color.id))}><Trash2 /></button>
        </li>)}
      </ol>
      <form className="library-actions" onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const color = paletteColor(String(new FormData(form).get('color')))
        if (!color) {
          setError('Enter a HEX color such as #369 or #336699.')
          form.querySelector('input')?.focus()
          return
        }
        updateColors([...colors, color])
        setError('')
        form.reset()
      }}>
        <label className="field">New HEX color <input name="color" placeholder="#336699" required aria-invalid={!!error} aria-describedby={error ? 'palette-error' : undefined} onChange={() => setError('')} /></label>
        <button>Add color</button>
      </form>
      {error && <p id="palette-error" role="alert">{error}</p>}
    </section>
  )
}

export function PaletteLibrary({ dialog, library, format }: {
  dialog: RefObject<HTMLDialogElement | null>
  library: Library
  format: CopyFormat
}) {
  const [query, setQuery] = useState('')
  const results = library.palettes.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()))
  const close = () => dialog.current?.close()
  return (
    <dialog ref={dialog} className="library" aria-labelledby="library-title">
      <header>
        <h2 id="library-title">Saved palettes</h2>
        <button className="icon-button" data-tooltip="Close saved palettes" aria-label="Close saved palettes" onClick={close}><X /></button>
      </header>
      <div className="library-actions">
        <label className="field">Search saved palettes <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <button onClick={() => { setQuery(''); library.create('Untitled palette') }}>New palette</button>
        <button disabled={!library.canUndo} onClick={library.undo}>Undo</button>
        <button disabled={!library.canRedo} onClick={library.redo}>Redo</button>
      </div>
      <div className="library-body">
        <ul aria-label="Saved palette list">
          {results.map(({ id, name }) => <li key={id}>
            <button aria-pressed={library.selected?.id === id} onClick={() => library.setEditing(id)}>{name}</button>
          </li>)}
          {!results.length && <li className="note">{query ? 'No matching palettes.' : 'No saved palettes yet.'}</li>}
        </ul>
        {library.selected && <PaletteEditor key={library.selected.id} palette={library.selected} library={library} format={format} close={close} />}
      </div>
    </dialog>
  )
}

export function SavedPaletteTray({ palette, format, showLive, edit }: {
  palette: SavedPalette
  format: CopyFormat
  showLive: () => void
  edit: () => void
}) {
  const { layout, setOpen } = useContext(LayoutPreferences)
  return (
    <section className="palette saved-tray" data-open={layout.saved} aria-label="Working saved palette">
      <div className="palette-actions">
        <h2><button className="tray-toggle" aria-expanded={layout.saved} aria-controls="saved-tray-colors"
          aria-label={(layout.saved ? 'Collapse ' : 'Expand ') + 'saved palette tray'}
          onClick={() => setOpen('saved', !layout.saved)}><span className="edge-label"><ChevronDown />{palette.name}</span></button></h2>
        {layout.saved && <div><button onClick={showLive}>Show live</button><button onClick={edit}>Edit palette</button></div>}
      </div>
      <div className="saved-tray-colors" id="saved-tray-colors" hidden={!layout.saved}>
        {palette.colors.length > 0 && <CopyColor label="Copy working palette" text="Copy palette"
          value={palette.colors.map((color) => colorCode(color.hex, format)).join('\n')} />}
        <ul className="harmony-palette">
          {palette.colors.map((color) => <li key={color.id} className="saved-tray-color">
            <i style={{ backgroundColor: color.hex }} />
            <code>{color.hex}</code>
            <CopyColor label={'Copy saved ' + color.hex} value={colorCode(color.hex, format)} />
          </li>)}
          {!palette.colors.length && <li className="note">Add colors in the palette editor.</li>}
        </ul>
      </div>
    </section>
  )
}
