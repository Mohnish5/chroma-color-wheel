import { expect, test, type Page } from '@playwright/test'

const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

async function setup(page: Page, flat = false) {
  await page.goto('/')
  if (!flat) {
    await expect(page.locator('canvas')).toBeVisible()
    await page.waitForTimeout(1000)
  }
  const bounds = async () => (await page.locator('.viewport').boundingBox())!
  let box = await bounds()
  function at(angle: number, r = 40): [number, number] {
    const a = (angle * Math.PI) / 180,
      radius = (r * box.width * 0.91) / 200
    return [
      box.x + box.width / 2 + Math.sin(a) * radius,
      box.y + box.height / 2 - Math.cos(a) * radius * Math.cos((4 * Math.PI) / 180),
    ]
  }
  async function drag(angles: number[], r = 40) {
    box = await bounds()
    await page.mouse.move(...at(angles[0]!, r))
    await page.mouse.down()
    for (const a of angles.slice(1)) await page.mouse.move(...at(a, r))
    await page.mouse.up()
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const angles = page.locator('.stepper output')
  const flip = async () => {
    const side = await button('Mixing').getAttribute('aria-pressed') === 'true' ? 'Harmony' : 'Mixing'
    await button(side).click()
    await expect(button('Mask clockwise')).toBeEnabled()
    box = await bounds()
  }
  return { at, drag, angles, flip, button, select: page.getByLabel('Exposed color') }
}

test('physical stack, drag across north, independent faces, rim, reset and selection', async ({
  page,
}) => {
  const { at, drag, angles, flip, button, select } = await setup(page)
  for (let i = 0; i < 12; i++) {
    await page.mouse.click(...at(30 * i, 93))
    await expect(select).toHaveValue('front-hue-' + i)
  }
  await page.mouse.click(...at(0, 50))
  await expect(select).toHaveValue('front/0/2/0')
  await page.mouse.click(...at(0, 61))
  await expect(select).toHaveValue('front/0/2/0')
  await page.mouse.click(...at(247.5, 65))
  await expect(select).toHaveValue('value-0')
  await drag([340, 350, 359, 1, 13, 20])
  await expect(angles).toHaveText(['30°', '0°'])
  await expect(select).toHaveValue('value-0')
  await page.mouse.click(...at(30, 50))
  await expect(select).toHaveValue('front/0/2/1')
  await flip()
  await page.mouse.click(...at(0, 63))
  await expect(select).toHaveValue('rear/0/1/0')
  await drag([20, 10, 1, 359, 330, 310], 22)
  await expect(angles).toHaveText(['300°', '0°'])
  await flip()
  await expect(angles).toHaveText(['30°', '0°'])
  await flip()
  await expect(angles).toHaveText(['300°', '0°'])
  await drag([80, 90, 120], 93)
  await expect(angles).toHaveText(['300°', '30°'])
  for (let i = 0; i < 5; i++) await button('Zoom in').click()
  await expect(button('Zoom in')).toBeDisabled()
  await button('Tilt').click()
  await drag([0, 20, 70])
  await button('Reset view').click()
  await expect(angles).toHaveText(['300°', '30°'])
  await flip()
  await expect(angles).toHaveText(['30°', '330°'])
  await page
    .locator('canvas')
    .evaluate((c) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('.flat')).toBeVisible()
  await expect(angles).toHaveText(['30°', '330°'])
  await flip()
  await expect(angles).toHaveText(['300°', '30°'])
})

test('no WebGL, precise unsnapped angle, cancellation and keyboard', async ({ page }) => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(context, this, [type, ...args])
      },
    })
  })
  const { angles, at, drag, button, flip } = await setup(page, true)
  await expect(page.locator('.flat')).toBeVisible()
  await page.getByLabel('Snap to 30°').uncheck()
  await drag([250, 277], 50)
  await expect(angles.first()).toHaveText('27°')
  await drag([277, 260, 250], 50)
  await expect(angles.first()).toHaveText('0°')
  await drag([250, 260, 277], 50)
  await expect(angles.first()).toHaveText('27°')
  await page.mouse.move(...at(250))
  await page.mouse.down()
  await page.mouse.move(...at(300), { steps: 6 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(angles.first()).toHaveText('27°')
  await button('Mask clockwise').press('Shift+ArrowLeft')
  await expect(angles.first()).toHaveText('26°')
  await page.getByLabel('Snap to 30°').press('Space')
  await expect(angles.first()).toHaveText('30°')
  await flip()
  await button('Rim clockwise').press('Enter')
  await expect(angles).toHaveText(['0°', '30°'])
})

