import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ExtrudeGeometry,
  Group,
  Path,
  Shape,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
} from 'three'
import type { Face } from '../../color/fixtures'
import { fit, type Instrument } from '../../interaction/instrument'
import { rad, sign } from '../../interaction/angles'
import { contour, slots } from '../geometry/layout'
import { plate } from './print'

function sheet(face: Face, mask: boolean) {
  const shape = new Shape()
  shape.absarc(0, 0, mask ? 83.96 : 99.96, 0, 2 * Math.PI, false)
  const bore = new Path()
  bore.absarc(0, 0, 3, 0, 2 * Math.PI, true)
  shape.holes.push(bore)
  if (mask)
    for (const s of slots[face]) {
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
function Board({ face, mask, tool }: Props & { face: Face; mask: boolean }) {
  const mesh = useRef<Group>(null)
  const geo = useMemo(() => sheet(face, mask), [face, mask])
  useEffect(() => () => geo.dispose(), [geo])
  const [texture, setTexture] = useState<Texture>()
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let live = true
    const map = new TextureLoader().load(
      plate(face, mask ? 'mask' : 'base'),
      (loaded) => {
        if (!live) return
        loaded.colorSpace = SRGBColorSpace
        loaded.anisotropy = 4
        setTexture(loaded)
        invalidate()
      },
      undefined,
      () => {
        if (live) tool.setFlat(true, true)
      },
    )
    return () => {
      live = false
      map.dispose()
    }
  }, [mask, face, invalidate, tool])
  useLayoutEffect(() => {
    const update = () => {
      mesh.current!.rotation.z = -rad * (mask ? tool.pose[face] : tool.pose.base * sign(face))
    }
    update()
    return tool.subscribe(update)
  }, [face, mask, tool])
  return (
    <group ref={mesh}>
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

function Assembly({ tool }: Props) {
  const root = useRef<Group>(null),
    pivot = useRef<Group>(null)
  const { size, invalidate, gl } = useThree()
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
              <Board tool={tool} face={face} mask={false} />
              <Board tool={tool} face={face} mask />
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

export default function Physical({ tool }: Props) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 1200], near: 1, far: 3000 }}
      frameloop="demand"
      dpr={[1.5, matchMedia('(pointer:coarse)').matches ? 1.5 : 2]}
      gl={{ antialias: true, alpha: true }}
      flat
    >
      <Assembly tool={tool} />
    </Canvas>
  )
}
