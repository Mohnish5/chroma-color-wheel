import { expect, test } from '@playwright/test'

test('samples native image pixels, saves colors locally and sets a Harmony key', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Open color tools' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Color tools' })
  await expect(dialog).toBeVisible()
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2
    canvas.height = 1
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ff0000'
    context.fillRect(0, 0, 1, 1)
    context.fillStyle = '#2867b5'
    context.fillRect(1, 0, 1, 1)
    return canvas.toDataURL().split(',')[1]!
  })
  await dialog.getByLabel('Choose or drop an image').setInputFiles({
    name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('broken'),
  })
  await expect(dialog.getByRole('alert')).toContainText('could not be decoded')
  await dialog.getByLabel('Choose or drop an image').setInputFiles({
    name: 'sample.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
  })
  await dialog.getByLabel('Pixel x').fill('1')
  await dialog.getByRole('button', { name: 'Sample pixel' }).press('Enter')
  await expect(dialog.getByText('#2867b5 · rgb(40, 103, 181)')).toBeVisible()
  await dialog.getByRole('button', { name: 'Copy RGB from image' }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('rgb(40, 103, 181)')
  await dialog.getByRole('button', { name: 'Copy HEX from image' }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#2867b5')
  await dialog.getByRole('button', { name: 'Save selected color' }).click()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('chroma-palettes-v1')!))
  expect(saved[0].colors[0].hex).toBe('#2867b5')
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  await dialog.getByRole('button', { name: 'Use as harmony key' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('button', { name: 'Harmony', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Key color', { exact: true })).toHaveValue('8')
  await trigger.click()
  await dialog.getByRole('button', { name: 'Clear image' }).click()
  await expect(dialog.getByLabel('Choose or drop an image')).toBeFocused()
  const transfer = await page.evaluateHandle((data) => {
    const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0))
    const transfer = new DataTransfer()
    transfer.items.add(new File([bytes], 'dropped.png', { type: 'image/png' }))
    return transfer
  }, png)
  await dialog.locator('.tool-drop').dispatchEvent('drop', { dataTransfer: transfer })
  const preview = dialog.getByRole('img', { name: 'Pixel sampling preview of dropped.png' })
  const bounds = (await preview.boundingBox())!
  await preview.click({ position: { x: bounds.width * 0.75, y: bounds.height * 0.5 } })
  await expect(dialog.getByText('#2867b5 · rgb(40, 103, 181)')).toBeVisible()
})

test('checks contrast and operates the secondary previews from the desktop dialog', async ({ page }) => {
  page.setDefaultTimeout(8000)
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Open color tools' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Color tools' })
  await dialog.getByText('Contrast checker', { exact: true }).press('Enter')
  await dialog.getByLabel('Foreground color', { exact: true }).fill('#777777')
  await expect(dialog.getByLabel('Contrast ratio')).toHaveText('4.4781:1')
  await expect(dialog.getByRole('row').filter({ hasText: 'Normal' })).toContainText('Fail (4.5:1)')
  await dialog.getByRole('button', { name: /^Use #/ }).click()
  await expect(dialog.getByRole('row').filter({ hasText: 'Normal' })).toContainText('Pass (4.5:1)')
  await dialog.getByText('Color vision simulation', { exact: true }).click()
  await dialog.getByLabel('Simulation', { exact: true }).selectOption('Tritanopia')
  await expect(dialog.getByRole('columnheader', { name: 'Tritanopia approximation' })).toBeVisible()
  await dialog.getByText('60–30–10 composition', { exact: true }).click()
  await dialog.getByRole('slider', { name: /Dominant share/ }).press('End')
  await expect(dialog.getByRole('img', { name: /Dominant .*100%.*Secondary .*0%.*Accent .*0%/ })).toBeVisible()
  await dialog.getByRole('button', { name: 'Reset 60–30–10' }).click()
  await expect(dialog.getByRole('slider', { name: /Dominant share/ })).toHaveValue('60')
  await dialog.getByText('Design previews', { exact: true }).click()
  await dialog.getByLabel('Composition', { exact: true }).selectOption('Poster')
  await expect(dialog.getByRole('heading', { name: 'Pressure & paper' })).toBeVisible()
  await dialog.getByText('Color theory', { exact: true }).click()
  await dialog.getByLabel('Reference topic').selectOption('simultaneous')
  await expect(dialog.getByRole('img', { name: /Identical gray squares/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})
