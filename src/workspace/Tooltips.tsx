import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export function Tooltips() {
  const [anchor, setAnchor] = useState<HTMLElement>()
  useEffect(() => {
    const find = (target: EventTarget | null) =>
      target instanceof Element ? target.closest<HTMLElement>('[data-tooltip]:not(:disabled)') ?? undefined : undefined
    let touchTarget: HTMLElement | undefined
    const focus = (event: FocusEvent) => {
      const button = find(event.target)
      setAnchor(button === touchTarget ? undefined : button)
      touchTarget = undefined
    }
    const hide = () => setAnchor(undefined)
    const pointer = (event: PointerEvent) => {
      touchTarget = event.pointerType === 'mouse' ? undefined : find(event.target)
      if (event.pointerType !== 'mouse') return hide()
      setAnchor(find(event.target) ?? find(document.querySelector(':focus-visible')))
    }
    const escape = (event: KeyboardEvent) => {
      touchTarget = undefined
      if (event.key === 'Escape') hide()
    }
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', hide)
    document.addEventListener('pointerover', pointer)
    document.addEventListener('keydown', escape)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', hide)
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
  const tooltip = (
    <div className="icon-tooltip" aria-hidden="true" style={{
      width, left: x, ...(above ? { bottom: innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
    }}>
      <span>{anchor.dataset.tooltip}</span>
    </div>
  )
  const layer = anchor.closest(':popover-open, dialog[open]')
  return layer ? createPortal(tooltip, layer) : tooltip
}
