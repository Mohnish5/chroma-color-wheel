import { useLayoutEffect, useReducer, useState } from 'react'
import {
  Box,
  ChevronDown,
  FlipHorizontal2,
  Minus,
  Orbit,
  Plus,
  RotateCcw,
  RotateCw,
  Scan,
  Square,
} from 'lucide-react'
import { wrap, type Layer } from '../interaction/angles'
import { Instrument } from '../interaction/instrument'
import { exposed } from '../interaction/pick'
import { Viewport } from '../wheel/render/Viewport'
import { MixingInspector } from './MixingInspector'
import { HarmonyInspector, type HarmonyCopyFormat } from './HarmonyInspector'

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
      <button aria-label={title + ' counterclockwise'} onClick={() => tool.step(layer, -30)}>
        <RotateCcw />
      </button>
      <span>
        {title} <output>{wrap(Math.round(tool.angles[layer]))}°</output>
      </span>
      <button aria-label={title + ' clockwise'} onClick={() => tool.step(layer, 30)}>
        <RotateCw />
      </button>
    </div>
  )
}

export function Workspace() {
  const [tool] = useState(() => new Instrument())
  const [format, setFormat] = useState<HarmonyCopyFormat>('HEX')
  const [, render] = useReducer((n) => n + 1, 0)
  useLayoutEffect(() => {
    tool.changed = render
    return () => {
      tool.changed = () => {}
    }
  }, [tool])
  const { face } = tool.pose
  const samples = exposed(tool.pose, tool.frontColors, tool.rearPlate)
  const selected = tool.selected[face]
  const zoom = (by: number) =>
    tool.change(() => {
      tool.view.zoom = Math.round((tool.view.zoom + by) * 10) / 10
    })
  return (
    <>
      <header>
        <div className="identity">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
            <circle
              cx="13"
              cy="13"
              r="10"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              pathLength="12"
              strokeDasharray=".8 .2"
            />
            <circle cx="13" cy="13" r="2" fill="currentColor" />
          </svg>
          <h1>Chroma</h1>
          <span aria-live="polite">{face === 'front' ? 'Front · Mixing' : 'Rear · Harmony'}</span>
        </div>
        <button className="flip" onClick={(e) => tool.flip(e.detail !== 0)}>
          <FlipHorizontal2 />
          Flip wheel
        </button>
        <fieldset disabled={tool.flipping}>
          <label>
            <input
              type="checkbox"
              checked={tool.snap}
              onChange={() =>
                tool.change(() => {
                  tool.snap = !tool.snap
                }, 'mask')
              }
            />
            Snap
          </label>
          <div className="buttons">
            {!tool.flat && (
              <button
                aria-pressed={tool.inspect}
                onClick={() =>
                  tool.change(() => {
                    tool.inspect = !tool.inspect
                  })
                }
                onKeyDown={(e) => {
                  if (
                    !tool.inspect ||
                    !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
                  )
                    return
                  e.preventDefault()
                  tool.change(() => {
                    const axis = ['ArrowUp', 'ArrowDown'].includes(e.key) ? 'pitch' : 'yaw'
                    tool.view[axis] = Math.max(
                      -35,
                      Math.min(
                        35,
                        tool.view[axis] + (['ArrowUp', 'ArrowLeft'].includes(e.key) ? -5 : 5),
                      ),
                    )
                  })
                }}
              >
                <Orbit />
                Inspect
              </button>
            )}
            {!tool.unavailable && (
              <button
                title={tool.flat ? 'Show 3D wheel' : 'Show flat wheel'}
                aria-label={tool.flat ? 'Show 3D wheel' : 'Show flat wheel'}
                onClick={() => tool.setFlat(!tool.flat)}
              >
                {tool.flat ? <Box /> : <Square />}
              </button>
            )}
            <button
              title="Zoom out"
              aria-label="Zoom out"
              disabled={tool.view.zoom <= 0.7}
              onClick={() => zoom(-0.1)}
            >
              <Minus />
            </button>
            <span>{Math.round(tool.view.zoom * 100)}%</span>
            <button
              title="Zoom in"
              aria-label="Zoom in"
              disabled={tool.view.zoom >= 1.5}
              onClick={() => zoom(0.1)}
            >
              <Plus />
            </button>
            <button
              title="Reset view"
              aria-label="Reset view"
              onClick={() => tool.change(() => tool.reset())}
            >
              <Scan />
            </button>
          </div>
        </fieldset>
      </header>
      <main className="with-inspector">
        <div className="wheel-workspace">
          <div className="stage">
            <Viewport tool={tool} />
          </div>
          <p>
            {tool.inspect
              ? 'Drag to tilt · Turn off Inspect to rotate discs'
              : 'Drag the mask or rim to rotate · Tap a color to identify it'}
          </p>
        </div>
        {face === 'front' ? (
          <MixingInspector tool={tool} selected={selected} />
        ) : (
          <HarmonyInspector tool={tool} selected={selected} format={format} setFormat={setFormat} />
        )}
      </main>
      <footer>
        <fieldset disabled={tool.flipping}>
          <Stepper layer="mask" tool={tool} />
          <Stepper layer="rim" tool={tool} />
        </fieldset>
        <div className="sample">
          <i style={{ backgroundColor: selected?.hex }} />
          <select
            aria-label="Exposed color"
            value={samples.some((sample) => sample.id === selected?.id) ? selected?.id : ''}
            disabled={tool.flipping}
            onChange={(e) =>
              tool.change(() => {
                tool.selected[face] = samples.find((s) => s.id === e.target.value)
              })
            }
          >
            <option value="">Select a color</option>
            {samples.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <ChevronDown />
          <output>{selected?.hex}</output>
        </div>
      </footer>
    </>
  )
}
