import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
export function CopyColor({ value, label, text }: { value: string; label: string; text?: string }) {
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState('')
  const timer = useRef(0)
  const button = useRef<HTMLButtonElement>(null)
  const popover = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (!fallback) return
    const panel = popover.current!
    const rect = button.current!.getBoundingClientRect()
    panel.style.left = Math.max(8, Math.min(rect.right - 280, innerWidth - 288)) + 'px'
    panel.style.top = (rect.bottom + 152 < innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - 148)) + 'px'
    panel.showPopover()
    input.current?.focus()
    input.current?.select()
  }, [fallback])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setFallback(value)
    }
  }

  return (
    <>
      <button ref={button} className={text ? 'copy-primary' : 'icon-button'} type="button"
        aria-label={label} data-tooltip={text ? undefined : label} data-copied={copied} onClick={() => void copy()}>
        <span className="copy-idle">{text || <Copy />}</span>
        <span className="copy-check" aria-hidden="true"><Check /></span>
      </button>
      <span className="visually-hidden" role="status">{copied ? label.replace('Copy', 'Copied') : ''}</span>
      {fallback && (
        <div ref={popover} popover="auto" className="copy-popover" onToggle={(event) => {
          if (event.newState === 'closed') {
            if (popover.current?.contains(document.activeElement) || document.activeElement === document.body)
              button.current?.focus()
            setFallback('')
          }
        }}>
          <p>Clipboard unavailable. Copy this text manually.</p>
          <textarea ref={input} rows={2} readOnly aria-label="Color values to copy" value={fallback} />
        </div>
      )}
    </>
  )
}
