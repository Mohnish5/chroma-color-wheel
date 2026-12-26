import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('migrates a redirected shell cache and uses network-first navigation', async ({ page, context }) => {
  const template = await readFile('scripts/worker.js', 'utf8')
  let legacy = true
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
      ` : 'const version = "test"; const files = ["index.html", "app.js"];\n' + template)
    } else if (path === '/index.html') {
      response.writeHead(307, { Location: '/' }).end()
    } else if (path === '/app.js') {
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
      expect.arrayContaining(['unrelated', 'chroma:' + root + '/:v2:test']),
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
    await expect(page).toHaveTitle('Cached shell')

    await page.evaluate(async () => {
      const cache = await caches.open('chroma:' + location.origin + '/:v2:test')
      await cache.delete('/index.html')
    })
    const unavailable = await page.reload()
    expect(unavailable?.status()).toBe(503)
    await expect(page.locator('body')).toContainText('Reconnect and reload.')
  } finally {
    await page.close()
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})
