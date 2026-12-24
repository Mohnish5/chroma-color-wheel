import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function openExports(page: Page) {
  await page.goto('/')
  if (await page.getByRole('button', { name: 'View', exact: true }).isVisible())
    await page.getByRole('button', { name: 'View', exact: true }).click()
  await page.getByRole('button', { name: 'Export and backup', exact: true }).click()
  return page.getByRole('dialog', { name: 'Export and backup' })
}

async function downloaded(page: Page, action: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent('download'), action()])
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) }
}

test('downloads canonical palettes in every format and rasterizes horizontal and vertical artwork', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const dialog = await openExports(page)
  const format = dialog.getByLabel('Palette format', { exact: true })
  const button = dialog.getByRole('button', { name: 'Download palette' })
  const get = async (value: string) => {
    await format.selectOption(value)
    return downloaded(page, () => button.click())
  }
  const json = await get('JSON')
  const original = JSON.parse(json.bytes.toString())
  const colors = original.palette.colors.map(({ hex }: { hex: string }) => hex)
  expect(json.name).toBe('chroma-mixes.json')
  expect(colors).toHaveLength(5)
  expect(colors[2]).toBe('#399454')

  const formats = [
    ['ASE', '.ase'], ['GPL', '.gpl'], ['CSS', '.css'], ['HEX', '-hex.txt'], ['RGB', '-rgb.txt'], ['HSL', '-hsl.txt'],
  ]
  for (const [value, extension] of formats) {
    const file = await get(value!)
    expect(file.name).toBe('chroma-mixes' + extension)
    if (value === 'ASE') {
      expect(file.bytes.toString('ascii', 0, 4)).toBe('ASEF')
      expect(file.bytes.readUInt32BE(8)).toBe(7)
    } else if (value === 'GPL') expect(file.bytes.toString()).toMatch(/^GIMP Palette\nName: Chroma Mixes\nColumns: 0\n/)
    else if (value === 'CSS') expect(file.bytes.toString()).toMatch(/--chroma-mixes-3-[\w-]+: #399454;/)
    else if (value === 'HEX') expect(file.bytes.toString().trim().split('\n')).toEqual(colors)
    else expect(file.bytes.toString().trim().split('\n')).toHaveLength(5)
  }
  const svg = await get('SVG')
  expect(await page.evaluate((markup) => {
    const xml = new DOMParser().parseFromString(markup, 'image/svg+xml')
    return { valid: !xml.querySelector('parsererror'), count: xml.querySelectorAll('g > rect').length, images: xml.querySelectorAll('image').length }
  }, svg.bytes.toString())).toEqual({ valid: true, count: 5, images: 0 })
  await format.selectOption('PNG')
  await dialog.getByLabel('Arrangement').selectOption('vertical')
  await dialog.getByLabel('Image resolution').selectOption('4096')
  const png = await downloaded(page, () => button.click())
  expect(png.bytes.readUInt32BE(20)).toBe(4096)
  expect(png.bytes.readUInt32BE(16)).toBeLessThan(4096)
  const pixel = await page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(bytes), (char) => char.charCodeAt(0))], { type: 'image/png' }))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d')!
    context.drawImage(bitmap, bitmap.width / 2, bitmap.height / 2 - 120, 1, 1, 0, 0, 1, 1)
    bitmap.close()
    return [...context.getImageData(0, 0, 1, 1).data]
  }, png.bytes.toString('base64'))
  expect(pixel).toEqual([57, 148, 84, 255])
  expect(await dialog.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(await dialog.evaluate((element) => element.clientWidth))
})

