import type { ComponentProps } from 'react'
import { navigate, routeHref } from './routes'

export function ToolLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  return <a {...props} href={routeHref(href)} onClick={(event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(href)
  }} />
}
