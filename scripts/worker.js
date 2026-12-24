const scope = self.registration.scope
const prefix = 'chroma:' + scope + ':'
const key = prefix + version
const urls = files.map((file) => new URL(file, scope).href)
const shell = new URL('index.html', scope).href
const toolPaths = ['', 'image', 'contrast', 'vision', 'distribution', 'preview', 'theory']
  .flatMap((tool) => {
    const path = tool ? 'tools/' + tool : 'tools'
    return [new URL(path, scope).href, new URL(path + '/', scope).href]
  })

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(key).then((cache) =>
    cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))))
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
  const target = request.mode === 'navigate' && (url.href === scope || url.href === shell || toolPaths.includes(url.href))
    ? shell : urls.includes(url.href) ? url.href : undefined
  if (!target) return
  event.respondWith((async () => {
    const cache = await caches.open(key)
    return (await cache.match(target)) ?? fetch(request)
  })())
})
