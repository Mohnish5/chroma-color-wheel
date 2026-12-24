import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react'
import { fit, type Instrument } from '../../interaction/instrument'
import { plate } from './print'

const Physical = lazy(() => import('./Physical'))
type Props = { tool: Instrument }
export type WheelCapture = (resolution: number, background?: string) => HTMLCanvasElement
export class WebGLUnavailable extends Error {}
class Recovery extends Component<Props & { children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.tool.setFlat(true, true)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function Flat({ tool }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const face = tool.pose.face
  const front = face === 'front' ? tool.frontColors : undefined
  const rear = face === 'rear' ? tool.rearPlate : undefined
  const basePlate = useMemo(() => plate(face, 'base', front, rear), [face, front, rear])
  const maskPlate = useMemo(() => plate(face, 'mask', undefined, rear), [face, rear])
  useLayoutEffect(() => {
    const update = () => {
      const { rim, mask } = tool.angles
      ref.current!.querySelectorAll('img').forEach((img, i) => {
        img.style.transform = 'rotate(' + (i ? mask : rim) + 'deg)'
      })
    }
    update()
    return tool.subscribe(update)
  }, [tool, face])
  return (
    <div ref={ref} className="flat" style={{ transform: 'scale(' + fit + ')' }}>
      {[basePlate, maskPlate].map((src, i) => (
        <img key={i} src={src} alt="" draggable={false} />
      ))}
    </div>
  )
}

export function Viewport({ tool, capture }: Props & { capture?: RefObject<WheelCapture | null> }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const cancel = () => tool.cancel()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    const visibility = () => {
      if (!document.hidden) return
      const flipping = tool.flipping
      tool.suspend()
      if (flipping) tool.commit(true)
    }
    window.addEventListener('keydown', key)
    window.addEventListener('blur', cancel)
    window.addEventListener('resize', cancel)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('resize', cancel)
      document.removeEventListener('visibilitychange', visibility)
      tool.suspend()
    }
  }, [tool])
  return (
    <div
      className="viewport"
      style={{ width: 'calc(min(107cqw,100cqh) * ' + tool.view.zoom + ')' }}
      ref={ref}
      aria-hidden="true"
    >
      {tool.flat ? (
        <Flat tool={tool} />
      ) : (
        <Recovery tool={tool}>
          <Suspense fallback={<Flat tool={tool} />}>
            <Physical tool={tool} rear={tool.rearPlate} capture={capture} />
          </Suspense>
        </Recovery>
      )}
      <div
        className="handle"
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0 && tool.down(e, ref.current!.getBoundingClientRect()))
            e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => tool.move(e)}
        onPointerUp={(e) => tool.up(e)}
        onLostPointerCapture={(e) => tool.cancel(e.pointerId)}
        onPointerCancel={(e) => tool.cancel(e.pointerId)}
      />
    </div>
  )
}
