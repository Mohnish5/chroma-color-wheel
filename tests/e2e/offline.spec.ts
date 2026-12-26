import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('migrates a redirected shell cache and uses network-first navigation', async ({ page, context }) => {
  const template = await readFile('scripts/worker.js', 'utf8')
  let legacy = true
  let version = 'a'
  let title = 'Cached shell'
  const server = createServer((request, response) => {
    const path = request.url
    if (path === '/sw.js') {
      response.setHeader('Content-Type', 'text/javascript')
      response.end(legacy ? `
        self.addEventListener('install', event => event.waitUntil((async () => {
          const cache = await caches.open('chroma:' + self.registration.scope + ':old')
          await cache.add('/index.html')
          await caches.open('unrelated')
        })()))
        self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
        self.addEventListener('fetch', event => {
          if (event.request.mode === 'navigate') event.respondWith(caches.match('/index.html'))
        })
      ` : `const version = "${version}"; const files = ["app-${version}.js"]; const shellHtml = "<title>Cached ${version}</title>";\n` + template)
    } else if (path === '/index.html') {
      response.writeHead(307, { Location: '/' }).end()
    } else if (path === '/app-' + version + '.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript' }).end('/* fixture */')
    } else {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end('<!doctype html><title>' + title + '</title>')
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Missing test server address')
  const root = 'http://127.0.0.1:' + address.port

  try {
    await page.goto(root)
    await page.evaluate(() => {
      localStorage.setItem('chroma-palettes-v1', '[{"id":"saved","name":"Studio","colors":[]}]')
    })
    await page.evaluate(() => navigator.serviceWorker.register('/sw.js'))
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    const oldKey = 'chroma:' + root + '/:old'
    expect(await page.evaluate(async (key) => {
      const cache = await caches.open(key)
      return (await cache.match('/index.html'))?.redirected
    }, oldKey)).toBe(true)

    legacy = false
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    })
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(
      expect.arrayContaining(['unrelated', 'chroma:' + root + '/:v3:a']),
    )
    await expect.poll(() => page.evaluate((key) => caches.has(key), oldKey)).toBe(false)

    title = 'Live response'
    await page.goto(root + '/index.html')
    await expect(page).toHaveURL(root + '/')
    await expect(page).toHaveTitle('Live response')
    await page.goto(root + '/tools/image')
    await expect(page).toHaveTitle('Live response')
    await context.setOffline(true)
    await page.reload()
    await expect(page).toHaveTitle('Cached a')

    // A subsequent build waits while the old page uses its own offline bundle.
    version = 'b'
    await context.setOffline(false)
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update())
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(true)
    await context.setOffline(true)
    await page.reload()
    await expect(page).toHaveTitle('Cached a')
    expect(await page.evaluate(async () => (await fetch('/app-a.js')).ok)).toBe(true)
    await page.close()

    const returning = await context.newPage()
    await context.setOffline(false)
    await returning.goto(root)
    await expect.poll(() => returning.evaluate(async () => !(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(true)
    await expect.poll(() => returning.evaluate(() => caches.has('chroma:' + location.origin + '/:v3:a'))).toBe(false)
    await context.setOffline(true)
    await returning.reload()
    await expect(returning).toHaveTitle('Cached b')
    expect(await returning.evaluate(async () => (await fetch('/app-b.js')).ok)).toBe(true)
    expect(await returning.evaluate(() => localStorage.getItem('chroma-palettes-v1'))).toContain('Studio')

    await returning.evaluate(async () => {
      const cache = await caches.open('chroma:' + location.origin + '/:v3:b')
      await cache.delete('/index.html')
    })
    const unavailable = await returning.reload()
    expect(unavailable?.status()).toBe(503)
    await expect(returning.locator('body')).toContainText('Reconnect and reload.')
    await returning.close()
  } finally {
    await page.close()
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})