test('wheel renders on demand and pauses rendering while hidden', async ({ page }) => {
  await page.addInitScript(() => {
    let frames = 0
    const original = WebGL2RenderingContext.prototype.clear
    WebGL2RenderingContext.prototype.clear = function (mask: number) {
      frames++
      original.call(this, mask)
    }
    Object.defineProperty(window, 'chromaFrames', { get: () => frames })
  })
  const { button, angles } = await setup(page)
  const frames = () => page.evaluate(() => Reflect.get(window, 'chromaFrames') as number)
  const visibility = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  const idle = await frames()
  expect(idle).toBeGreaterThan(0)
  await page.waitForTimeout(200)
  expect(await frames()).toBe(idle)
  await visibility(true)
  await button('Mask clockwise').press('Enter')
  await expect(angles.first()).toHaveText('30°')
  await page.waitForTimeout(200)
  expect(await frames()).toBe(idle)
  await visibility(false)
  await expect.poll(frames).toBeGreaterThan(idle)
})

test('touch, reduced motion and responsive layouts', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  try {
    const { at, angles, select, flip } = await setup(page)
    await page.touchscreen.tap(...at(0, 92))
    await expect(select).toHaveValue('front-hue-0')
    const cdp = await page.context().newCDPSession(page)
    for (const [i, a] of [235, 250, 265, 280, 295].entries()) {
      const [x, y] = at(a, 51)
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x, y }],
      })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(angles.first()).toHaveText(/^(30|60)°$/)
    await expect(select).toHaveValue('front-hue-0')
    await flip()
    for (const [width, height] of [
      [320, 568],
      [768, 1024],
      [1024, 768],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(250)
      expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBeTruthy()
      const box = (await page.locator('.viewport').boundingBox())!
      expect(box.width * 0.91).toBeLessThanOrEqual(width)
      expect(box.width * 0.91).toBeGreaterThan(Math.min(width, height) * 0.65)
    }
  } finally {
    await page.close()
  }
})

test('interrupted flip, interrupted snap and keyboard flip', async ({ page }) => {
  await page.addInitScript(() => {
    const play = Animation.prototype.play
    Animation.prototype.play = function () {
      this.playbackRate = 0.1
      play.call(this)
    }
  })
  const { angles, button, drag } = await setup(page)
  await drag([220, 230, 242], 52)
  await button('Harmony').click()
  await page.waitForTimeout(750)
  await expect(button('Mask clockwise')).toBeDisabled()
  await button('Mixing').click()
  await expect(button('Mask clockwise')).toBeEnabled()
  await expect(angles.first()).toHaveText('30°')
  await button('Harmony').press('Enter')
  expect(await button('Mask clockwise').isEnabled()).toBeTruthy()
  await expect(button('Harmony')).toHaveAttribute('aria-pressed', 'true')
})

