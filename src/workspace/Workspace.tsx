import { lazy, Suspense, useEffect, useEffectEvent, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { ChevronDown, Download, LayoutTemplate, LibraryBig, Maximize, Minimize, Minus, Moon, Orbit, Plus, RotateCcw, RotateCw, Sun, X } from 'lucide-react'
import { wrap, type Layer } from '../interaction/angles'
import { Instrument } from '../interaction/instrument'
import { exposed, type Sample } from '../interaction/pick'
import { Viewport, type WheelCapture } from '../wheel/render/Viewport'
import { MixingControls } from './MixingInspector'
import { HarmonyControls } from './HarmonyInspector'
import { ColorInspector } from './ColorInspector'
import { copyFormats, type CopyFormat } from '../color/readouts'
import { CopyColor } from './CopyColor'
import { Tooltips } from './Tooltips'
import { Palette, paletteEntries } from './Palette'
import { Disclosure, LayoutPreferences, useLayoutPreferences } from './layout'
import { paletteColor, usePaletteLibrary } from './savedPalettes'
import { PaletteLibrary, SavedPaletteTray } from './PaletteLibrary'
import { fromHex } from '../color/color'
import { hueFamilies, relationships } from '../color/harmony'
import { models } from '../color/mixing'
import { nearestColor } from '../color/toolColors'
import { currentToolsRoute, navigate, subscribeRoute } from './tools/routes'
import { ToolLink } from './tools/ToolLink'

const ColorTools = lazy(() => import('./tools/ColorTools'))
const ExportPanel = lazy(() => import('./exports/ExportPanel'))

const compactView = matchMedia('(width < 60rem), (height < 40rem)')
const compactPanels = matchMedia('(width < 42.5rem), (height < 40rem)')
const subscribeView = (notify: () => void) => {
  compactView.addEventListener('change', notify)
  return () => compactView.removeEventListener('change', notify)
}
const subscribePanels = (notify: () => void) => {
  compactPanels.addEventListener('change', notify)
  return () => compactPanels.removeEventListener('change', notify)
}

function storedPreference(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function storePreference(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Storage may be blocked. */ }
}

function toggleSnap(tool: Instrument) {
  tool.change(() => { tool.snap = !tool.snap }, tool.snap ? undefined : 'mask')
}

function Stepper({ tool, layer }: { tool: Instrument; layer: Layer }) {
  const title = layer === 'mask' ? 'Mask' : 'Rim'
  return (
    <div
      className="stepper"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        tool.step(layer, (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey && !tool.snap ? 1 : 30))
      }}
    >
      <button aria-label={title + ' counterclockwise'} data-tooltip={title + ' counterclockwise'} onClick={() => tool.step(layer, -30)}>
        <RotateCcw />
      </button>
      <span>
        {title} <output>{wrap(Math.round(tool.angles[layer]))}°</output>
      </span>
      <button aria-label={title + ' clockwise'} data-tooltip={title + ' clockwise'} onClick={() => tool.step(layer, 30)}>
        <RotateCw />
      </button>
    </div>
  )
}


