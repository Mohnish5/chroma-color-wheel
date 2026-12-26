const scope = self.registration.scope
const prefix = 'chroma:' + scope + ':'
const cacheGeneration = prefix + 'v2:'
const key = cacheGeneration + version
// Cloudflare can redirect /index.html to the directory URL.
const shell = new URL('index.html', scope).href
const assets = new Map(files.map((file) => {
  const url = new URL(file, scope).href
  return [url, url === shell ? scope : url]
}))
const toolPaths = ['', 'image', 'contrast', 'vision', 'distribution', 'preview', 'theory']
  .flatMap((tool) => {
    const path = tool ? 'tools/' + tool : 'tools'
    return [new URL(path, scope).href, new URL(path + '/', scope).href]
  })

function usable(response) {
  return response?.ok && !response.redirected
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(key)
    const entries = await Promise.all([...assets].map(async ([target, source]) => {
      const response = await fetch(source, { cache: 'reload', redirect: 'error' })
      const html = /^text\/html\b/i.test(response.headers.get('content-type') ?? '')
      if (!usable(response) || html !== (target === shell)) {
        throw Error('Invalid offline asset: ' + target)
      }
      return [target, response]
    }))
    await Promise.all(entries.map(([target, response]) => cache.put(target, response)))
    // Replace the legacy worker even if it has stranded a tab on an error page.
    // Later updates keep the normal waiting lifecycle.
    if (self.registration.active && (await caches.keys()).some((name) =>
      name.startsWith(prefix) && !name.startsWith(cacheGeneration))) {
      await self.skipWaiting()
    }
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((name) => name.startsWith(prefix) && name !== key)
      .map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  if (request.mode === 'navigate') {
    if (url.href === scope || url.href === shell || toolPaths.includes(url.href)) {
      event.respondWith(navigate(request))
    }
    return
  }
  if (!assets.has(url.href) || url.href === shell) return
  event.respondWith(readCache(url.href).then((cached) => cached ?? fetch(request)))
})

async function readCache(url) {
  try {
    const cache = await caches.open(key)
    const response = await cache.match(url)
    if (usable(response)) return response
  } catch {
    // Storage errors should behave like cache misses.
  }
}

async function navigate(request) {
  try {
    // Preserve the original request's redirect handling and HTTP responses.
    return await fetch(request, { cache: 'no-cache' })
  } catch {
    return (await readCache(shell)) ?? new Response(
      'Chroma is offline and the app has not been cached yet. Reconnect and reload.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    )
  }
}
