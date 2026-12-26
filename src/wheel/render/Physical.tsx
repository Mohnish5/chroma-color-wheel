import { Canvas, useThree, type GLProps, type RootState } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { WebGLUnavailable, type WheelCapture } from './Viewport'
import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Path,
  Shape,
  ShapeUtils,
  SRGBColorSpace,
  Texture,
  CanvasTexture,
  Vector2,
  WebGLRenderer,
} from 'three'
import type { Face } from '../../color/fixtures'
import { fit, type Instrument } from '../../interaction/instrument'
import { rad, sign } from '../../interaction/angles'
import { contour, frontCells, rearSlots, slots, type RearPlate } from '../geometry/layout'
import { plate } from './print'

function sheet(face: Face, mask: boolean, apertures: string) {
  const shape = new Shape()
  shape.absarc(0, 0, mask ? 83.96 : 99.96, 0, 2 * Math.PI, false)
  const bore = new Path()
  bore.absarc(0, 0, 3, 0, 2 * Math.PI, true)
  shape.holes.push(bore)
  if (mask)
    for (const s of face === 'rear' ? rearSlots(apertures.split(',').map(Number)) : slots.front) {
      const hole = new Path(contour(s).map(([x, y]) => new Vector2(x, -y)))
      hole.closePath()
      shape.holes.push(hole)
    }
  const geo = new ExtrudeGeometry(shape, {
    depth: mask ? 0.24 : 0.3,
    curveSegments: 128,
    bevelSegments: 1,
    bevelSize: 0.04,
    bevelThickness: 0.03,
  })
  const { position, uv } = geo.attributes
  for (let i = 0; i < position!.count; i++)
    uv!.setXY(i, 0.5 + position!.getX(i) / 200, 0.5 + position!.getY(i) / 200)
  return geo
}

type Props = { tool: Instrument }
const noRaycasting = () => ({ enabled: false, priority: 1 })
const createRenderer: GLProps = (options) => {
  // R3F passes the visible DOM canvas to this factory and owns its renderer.
  if (!(options.canvas instanceof HTMLCanvasElement)) throw new WebGLUnavailable('A DOM canvas is required')
  const context = options.canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw new WebGLUnavailable('WebGL 2 is unavailable')
  try {
    return new WebGLRenderer({ ...options, context })
  } catch (error) {
    context.getExtension('WEBGL_lose_context')?.loseContext()
    throw error
  }
}
const cameraOptions: { position: [number, number, number]; near: number; far: number } = {
  position: [0, 0, 1200], near: 1, far: 3000,
}
const frameLoop = (state: RootState) => state.setFrameloop

