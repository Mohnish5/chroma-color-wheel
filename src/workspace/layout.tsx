import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

const defaults = {
  controls: true, color: true, front: true, rear: true, saved: true,
  mixing: true, harmony: true, harmonyAdvanced: true, rotation: true, sample: true, values: true, context: true,
  formats: false, editor: false, shortcuts: false,
  imageTools: true, contrastTools: false, visionTools: false, distributionTools: false, designTools: false, theoryTools: false,
}
type Section = keyof typeof defaults

export function readLocal(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}

export function writeLocal(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage may be unavailable. */ }
}

export function useLayoutPreferences() {
  const [layout, setLayout] = useState(() => {
    const stored = readLocal('chroma-layout')
    const layout = { ...defaults }
    if (stored && typeof stored === 'object') {
      for (const key of Object.keys(defaults) as Section[]) {
        const value = (stored as Record<string, unknown>)[key]
        if (typeof value === 'boolean') layout[key] = value
      }
    }
    return layout
  })
  useEffect(() => writeLocal('chroma-layout', layout), [layout])
  return {
    layout,
    setOpen: (key: Section, open: boolean) => setLayout((current) =>
      current[key] === open ? current : { ...current, [key]: open }),
    reset: () => setLayout({ ...defaults }),
  }
}

export const LayoutPreferences = createContext<ReturnType<typeof useLayoutPreferences>>(null!)

export function Disclosure({ section, label, className, children, onOpen }: {
  section: Section
  label: string
  className?: string
  children: ReactNode
  onOpen?: () => void
}) {
  const { layout, setOpen } = useContext(LayoutPreferences)
  return (
    <details className={['disclosure', className].filter(Boolean).join(' ')} open={layout[section]}>
      <summary onClick={(event) => {
        event.preventDefault()
        if (!layout[section]) onOpen?.()
        setOpen(section, !layout[section])
      }}><ChevronDown />{label}</summary>
      {children}
    </details>
  )
}
