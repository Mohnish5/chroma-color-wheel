import { chromium, expect, test } from '@playwright/test'

test.describe('loading recovery without an installed worker', () => {
  test.use({ serviceWorkers: 'block' })

  test('retries an unavailable entry script once and preserves preferences', async ({ page }) => {
    let entryRequests = 0
    await page.addInitScript(() => {
      localStorage.setItem('chroma-theme', 'light')
      localStorage.setItem('chroma-layout', '{broken json')
      localStorage.setItem('chroma-copy-format', 'RGB')
    })
    await page.route(/\/assets\/index-[\w-]+\.js$/, (route) =>
      ++entryRequests === 1 ? route.fulfill({ status: 404 }) : route.continue())
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Mixing', exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByLabel('Copy format', { exact: true })).toHaveValue('RGB')
    expect(entryRequests).toBe(2)
  })

  test('a persistent entry failure shows recovery instead of reloading forever', async ({ page }) => {
    let entryRequests = 0
    await page.route(/\/assets\/index-[\w-]+\.js$/, (route) => {
      entryRequests++
      return route.fulfill({ status: 404 })
    })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Chroma could not load' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reload Chroma' })).toBeVisible()
    expect(entryRequests).toBe(2)
  })

  test('a failed lazy import recovers the same Tools route', async ({ page }) => {
    let toolsRequests = 0
    await page.route(/\/assets\/ColorTools-[\w-]+\.js$/, (route) =>
      ++toolsRequests === 1 ? route.fulfill({ status: 404 }) : route.continue())
    await page.goto('/tools/contrast')
    await expect(page.getByRole('heading', { name: 'Contrast checker' })).toBeVisible()
    expect(new URL(page.url()).pathname).toBe('/tools/contrast')
    expect(toolsRequests).toBe(2)
  })

  test('starts when persistent preference storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage blocked', 'SecurityError') } })
    })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Mixing', exact: true })).toBeVisible()
  })
})

test('saved palettes and preferences survive a Chromium restart', async ({ baseURL }, testInfo) => {
  const path = testInfo.outputPath('profile')
  const open = () => chromium.launchPersistentContext(path, {
    channel: process.env.CHROMA_BROWSER,
    args: ['--enable-unsafe-swiftshader'],
    baseURL,
  })
  let browser = await open()
  try {
    let page = browser.pages()[0]!
    await page.goto('/')
    await page.getByRole('button', { name: 'Save current palette' }).click()
    await expect(page.getByRole('dialog').getByLabel('Palette name')).toHaveValue('Mixes')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Use light theme' }).click()
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await browser.close()
    browser = await open()
    page = browser.pages()[0]!
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await page.getByRole('button', { name: 'Open saved palettes' }).click()
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Mixes', exact: true })).toBeVisible()
  } finally {
    await browser.close()
  }
})
