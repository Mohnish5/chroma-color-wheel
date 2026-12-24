export const tools = [
  { id: 'image', title: 'Image colors', description: 'Sample a pixel or extract a palette from a photo.' },
  { id: 'contrast', title: 'Contrast checker', description: 'Check a text and background pair against WCAG contrast thresholds.' },
  { id: 'vision', title: 'Color vision simulation', description: 'See which colors become harder to tell apart.' },
  { id: 'distribution', title: 'Color distribution', description: 'Adjust how much space each color occupies.' },
  { id: 'preview', title: 'Design previews', description: 'Proof a palette across editorial, poster, identity and website layouts.' },
  { id: 'theory', title: 'Color theory', description: 'Explore how hue, lightness and neighboring colors change what you see.' },
] as const

export type ToolId = typeof tools[number]['id']
export type ToolRoute = ToolId | 'overview'

const base = import.meta.env.BASE_URL

export function routeHref(path: string) {
  return base + path.slice(1)
}

export function currentToolsRoute(): ToolRoute | undefined {
  const path = location.pathname.replace(/\/$/, '')
  if (path === routeHref('/tools')) return 'overview'
  return tools.find(({ id }) => path === routeHref('/tools/' + id))?.id
}

export function subscribeRoute(notify: () => void) {
  window.addEventListener('popstate', notify)
  return () => window.removeEventListener('popstate', notify)
}

export function navigate(path: string) {
  const url = routeHref(path)
  if (location.pathname === url) return
  history.pushState(null, '', url)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo(0, 0)
}