test('tilted pen drag, multiple turns, pointer capture and cancellation', async ({ page }) => {
  const { button, angles } = await setup(page)
  await button('Tilt').click()
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
  await button('Tilt').click()
  const box = (await page.locator('.viewport').boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  const pen = async (
    type: 'mousePressed' | 'mouseMoved' | 'mouseReleased',
    degrees: number,
    r = 50,
  ) => {
    const rad = Math.PI / 180,
      pitch = 4 * rad,
      yaw = 25 * rad
    const u = r * Math.sin(degrees * rad),
      v = r * Math.cos(degrees * rad)
    const x = u * Math.cos(yaw) + 0.72 * Math.sin(yaw)
    const y = v * Math.cos(pitch) + Math.sin(pitch) * (u * Math.sin(yaw) - 0.72 * Math.cos(yaw))
    await cdp.send('Input.dispatchMouseEvent', {
      type,
      pointerType: 'pen',
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      x: box.x + box.width * (0.5 + (x * 0.91) / 200),
      y: box.y + box.height * (0.5 - (y * 0.91) / 200),
    })
  }
  await pen('mousePressed', 240)
  await pen('mouseMoved', 250)
  for (let i = 1; i <= 25; i++) await pen('mouseMoved', 250 + i * 30, i === 5 ? 120 : 50)
  await pen('mouseReleased', 1000)
  await expect(angles).toHaveText(['30°', '0°'])
  await pen('mousePressed', 240)
  await pen('mouseMoved', 250)
  await pen('mouseMoved', 310)
  await page.locator('.handle').evaluate((el) => {
    for (let pointerId = 1; pointerId <= 20; pointerId++) {
      if (el.hasPointerCapture(pointerId)) {
        el.dispatchEvent(new PointerEvent('pointercancel', { pointerId, bubbles: true }))
        return
      }
    }
    throw Error('Missing pen capture')
  })
  await pen('mouseReleased', 310)
  await expect(angles).toHaveText(['30°', '0°'])
})

test('five rendered mixing windows match their selected results and preserve settings', async ({
  page,
}) => {
  const { at, angles, button, drag, flip, select } = await setup(page)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  const ratio = page.getByRole('slider', { name: 'Added color' })
  const model = page.getByLabel('Mixing model')
  const result = page.locator('.mix-code code').first()
  const offsets = [-60, -30, 0, 30, 60]
  const radii = [70, 60, 50, 40, 30]

  async function verifyWindows(mask: number, baseIndices: number[]) {
    const image = (await page.screenshot()).toString('base64')
    for (const [i, offset] of offsets.entries()) {
      const [x, y] = at(mask + offset, radii[i])
      await page.mouse.click(x, y)
      await expect(select).toHaveValue(['front', offset, i, baseIndices[i]].join('/'))
      const expected = (await result.textContent())!
        .slice(1)
        .match(/../g)!
        .map((byte) => parseInt(byte, 16))
      const actual = await page.evaluate(
        async ({ image, x, y }) => {
          const source = new Image()
          source.src = 'data:image/png;base64,' + image
          await source.decode()
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 1
          const context = canvas.getContext('2d')!
          context.drawImage(source, Math.floor(x), Math.floor(y), 1, 1, 0, 0, 1, 1)
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
        },
        { image, x, y },
      )
      expect(
        actual.every((channel, j) => Math.abs(channel - expected[j]!) <= 3),
        'window ' + i + ' rendered ' + actual + ' with semantic value ' + expected,
      ).toBeTruthy()
    }
  }

  await verifyWindows(0, [10, 11, 0, 1, 2])
  await page.mouse.click(...at(0, 50))
  await expect(result).toHaveText('#399454')
  await button('Copy result HEX').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('#399454')
  await button('Copy result RGB').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('rgb(57, 148, 84)')

  await drag([225, 235, 265], 48)
  await expect(angles.first()).toHaveText('30°')
  await verifyWindows(30, [11, 0, 1, 2, 3])
  await ratio.press('Home')
  await expect(result).toHaveText('#ef4927')
  await verifyWindows(30, [11, 0, 1, 2, 3])
  await ratio.press('End')
  await expect(result).toHaveText('#000000')
  await page.mouse.click(...at(60, 40))
  await expect(result).toHaveText('#ffffff')
  await ratio.press('Home')
  for (let i = 0; i < 25; i++) await ratio.press('ArrowRight')
  await model.selectOption('additive')
  await verifyWindows(30, [11, 0, 1, 2, 3])
  await model.selectOption('pigment')
  await verifyWindows(30, [11, 0, 1, 2, 3])
  const pigment = await result.textContent()
  await button('Show flat wheel').click()
  await expect(page.locator('.flat img').first()).toBeVisible()
  await page
    .locator('.flat img')
    .first()
    .evaluate((image) => (image as HTMLImageElement).decode())
  await verifyWindows(30, [11, 0, 1, 2, 3])
  await flip()
  await flip()
  await expect(model).toHaveValue('pigment')
  await expect(ratio).toHaveValue('25')
  await expect(result).toHaveText(pigment!)
})

test('front inspector and copy feedback fit a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 670 })
  const { at, button } = await setup(page)
  await page.mouse.click(...at(0, 50))
  await expect(page.locator('.mix-code code').first()).toHaveText('#399454')
  await expect(button('Copy HEX')).toBeVisible()
  await page.getByRole('tab', { name: 'Color' }).click()
  await button('Copy result RGB').scrollIntoViewIfNeeded()
  await expect(button('Copy result RGB')).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('rear harmony aligns the key, variations and clipboard across views', async ({ page }) => {
  const { at, drag, button, flip, select, angles } = await setup(page)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByLabel('Mixing model').selectOption('pigment')
  await page.getByRole('slider', { name: 'Added color' }).press('End')
  await flip()
  const relationship = page.getByLabel('Relationship', { exact: true })
  const key = page.getByLabel('Key color', { exact: true })
  const palette = page.locator('.harmony-palette li code')
  await relationship.selectOption('complementary')
  await expect(palette).toHaveText(['#ffd329', '#753f9a'])
  const saved = process.env.CHROMA_SCREENSHOTS
  async function shot(name: string) {
    if (!saved) return
    await page.waitForTimeout(250)
    await page.locator('.controls').evaluate((el) => (el.scrollTop = 0))
    await page.screenshot({ path: saved + '/phase4-' + name + '.png' })
  }
  await shot('complementary')
  // A previously open 120° window is covered in focused complementary mode.
  await page.mouse.click(...at(120, 75))
  await expect(select).toHaveValue('')
  for (const [row, radius] of [75, 63, 51, 39].entries()) {
    await page.mouse.click(...at(0, radius))
    await expect(select).toHaveValue('rear/0/' + row + '/0')
    const codes = page.locator('.harmony-selection code')
    const expected = (await codes.first().textContent())!
      .slice(1)
      .match(/../g)!
      .map((byte) => parseInt(byte, 16))
    const [x, y] = at(0, radius)
    await page.waitForTimeout(100)
    const image = (
      await page.screenshot({ clip: { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 } })
    ).toString('base64')
    const rendered = await page.evaluate(async (image) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + image
      await img.decode()
      const c = document.createElement('canvas')
      c.width = c.height = 1
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }, image)
    expect(rendered.every((channel, i) => Math.abs(channel - expected[i]!) <= 3)).toBe(true)
    for (const [index, format] of ['HEX', 'RGB', 'HSL'].entries()) {
      await button('Copy selected ' + format).click()
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        await codes.nth(index).textContent(),
      )
    }
  }
  // Read the new palette before the pointer is released.
  await page.mouse.move(...at(30, 25))
  await page.mouse.down()
  await page.mouse.move(...at(66, 25), { steps: 10 })
  await expect(key).toHaveValue('1')
  await expect(palette).toHaveText(['#ffa126', '#514da9'])
  await page.mouse.up()
  await expect(angles.first()).toHaveText('30°')
  await drag([320, 305, 288, 270], 24)
  await expect(angles.first()).toHaveText('330°')
  await key.selectOption('4')
  await expect(angles.first()).toHaveText('120°')
  await expect(palette).toHaveText(['#d82e3d', '#399454'])
  await key.selectOption('0')
  await relationship.selectOption('triadic')
  await expect(palette).toHaveText(['#ffd329', '#d82e3d', '#2867b5'])
  await shot('triadic')
  await relationship.selectOption('tetradic')
  await expect(palette).toHaveCount(4)
  await shot('tetradic')
  await page.getByLabel('Pair spacing').selectOption('3')
  await expect(palette).toHaveText(['#ffd329', '#ef4927', '#753f9a', '#138d98'])
  for (const [kind, count] of [
    ['analogous', 3],
    ['split', 3],
    ['square', 4],
    ['doubleSplit', 4],
    ['monochromatic', 4],
  ] as const) {
    await relationship.selectOption(kind)
    await expect(palette).toHaveCount(count)
  }
  await relationship.selectOption('analogous')
  await page.getByLabel('Number of colors').selectOption('5')
  await expect(palette).toHaveCount(5)
  await relationship.selectOption('custom')
  await button('Add offset').click()
  await expect(palette).toHaveCount(4)
  await page.getByLabel('Offset 3', { exact: true }).selectOption('6')
  await button('Remove offset 3').click()
  await expect(palette).toHaveCount(3)
  await relationship.selectOption('complementary')
  await page.getByLabel('Color model', { exact: true }).selectOption('rgb')
  await expect(palette).toHaveText(['#ff0000', '#00ffff'])
  await page.getByLabel('Palette variation').selectOption('3')
  await page.getByRole('slider', { name: 'Variation strength' }).press('Home')
  await expect(palette).toHaveText(['#ff0000', '#00ffff'])
  await page.getByLabel('Copy format').selectOption('HSL')
  await button('Copy palette').click()
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboard.split(/\r?\n/)).toEqual(['hsl(0 100% 50%)', 'hsl(180 100% 50%)'])
  await button('Copy Cyan · Shade HSL').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('hsl(180 100% 50%)')
  await page.getByLabel('Diagram', { exact: true }).selectOption('reference')
  await button('Show flat wheel').click()
  await expect(page.locator('.flat img').first()).toBeVisible()
  await page.mouse.click(...at(180, 39))
  await expect(select).toHaveValue('rear-rgb/180/3/6')
  await expect(page.locator('.harmony-selection code').first()).toHaveText('#00ffff')
  await flip()
  await expect(page.getByLabel('Mixing model')).toHaveValue('pigment')
  await expect(page.getByRole('slider', { name: 'Added color' })).toHaveValue('100')
  await page.mouse.click(...at(0, 50))
  await expect(page.locator('.mix-code code').first()).toHaveText('#2867b5')
  await flip()
  await expect(page.getByLabel('Color model', { exact: true })).toHaveValue('rgb')
  await expect(page.getByLabel('Diagram', { exact: true })).toHaveValue('reference')
  await expect(page.getByLabel('Copy format')).toHaveValue('HSL')
  await expect(select).toHaveValue('rear-rgb/180/3/6')
})

