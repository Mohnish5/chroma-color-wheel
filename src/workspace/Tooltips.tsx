import { useEffect, useState } from 'react'

export function Tooltips() {
  const [anchor, setAnchor] = useState<HTMLElement>()
  useEffect(() => {
    const find = (target: EventTarget | null) =>
      target instanceof Element ? target.closest<HTMLElement>('[data-tooltip]:not(:disabled)') ?? undefined : undefined
    const focus = (event: FocusEvent) => setAnchor(find(event.target))
    const pointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      setAnchor(find(event.target) ?? find(document.activeElement))
    }
    const hide = () => setAnchor(undefined)
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') hide() }
    document.addEventListener('focusin', focus)
    document.addEventListener('pointerover', pointer)
    document.addEventListener('keydown', escape)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('focusin', focus)
      document.removeEventListener('pointerover', pointer)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [])
  if (!anchor?.isConnected || !anchor.getClientRects().length) return null
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(innerWidth - 16, 224)
  const x = Math.min(innerWidth - width - 8, Math.max(8, rect.left + rect.width / 2 - width / 2))
  const above = rect.bottom + 64 > innerHeight
  return (
    <div className="icon-tooltip" aria-hidden="true" style={{
      width, left: x, ...(above ? { bottom: innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
    }}>
      <span>{anchor.dataset.tooltip}</span>
    </div>
  )
}
