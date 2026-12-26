const scope = self.registration.scope
const prefix = 'chroma:' + scope + ':'
const cacheGeneration = prefix + 'v3:'
const key = cacheGeneration + version
const shell = new URL('index.html', scope).href
const assets = new Set(files.map((file) => new URL(file, scope).href))
const toolPaths = ['', 'image', 'contrast', 'vision', 'distribution', 'preview', 'theory']
  .flatMap((tool) => {
    const path = tool ? 'tools/' + tool : 'tools'
    return [new URL(path, scope).href, new URL(path + '/', scope).href]
  })

function usable(response) {
  return response?.ok && !response.redirected
}

function validAsset(url, response) {
  if (!usable(response)) return false
  const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (url.endsWith('.js')) return /^(?:text|application)\/(?:java|ecma)script$/.test(type)
  if (url.endsWith('.css')) return type === 'text/css'
  return type !== 'text/html'
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(key)
    const entries = await Promise.all([...assets].map(async (url) => {
      const response = await fetch(url, { cache: 'reload', redirect: 'error' })
      if (!validAsset(url, response)) {
        throw Error('Invalid offline asset: ' + url)
      }
      return [url, response]
    }))
    await Promise.all(entries.map(([url, response]) => cache.put(url, response)))
    // Use the HTML produced alongside these exact chunks, even if the origin
    // switches releases while a client is installing this worker.
    await cache.put(shell, new Response(shellHtml, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
    // Replace the legacy worker even if it has stranded a tab on an error page.
    // Later updates keep the normal waiting lifecycle.
    if (self.registration.active && (await caches.keys()).some((name) =>
      name.startsWith(prefix) && !name.startsWith(prefix + 'v2:') && !name.startsWith(cacheGeneration))) {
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
  if (!assets.has(url.href)) return
  event.respondWith(readCache(url.href).then((cached) => cached ?? fetch(request)))
})

async function readCache(url) {
  try {
    const cache = await caches.open(key)
    const response = await cache.match(url)
    if (url === shell ? usable(response) : validAsset(url, response)) return response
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