test('rear controls reflow on narrow mobile and tablet and support clipboard denial', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 })
  const { flip, button } = await setup(page)
  await flip()
  await page.getByLabel('Key color', { exact: true }).selectOption('8')
  await page.getByLabel('Relationship', { exact: true }).selectOption('complementary')
  await expect(page.locator('.harmony-palette li code')).toHaveText(['#2867b5', '#f77820'])
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: () => Promise.reject(new Error('Denial test')),
    }),
  )
  await button('Copy palette').click()
  await expect(page.getByRole('textbox', { name: 'Color values to copy' })).toHaveValue(
    '#2867b5\n#f77820',
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.setViewportSize({ width: 768, height: 1024 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768)
})

test('advanced inspector values, validated preview, shortcuts and saved preferences', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { button, select } = await setup(page)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await select.selectOption('front/0/2/0')
  await expect(page.locator('.mix-code code').first()).toHaveText('#399454')
  await page.getByText('More formats', { exact: true }).click()
  await expect(page.locator('.mix-code code').nth(3)).toHaveText(/^hsv\(/)
  await expect(page.locator('.mix-code code').nth(4)).toHaveText(/^oklch\(/)
  await expect(page.locator('.mix-code code').nth(5)).toHaveText(/^lab\(/)
  await expect(page.locator('.mix-code code').nth(6)).toHaveText(/^cmyk\(/)
  await button('Copy result CIELAB').focus()
  await expect(page.locator('.icon-tooltip')).toHaveText('Copy result CIELAB')
  await button('Copy result CIELAB').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^lab\(/)
  await expect(button('Copy result CIELAB')).toHaveAttribute('data-copied', 'true')
  await page.getByText('Edit color', { exact: true }).click()
  const editable = page.getByLabel('HEX value', { exact: true })
  await editable.fill('#12345678')
  await button('Apply preview').click()
  await expect(editable).toHaveAttribute('aria-invalid', 'true')
  await expect(editable).toBeFocused()
  await expect(editable).toHaveAccessibleDescription(/Enter a three- or six-digit HEX color/)
  await editable.fill('#369')
  await editable.press('Enter')
  await expect(page.locator('.mix-code code').first()).toHaveText('#336699')
  await expect(page.locator('.harmony-palette li code').nth(2)).toHaveText('#399454')
  await button('Restore').click()
  await expect(page.locator('.mix-code code').first()).toHaveText('#399454')
  await page.getByRole('slider', { name: 'Added color' }).press('ArrowRight')
  await expect(button('Copy result OKLCH')).toBeVisible()
  await page.getByLabel('Copy format').selectOption('OKLCH')
  await button('Copy palette').click()
  const values = (await page.evaluate(() => navigator.clipboard.readText())).split(/\r?\n/)
  expect(values).toHaveLength(5)
  expect(values.every((value) => value.startsWith('oklch('))).toBe(true)
  await expect(button('Copy palette')).toHaveAttribute('data-copied', 'true')
  await page.getByLabel('Copy format').selectOption('RGB')
  await expect(button('Copy palette')).toHaveAttribute('data-copied', 'false')
  await page.getByLabel('Copy format').selectOption('OKLCH')
  await page.keyboard.press('Alt+Shift+h')
  await expect(button('Harmony')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Alt+Shift+s')
  await expect(page.getByLabel('Snap to 30°')).not.toBeChecked()
  await button('Use light theme').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.getByLabel('Copy format')).toHaveValue('OKLCH')
  await expect(page.getByLabel('Snap to 30°')).not.toBeChecked()
})

test('phone color editor and harmony palette stay operable at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { flip, button } = await setup(page)
  await button('View').click()
  await button('Zoom in').focus()
  await expect(page.locator('#view-commands .icon-tooltip')).toHaveText('Zoom in')
  await page.keyboard.press('Escape')
  await flip()
  const swatches = page.locator('.swatch-pick')
  await swatches.first().focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(swatches.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Copy HEX')).toBeVisible()
  await page.getByRole('tab', { name: 'Color' }).click()
  await page.getByText('Edit color', { exact: true }).click()
  await page.getByLabel('Edit format').selectOption('HSV')
  await page.getByLabel('HSV value', { exact: true }).fill('hsv(120 100% 100%)')
  await button('Apply preview').click()
  await expect(page.locator('.mix-code code').first()).toHaveText('#00ff00')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('wheel picks reveal whole swatches and the active copy action without moving the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { at, button, flip } = await setup(page)
  const cells = page.locator('.palette-cell')
  await expect(cells.nth(2)).toBeInViewport({ ratio: 0.99 })
  await page.mouse.click(...at(60, 30))
  await expect(cells.last()).toHaveAttribute('data-selected', 'true')
  await expect(cells.last()).toBeInViewport({ ratio: 0.99 })
  await expect(cells.nth(3)).toBeInViewport({ ratio: 0.99 })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await button('Previous swatches').click()
  await expect(cells.nth(2)).toBeInViewport({ ratio: 0.99 })
  await cells.nth(2).locator('.swatch-pick').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Tab')
  await expect(cells.nth(3).locator('.icon-button')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button('Next swatches')).toBeFocused()
  await page.setViewportSize({ width: 1024, height: 768 })
  await flip()
  await page.getByLabel('Relationship', { exact: true }).selectOption('analogous')
  await page.getByLabel('Number of colors').selectOption('5')
  await expect(cells.last()).toBeInViewport({ ratio: 0.99 })
  await expect(button('Rim clockwise')).toBeInViewport({ ratio: 0.99 })
})