test('exports the aligned wheel as vector, flat PNG and a high-resolution 3D render', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const dialog = await openExports(page)
  await dialog.getByRole('button', { name: 'Close export and backup' }).click()
  await page.locator('canvas').first().waitFor()
  await page.getByRole('button', { name: 'Harmony', exact: true }).click()
  await page.getByRole('button', { name: 'Mask clockwise', exact: true }).click()
  await page.getByRole('button', { name: 'Export and backup', exact: true }).click()
  await dialog.getByLabel('Export task').selectOption('wheel')
  const button = dialog.getByRole('button', { name: 'Download wheel' })
  const svg = await downloaded(page, () => button.click())
  expect(svg.bytes.toString()).toContain('Chroma Harmony wheel · RYB')
  expect(svg.bytes.toString()).toContain('transform="rotate(30)"')
  expect(svg.bytes.toString()).toContain('<path')
  expect(svg.bytes.toString()).not.toContain('<image')
  await dialog.getByLabel('Wheel format').selectOption('Flat PNG')
  const flat = await downloaded(page, () => button.click())
  expect(flat.bytes.readUInt32BE(16)).toBe(2048)
  expect(flat.bytes.readUInt32BE(20)).toBe(2048)
  await dialog.getByLabel('Wheel format').selectOption('3D PNG')
  const physical = await downloaded(page, () => button.click())
  expect(physical.name).toBe('chroma-harmony-3d.png')
  expect(physical.bytes.readUInt32BE(16)).toBe(2048)
  expect(physical.bytes.readUInt32BE(20)).toBe(2048)
  expect(physical.bytes.equals(flat.bytes)).toBe(false)
  expect(physical.bytes.length).toBeGreaterThan(50_000)
})

test('imports a named palette, confirms library restoration and reopens offline with lazy tools', async ({ page, context }) => {
  const dialog = await openExports(page)
  await dialog.getByLabel('Export task').selectOption('library')
  const input = dialog.getByLabel('Import Chroma JSON')
  const palette = { name: 'Print studies', colors: [{ name: 'Ocean', hex: '#336699', locked: true }] }
  const choose = (document: unknown) => input.setInputFiles({
    name: 'chroma.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)),
  })
  await choose({ kind: 'chroma-palette', version: 1, palette })
  await expect(dialog.getByRole('status').filter({ hasText: 'Added Print studies' })).toBeVisible()
  const backup = await downloaded(page, () => dialog.getByRole('button', { name: 'Download library backup' }).click())
  const original = JSON.parse(backup.bytes.toString())
  expect(original.palettes).toEqual([palette])
  await choose({ ...original, palettes: [palette, { ...palette, colors: [{ name: 'Bad', hex: 'red' }] }] })
  await expect(dialog.getByRole('alert')).toContainText('six-digit HEX')
  await expect(dialog.getByRole('button', { name: 'Replace saved library' })).toBeHidden()
  await choose({ ...original, working: 0 })
  await dialog.getByRole('button', { name: 'Replace saved library' }).click()
  await expect(dialog.getByRole('status').filter({ hasText: 'Library restored' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest.display).toBe('standalone')
  for (const icon of manifest.icons) {
    const response = await page.request.get('/' + icon.src)
    expect(response.ok()).toBe(true)
    if (icon.type === 'image/svg+xml') {
      expect(await response.text()).toContain('viewBox="0 0 512 512"')
    } else {
      const image = await response.body()
      const [width, height] = icon.sizes.split('x').map(Number)
      expect(image.readUInt32BE(16)).toBe(width)
      expect(image.readUInt32BE(20)).toBe(height)
    }
  }
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Harmony', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Working saved palette' }).getByText('#336699')).toBeVisible()
  await page.getByRole('link', { name: 'Tools', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Contrast checker', exact: true })).toBeVisible()
  await page.goto('/tools/image')
  await expect(page.getByRole('img', { name: 'Pixel sampling preview of Studio still life' })).toBeVisible()
  await page.getByRole('link', { name: 'Wheel', exact: true }).click()
  await page.getByRole('button', { name: 'Open saved palettes' }).click()
  await page.getByRole('button', { name: 'Print studies', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Lock #336699', exact: true })).toHaveAttribute('aria-pressed', 'true')
})
