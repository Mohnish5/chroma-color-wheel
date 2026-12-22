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
  const box = (await page.locator('.viewport').boundingBox())!
  function at(angle: number, r = 40): [number, number] {
    const a = (angle * Math.PI) / 180,
      radius = (r * box.width * 0.91) / 200
    return [
      box.x + box.width / 2 + Math.sin(a) * radius,
      box.y + box.height / 2 - Math.cos(a) * radius * Math.cos((4 * Math.PI) / 180),
    ]
  }
  async function drag(angles: number[], r = 40) {
    await page.mouse.move(...at(angles[0]!, r))
    await page.mouse.down()
    for (const a of angles.slice(1)) await page.mouse.move(...at(a, r))
    await page.mouse.up()
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const angles = page.locator('.stepper output')
  const flip = async () => {
    await button('Flip wheel').click()
    await expect(button('Mask clockwise')).toBeEnabled()
  }
  return { at, drag, angles, flip, button, select: page.locator('select') }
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
  await button('Inspect').click()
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
  await page.getByLabel('Snap').uncheck()
  await drag([250, 260, 277], 50)
  await expect(angles.first()).toHaveText('17°')
  await page.mouse.move(...at(250))
  await page.mouse.down()
  await page.mouse.move(...at(300), { steps: 6 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(angles.first()).toHaveText('17°')
  await button('Mask clockwise').press('Shift+ArrowLeft')
  await expect(angles.first()).toHaveText('16°')
  await page.getByLabel('Snap').press('Space')
  await expect(angles.first()).toHaveText('30°')
  await flip()
  await button('Rim clockwise').press('Enter')
  await expect(angles).toHaveText(['0°', '30°'])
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
  await drag([220, 230, 250], 52)
  await button('Flip wheel').click()
  await page.waitForTimeout(750)
  await expect(button('Mask clockwise')).toBeDisabled()
  await button('Flip wheel').click()
  await expect(button('Mask clockwise')).toBeEnabled()
  await expect(angles.first()).toHaveText('30°')
  await button('Flip wheel').press('Enter')
  expect(await button('Mask clockwise').isEnabled()).toBeTruthy()
  await expect(page.getByText('Rear · Harmony')).toBeVisible()
})

test('tilted pen drag, multiple turns, pointer capture and cancellation', async ({ page }) => {
  const { button, angles } = await setup(page)
  await button('Inspect').click()
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
  await button('Inspect').click()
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