function MixingPrint({ tool }: Props) {
  const invalidate = useThree((state) => state.invalidate)
  const { geometry, counts } = useMemo(() => {
    const positions: number[] = []
    const counts = frontCells.map((cell) => {
      const vertices = contour(cell).map(([x, y]) => new Vector2(x, -y))
      const triangles = ShapeUtils.triangulateShape(vertices, [])
      for (const triangle of triangles)
        for (const i of triangle) {
          const { x, y } = vertices[i]!
          positions.push(x, y, 0)
        }
      return triangles.length * 3
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute(
      'color',
      new Float32BufferAttribute(new Float32Array(positions.length), 3),
    )
    return { geometry, counts }
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useLayoutEffect(() => {
    let previous: typeof tool.frontColors | undefined
    const update = () => {
      if (previous === tool.frontColors) return
      previous = tool.frontColors
      const colors = geometry.getAttribute('color')
      const ink = new Color()
      let index = 0
      frontCells.forEach((cell, i) => {
        // CSS HEX enters as sRGB. Three converts to its linear working RGB here.
        ink.setStyle(tool.frontColors[cell.row]![cell.index]!)
        for (let n = 0; n < counts[i]!; n++) colors.setXYZ(index++, ink.r, ink.g, ink.b)
      })
      colors.needsUpdate = true
      invalidate()
    }
    update()
    return tool.subscribe(update)
  }, [tool, geometry, counts, invalidate])
  return (
    <mesh geometry={geometry} position-z={0.361}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </mesh>
  )
}

function Board({
  face,
  mask,
  tool,
  rear,
}: Props & { face: Face; mask: boolean; rear?: RearPlate }) {
  const mesh = useRef<Group>(null)
  const apertures =
    rear && mask
      ? rear.slots
          .filter((slot) => slot.row === 0)
          .map((slot) => slot.angle / 30)
          .join(',')
      : ''
  const geo = useMemo(() => sheet(face, mask, apertures), [face, mask, apertures])
  useEffect(() => () => geo.dispose(), [geo])
  const [texture, setTexture] = useState<Texture>()
  const invalidate = useThree((s) => s.invalidate)
  const textureSize = useThree((s) => s.gl.capabilities.maxTextureSize)
  const artwork = useMemo(
    () => plate(face, mask ? 'mask' : 'base', undefined, rear, Math.min(2048, textureSize)),
    [face, mask, rear, textureSize],
  )
  useEffect(() => {
    // Upload bitmap pixels instead of asking the WebGL driver to rasterize SVG.
    const image = new Image()
    let map: CanvasTexture | undefined
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const size = Math.min(2048, textureSize)
        canvas.width = canvas.height = size
        const context = canvas.getContext('2d')
        if (!context) throw Error('Could not rasterize the wheel artwork')
        context.drawImage(image, 0, 0, size, size)
        map = new CanvasTexture(canvas)
        map.colorSpace = SRGBColorSpace
        map.anisotropy = 4
        setTexture(map)
        invalidate()
      } catch {
        tool.setFlat(true, true)
      }
    }
    image.onerror = () => tool.setFlat(true, true)
    image.src = artwork
    return () => {
      image.onload = image.onerror = null
      map?.dispose()
    }
  }, [artwork, invalidate, tool, textureSize])
  useLayoutEffect(() => {
    const update = () => {
      mesh.current!.rotation.z = -rad * (mask ? tool.pose[face] : tool.pose.base * sign(face))
    }
    update()
    return tool.subscribe(update)
  }, [face, mask, tool])
  return (
    <group ref={mesh}>
      {face === 'front' && !mask && <MixingPrint tool={tool} />}
      <mesh geometry={geo} position-z={mask ? 0.45 : 0.03}>
        <meshBasicMaterial
          attach="material-0"
          key={texture?.id ?? 'paper'}
          map={texture ?? null}
          toneMapped={false}
        />
        <meshStandardMaterial attach="material-1" color="#b8b1a2" roughness={0.92} />
      </mesh>
    </group>
  )
}

type AssemblyProps = Props & { rear: RearPlate; capture?: RefObject<WheelCapture | null> }

function Assembly({ tool, rear, capture }: AssemblyProps) {
  const root = useRef<Group>(null),
    pivot = useRef<Group>(null)
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const setFrameloop = useThree(frameLoop)
  useLayoutEffect(() => {
    const visibility = () => {
      setFrameloop(document.hidden ? 'never' : 'demand')
      if (!document.hidden) invalidate()
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [setFrameloop, invalidate])
  useLayoutEffect(() => {
    if (!capture) return
    capture.current = (resolution, background) => {
      const context = gl.getContext()
      if (context.isContextLost()) throw Error('3D is unavailable. Use flat PNG or SVG.')
      if (resolution > context.getParameter(context.MAX_RENDERBUFFER_SIZE)) {
        throw Error('This graphics device cannot render at that size. Try a lower resolution or flat PNG.')
      }
      const canvas = document.createElement('canvas')
      const scale = resolution / Math.max(size.width, size.height)
      canvas.width = Math.max(1, Math.round(size.width * scale))
      canvas.height = Math.max(1, Math.round(size.height * scale))
      const frame = canvas.getContext('2d')
      if (!frame) throw Error('PNG rendering is unavailable.')
      const pixelRatio = gl.getPixelRatio()
      try {
        gl.setPixelRatio(1)
        gl.setSize(canvas.width, canvas.height, false)
        gl.render(scene, camera)
        if (background) {
          frame.fillStyle = background
          frame.fillRect(0, 0, canvas.width, canvas.height)
        }
        frame.drawImage(gl.domElement, 0, 0)
        return canvas
      } finally {
        gl.setSize(size.width, size.height, false)
        gl.setPixelRatio(pixelRatio)
        invalidate()
      }
    }
    return () => { capture.current = null }
  }, [capture, size, gl, scene, camera, invalidate])
  useEffect(() => {
    const loss = (event: Event) => {
      event.preventDefault()
      tool.setFlat(true, true)
    }
    gl.domElement.addEventListener('webglcontextlost', loss)
    return () => gl.domElement.removeEventListener('webglcontextlost', loss)
  }, [tool, gl])
  useLayoutEffect(() => {
    const update = () => {
      const { pitch, yaw } = tool.view
      root.current!.scale.setScalar((Math.min(size.width, size.height) * fit) / 200)
      root.current!.rotation.set(pitch * rad, yaw * rad, 0)
      pivot.current!.rotation.y = tool.flipAngle * rad
      invalidate()
    }
    update()
    return tool.subscribe(update)
  }, [size, invalidate, tool])
  return (
    <>
      <ambientLight intensity={1.65} />
      <directionalLight position={[-4, 6, 5]} intensity={2.1} />
      <group ref={root}>
        <group ref={pivot}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[2.98, 2.98, 1.8, 48]} />
            <meshStandardMaterial color="#74716b" />
          </mesh>
          {(['front', 'rear'] as const).map((face) => (
            <group key={face} rotation-y={face === 'front' ? 0 : Math.PI}>
              <Board
                tool={tool}
                face={face}
                mask={false}
                rear={face === 'rear' ? rear : undefined}
              />
              <Board tool={tool} face={face} mask rear={face === 'rear' ? rear : undefined} />
              <mesh position-z={0.76}>
                <torusGeometry args={[4, 0.95, 16, 64]} />
                <meshStandardMaterial color="#c6c3b9" metalness={0.54} roughness={0.37} />
              </mesh>
              <mesh position-z={0.92} scale={[3.35, 3.35, 0.68]}>
                <sphereGeometry args={[1, 48, 20]} />
                <meshStandardMaterial color="#aba99e" metalness={0.35} roughness={0.42} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </>
  )
}

export default function Physical({ tool, rear, capture }: AssemblyProps) {
  return (
    <Canvas
      orthographic
      camera={cameraOptions}
      frameloop="demand"
      dpr={[1, 3]}
      gl={createRenderer}
      events={noRaycasting}
      flat
    >
      <Assembly tool={tool} rear={rear} capture={capture} />
    </Canvas>
  )
}