export function Workspace() {
  const [tool] = useState(() => {
    const instrument = new Instrument()
    // iPadOS can report itself as a desktop Mac. Start Apple touch devices
    // in the vector view, with 3D available from the View controls.
    instrument.flat = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
    instrument.snap = storedPreference('chroma-snap') !== 'false'
    instrument.selected.front = exposed(instrument.pose, instrument.frontColors, instrument.rearPlate)
      .find((sample) => sample.mixing?.row === 2)
    return instrument
  })
  const [format, setFormat] = useState<CopyFormat>(() =>
    copyFormats.find((item) => item === storedPreference('chroma-copy-format')) ?? 'HEX',
  )
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'dark')
  const [tab, setTab] = useState<'controls' | 'color'>('controls')
  const preferences = useLayoutPreferences()
  const { layout, setOpen } = preferences
  const { controls: controlsOpen, color: colorOpen } = layout
  const visibleTab = !controlsOpen ? 'color' : !colorOpen ? 'controls' : tab
  const library = usePaletteLibrary()
  const libraryDialog = useRef<HTMLDialogElement>(null)
  const exportDialog = useRef<HTMLDialogElement>(null)
  const captureWheel = useRef<WheelCapture>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const toolsRoute = useSyncExternalStore(subscribeRoute, currentToolsRoute)
  const toolsLink = useRef<HTMLAnchorElement>(null)
  const returning = useRef(false)
  const [toolPalette, setToolPalette] = useState(() => storedPreference('chroma-tools-palette') ?? 'example')
  const [focused, setFocused] = useState(false)
  const [, render] = useReducer((n) => n + 1, 0)
  const app = useRef<HTMLDivElement>(null)
  const colorPanel = useRef<HTMLElement>(null)
  const viewButton = useRef<HTMLButtonElement>(null)
  const fullscreenButton = useRef<HTMLButtonElement>(null)
  const exitButton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const nativeFullscreen = useRef(false)
  const restoreFocus = useRef(false)
  const viewInMenu = useSyncExternalStore(subscribeView, () => compactView.matches)
  const panelsInTabs = useSyncExternalStore(subscribePanels, () => compactPanels.matches)
  const usePanelTabs = panelsInTabs && controlsOpen && colorOpen

  useLayoutEffect(() => {
    tool.changed = render
    return () => { tool.changed = () => {} }
  }, [tool])
  useLayoutEffect(() => {
    if (toolsRoute) returning.current = true
    else if (returning.current) {
      returning.current = false
      toolsLink.current?.focus({ preventScroll: true })
    }
  }, [toolsRoute])
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    storePreference('chroma-theme', theme)
  }, [theme])
  const snap = tool.snap
  useEffect(() => { storePreference('chroma-snap', String(snap)) }, [snap])
  useEffect(() => { storePreference('chroma-copy-format', format) }, [format])
  useEffect(() => { storePreference('chroma-tools-palette', toolPalette) }, [toolPalette])
  useLayoutEffect(() => {
    if (focused) exitButton.current?.focus()
    else if (restoreFocus.current) {
      restoreFocus.current = false
      ;(viewInMenu ? viewButton : fullscreenButton).current?.focus()
    }
  }, [focused, viewInMenu])
  useEffect(() => {
    function fullscreenChanged() {
      if (document.fullscreenElement === app.current) nativeFullscreen.current = true
      else if (nativeFullscreen.current) {
        nativeFullscreen.current = false
        setFocused(false)
      }
    }
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape' && !document.fullscreenElement && !app.current?.querySelector(':popover-open'))
        setFocused(false)
    }
    document.addEventListener('fullscreenchange', fullscreenChanged)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('fullscreenchange', fullscreenChanged)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  const { face } = tool.pose
  const samples = exposed(tool.pose, tool.frontColors, tool.rearPlate)
  const selected = samples.find((sample) => sample.id === tool.selected[face]?.id)
  const select = (sample?: Sample) => tool.change(() => { tool.selected[face] = sample })
  const zoom = (by: number) => tool.change(() => {
    tool.view.zoom = Math.round((tool.view.zoom + by) * 10) / 10
  })
  const closeMenu = () => {
    if (menu.current?.matches(':popover-open')) menu.current.hidePopover()
  }
  const runViewCommand = (command: () => void) => {
    command()
    closeMenu()
    if (viewInMenu) viewButton.current?.focus()
  }
  function tiltKeys(event: KeyboardEvent) {
    if (!tool.inspect || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    tool.change(() => {
      const axis = ['ArrowUp', 'ArrowDown'].includes(event.key) ? 'pitch' : 'yaw'
      const step = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -5 : 5
      tool.view[axis] = Math.max(-35, Math.min(35, tool.view[axis] + step))
    })
  }
  function enterFocus() {
    closeMenu()
    restoreFocus.current = true
    setFocused(true)
    void app.current?.requestFullscreen?.().catch(() => {})
  }
  async function exitFocus() {
    if (document.fullscreenElement === app.current) await document.exitFullscreen().catch(() => {})
    setFocused(false)
  }
  function showColor() {
    setOpen('color', true)
    setOpen('sample', true)
    setTab('color')
    requestAnimationFrame(() => {
      const target = selected && !panelsInTabs ? colorPanel.current?.querySelector('h2') : colorPanel.current?.querySelector('select')
      target?.focus({ preventScroll: true })
      colorPanel.current?.scrollIntoView({ block: 'nearest' })
    })
  }
  const shortcuts = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat || event.defaultPrevented) return
    if (toolsRoute || exportDialog.current?.open || libraryDialog.current?.open) return
    if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]')) return
    switch (event.code) {
      case 'KeyM': if (tool.pose.face !== 'front') tool.flip(false); break
      case 'KeyH': if (tool.pose.face !== 'rear') tool.flip(false); break
      case 'KeyR': tool.change(() => tool.reset()); break
      case 'KeyS': toggleSnap(tool); break
      case 'KeyI': if (!focused) showColor(); break
      default: return
    }
    event.preventDefault()
  })
  useEffect(() => {
    const handle = (event: globalThis.KeyboardEvent) => shortcuts(event)
    document.addEventListener('keydown', handle)
    return () => document.removeEventListener('keydown', handle)
  }, [])
  if (toolsRoute) return (
    <Suspense fallback={<main className="tools-loading" role="status">Loading color tools…</main>}>
      <ColorTools route={toolsRoute} theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        live={paletteEntries(tool).map(({ sample }) => sample.hex)} working={library.working} palettes={library.palettes}
        source={toolPalette} setSource={setToolPalette} format={format}
        addColors={(id, values) => {
          const colors = values.flatMap((hex) => paletteColor(hex) ?? [])
          if (id) library.update(id, (palette) => ({ ...palette, colors: [...palette.colors, ...colors] }))
          else library.create('Image colors', colors)
        }}
        setKey={(value) => {
          const match = nearestColor(fromHex(value), hueFamilies(tool.rearPlate.settings.model))
          if (!match) return
          if (tool.pose.face === 'front') tool.flip(false)
          tool.setRearKey(match.index)
          navigate('/')
        }}
      />
    </Suspense>
  )
  const viewActions = (
    <>
      {!tool.flat && <button className="tilt" aria-pressed={tool.inspect}
        onKeyDown={tiltKeys} onClick={() => runViewCommand(() => tool.change(() => { tool.inspect = !tool.inspect }))}>
        <Orbit />{tool.inspect && viewInMenu ? 'Exit tilt' : 'Tilt'}
      </button>}
      {!tool.unavailable && (
        <div className="segmented" role="group" aria-label="Wheel rendering">
          <button aria-pressed={!tool.flat} data-tooltip="Show 3D wheel" aria-label="Show 3D wheel"
            onClick={() => runViewCommand(() => { if (tool.flat) tool.setFlat(false) })}>3D</button>
          <button aria-pressed={tool.flat} data-tooltip="Show flat wheel" aria-label="Show flat wheel"
            onClick={() => runViewCommand(() => { if (!tool.flat) tool.setFlat(true) })}>Flat</button>
        </div>
      )}
      <div className="zoom">
        <button className="icon-button" data-tooltip="Zoom out" aria-label="Zoom out" disabled={tool.view.zoom <= 0.7} onClick={() => zoom(-0.1)}><Minus /></button>
        <button className="fit-view" aria-label="Fit View" data-tooltip="Fit View"
          onClick={() => runViewCommand(() => tool.change(() => { tool.view.zoom = 1 }))}>
          <output aria-label="Wheel zoom">{Math.round(tool.view.zoom * 100)}%</output>
        </button>
        <button className="icon-button" data-tooltip="Zoom in" aria-label="Zoom in" disabled={tool.view.zoom >= 1.5} onClick={() => zoom(0.1)}><Plus /></button>
      </div>
      <button className="icon-button" data-tooltip="Reset view · Alt+Shift+R" aria-label="Reset view" aria-keyshortcuts="Alt+Shift+R"
        onClick={() => runViewCommand(() => tool.change(() => tool.reset()))}><RotateCcw />{viewInMenu && 'Reset view'}</button>
      {!focused && <button className="icon-button" data-tooltip="Reset workspace layout" aria-label="Reset workspace layout"
        onClick={() => runViewCommand(() => { preferences.reset(); setTab('controls'); library.setWorking(undefined) })}>
        <LayoutTemplate />{viewInMenu && 'Reset workspace layout'}
      </button>}
      {!focused && <button className="icon-button" data-tooltip="Export and backup" aria-label="Export and backup" onClick={() => {
        closeMenu()
        if (viewInMenu) viewButton.current?.focus()
        setExportOpen(true)
        exportDialog.current?.showModal()
      }}><Download />{viewInMenu ? 'Export and backup' : <span className="toolbar-label">Export</span>}</button>}
      {!focused && <button ref={fullscreenButton} className="icon-button" data-tooltip="Fullscreen" aria-label="Fullscreen" onClick={enterFocus}>
        <Maximize />{viewInMenu && 'Fullscreen'}
      </button>}
      <button className="icon-button" data-tooltip={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
        aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
        onClick={() => runViewCommand(() => setTheme(theme === 'dark' ? 'light' : 'dark'))}>
        {theme === 'dark' ? <Sun /> : <Moon />}{viewInMenu && (theme === 'dark' ? 'Light theme' : 'Dark theme')}
      </button>
    </>
  )

  const controlsPanel = (
    <aside id="controls-panel" className="dock controls" role={usePanelTabs ? 'tabpanel' : undefined}
      aria-labelledby={usePanelTabs ? 'controls-tab' : undefined} aria-label={usePanelTabs ? undefined : 'Face controls'}>
      <div className="dock-heading">
        <h2>{face === 'front' ? 'Mixing' : 'Harmony'}</h2>
        <button className="icon-button collapse" aria-controls="controls-content" aria-expanded={controlsOpen}
          aria-label={controlsOpen ? 'Collapse controls' : 'Expand controls'}
          data-tooltip={controlsOpen ? 'Collapse controls' : undefined} onClick={() => {
            if (!controlsOpen) setTab('controls')
            setOpen('controls', !controlsOpen)
          }}><span className="edge-label"><ChevronDown />{!controlsOpen && 'Controls'}</span></button>
      </div>
      <div id="controls-content" className="dock-content">
        <Disclosure section={face === 'front' ? 'mixing' : 'harmony'} label={face === 'front' ? 'Mix settings' : 'Harmony settings'}>
          {face === 'front' ? <MixingControls tool={tool} /> : <HarmonyControls tool={tool} />}
        </Disclosure>
        <Disclosure section="rotation" label="Rotation" className="rotation-section">
          <label className="checkbox rotation-snap">
            <input type="checkbox" checked={tool.snap} disabled={tool.flipping}
              aria-keyshortcuts="Alt+Shift+S" onChange={() => toggleSnap(tool)} />
            Snap to 30°
          </label>
          <fieldset className="rotation" aria-label="Disc rotation" disabled={tool.flipping}>
            <Stepper layer="mask" tool={tool} />
            <Stepper layer="rim" tool={tool} />
          </fieldset>
        </Disclosure>
        <Disclosure section="shortcuts" label="Keyboard shortcuts" className="shortcut-help">
          <p className="note">Hold Alt+Shift, then press M for Mixing, H for Harmony, R to reset the view, S for snap, or I for Color.</p>
        </Disclosure>
      </div>
    </aside>
  )
  const inspectorPanel = (
    <aside id="color-panel" className="dock color" ref={colorPanel} role={usePanelTabs ? 'tabpanel' : undefined}
      aria-labelledby={usePanelTabs ? 'color-tab' : undefined} aria-label={usePanelTabs ? undefined : 'Color inspector'}>
      <div className="dock-heading">
        <h2 tabIndex={-1}>Color</h2>
        <button className="icon-button collapse" aria-controls="color-content" aria-expanded={colorOpen}
          aria-label={colorOpen ? 'Collapse color inspector' : 'Expand color inspector'}
          data-tooltip={colorOpen ? 'Collapse color inspector' : undefined} onClick={() => {
            if (!colorOpen) setTab('color')
            setOpen('color', !colorOpen)
          }}><span className="edge-label"><ChevronDown />{!colorOpen && 'Color'}</span></button>
      </div>
      <div id="color-content" className="dock-content">
        <ColorInspector tool={tool} selected={selected} samples={samples} select={select} preferred={format} />
      </div>
    </aside>
  )
  const stage = (
    <main className="stage" aria-label={face === 'front' ? 'Mixing wheel' : 'Harmony wheel'} data-tilt={tool.inspect}>
      <Viewport tool={tool} capture={captureWheel} />
    </main>
  )
  const strip = (
    library.working ? <SavedPaletteTray palette={library.working} format={format}
      showLive={() => library.setWorking(undefined)} edit={() => {
        library.setEditing(library.working?.id)
        libraryDialog.current?.showModal()
      }} /> :
      <Palette tool={tool} selected={selected} select={select} format={format} setFormat={setFormat} save={(name, colors) => {
        library.create(name, colors.map(({ hex, name }) => ({ ...paletteColor(hex)!, name })))
        libraryDialog.current?.showModal()
      }} />
  )
  return (
    <LayoutPreferences.Provider value={preferences}>
    <div className="workspace" data-focus={focused} data-controls={controlsOpen} data-color={colorOpen} data-tab={visibleTab} ref={app}>
      <header className="toolbar">
        <h1 className="identity">
          <svg width="24" height="24" viewBox="0 0 26 26" aria-hidden="true">
            <circle cx="13" cy="13" r="10" fill="none" stroke="currentColor" strokeWidth="5" pathLength="12" strokeDasharray=".8 .2" />
            <circle cx="13" cy="13" r="2" fill="currentColor" />
          </svg>
          <span>Chroma</span>
        </h1>
        <div className="segmented faces" role="group" aria-label="Wheel face">
          {(['front', 'rear'] as const).map((side) => (
            <button key={side} aria-pressed={face === side} aria-keyshortcuts={side === 'front' ? 'Alt+Shift+M' : 'Alt+Shift+H'} onClick={(event) => {
              if (side !== face) tool.flip(event.detail !== 0)
            }}>{side === 'front' ? 'Mixing' : 'Harmony'}</button>
          ))}
        </div>
        <div className="toolbar-end">
          {!focused && <ToolLink ref={toolsLink} href="/tools" className="workspace-tools-link">Tools</ToolLink>}
          {!focused && <button className="icon-button" aria-label="Open saved palettes" data-tooltip="Saved palettes"
            onClick={() => libraryDialog.current?.showModal()}><LibraryBig /><span className="toolbar-label">Saved palettes</span></button>}
          {viewInMenu ? (
            <>
              <button ref={viewButton} className="view-trigger" popoverTarget="view-commands" onKeyDown={tiltKeys}>{tool.inspect ? 'Tilt on' : 'View'}<ChevronDown /></button>
              <div ref={menu} id="view-commands" popover="auto" className="view-popover">
                <fieldset className="view-actions" disabled={tool.flipping}>{viewActions}</fieldset>
              </div>
            </>
          ) : <fieldset className="view-actions" disabled={tool.flipping}>{viewActions}</fieldset>}
          {focused && <button ref={exitButton} aria-label="Exit fullscreen" data-tooltip="Exit fullscreen" onClick={() => void exitFocus()}>
            <Minimize /><span className="exit-label">Exit</span>
          </button>}
        </div>
      </header>
      {!viewInMenu && controlsPanel}
      {stage}
      <p role="status" className="visually-hidden">{tool.unavailable ? '3D unavailable. Using flat view.' : ''}</p>
      {!viewInMenu && inspectorPanel}
      <section className="selection-summary" aria-label="Current color">
        <button className="summary-open" aria-controls="color-panel" onClick={showColor}>
          {selected && <i style={{ backgroundColor: selected.hex }} />}
          <span>{selected?.name ?? 'Choose a color'}{selected && <code dir="ltr">{selected.hex}</code>}</span>
          <ChevronDown />
        </button>
        {selected && <CopyColor value={selected.hex} label="Copy HEX" />}
      </section>
      {strip}
      {controlsOpen && colorOpen && <div className="panel-tabs segmented" role="tablist" aria-label="Workspace panels">
        {(['controls', 'color'] as const).map((panel) => (
          <button key={panel} id={panel + '-tab'} role="tab" aria-controls={panel + '-panel'}
            aria-selected={panel === tab} tabIndex={panel === tab ? 0 : -1} onClick={() => setTab(panel)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const next = event.key === 'Home' ? 'controls' : event.key === 'End' ? 'color' : panel === 'controls' ? 'color' : 'controls'
              setTab(next)
              document.getElementById(next + '-tab')?.focus()
            }}>{panel === 'controls' ? 'Controls' : 'Color'}</button>
        ))}
      </div>}
      {viewInMenu && controlsPanel}
      {viewInMenu && inspectorPanel}
      <PaletteLibrary dialog={libraryDialog} library={library} format={format} />
      <dialog ref={exportDialog} className="library export-dialog" aria-labelledby="export-title" onClose={() => setExportOpen(false)}>
        <header>
          <h2 id="export-title">Export and backup</h2>
          <button className="icon-button" data-tooltip="Close export" aria-label="Close export and backup" onClick={() => exportDialog.current?.close()}><X /></button>
        </header>
        {exportOpen && <Suspense fallback={<p role="status">Loading export tools…</p>}>
          <ExportPanel
            live={{
              name: face === 'front' ? 'Chroma Mixes' : relationships[tool.rearPlate.settings.relationship][0],
              colors: paletteEntries(tool).map(({ sample }) => ({ name: sample.name, hex: sample.hex })),
            }}
            library={library}
            wheel={{
              face, rim: tool.angles.rim, rotation: tool.angles.mask, size: 1024,
              front: tool.frontColors, rear: tool.rearPlate,
              model: face === 'front' ? models[tool.mixing.model] : tool.rearPlate.settings.model.toUpperCase(),
            }}
            capture={captureWheel.current ?? undefined}
          />
        </Suspense>}
      </dialog>
      <Tooltips />
    </div>
    </LayoutPreferences.Provider>
  )
}
