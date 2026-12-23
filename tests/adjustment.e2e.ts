import { expect, test, type Locator, type Page } from '@playwright/test'
import { swipe } from './touch'

test.beforeEach(async ({ page }) => {
  await page.goto('./#glass-controls')
  await expect(page.locator('#glass-controls')).toBeVisible()
})

const stepper = (page: Page, name: string) => page.locator('[data-slot=stepper]').filter({ has: page.getByRole('spinbutton', { name }) })
const slider = (page: Page, name: string) => page.locator('[data-slot=slider]').filter({ has: page.getByRole('slider', { name, exact: true }) })

async function middle(target: Locator) {
  await target.scrollIntoViewIfNeeded()
  const box = (await target.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box }
}

// Installing the clock leaves it running at wall-clock speed. Pause it so that
// only runFor advances the repeat timer, even on a slow runner.
async function pauseClock(page: Page) {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
}

test('a tap steps on release, and a hold repeats until it ends', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  const copies = page.getByRole('spinbutton', { name: 'Copies' })
  const { x, y, box } = await middle(stepper(page, 'Copies'))
  await pauseClock(page)
  await page.mouse.move(isMobile ? x + 23 : x, isMobile ? y : y - 6)
  await page.mouse.down()
  await expect(copies).toHaveValue('2')
  await page.mouse.up()
  await expect(copies).toHaveValue('3')
  await page.mouse.down()
  await page.clock.runFor(1100)
  await expect(copies).toHaveValue('5')
  await page.mouse.up()
  await page.clock.runFor(3000)
  await expect(copies).toHaveValue('5')

  // Crossing to the other half reverses without restarting the beat. Outside, it waits.
  await page.mouse.down()
  await page.clock.runFor(1100)
  await expect(copies).toHaveValue('7')
  await page.mouse.move(isMobile ? x - 23 : x, isMobile ? y : y + 6)
  await page.clock.runFor(500)
  await expect(copies).toHaveValue('6')
  await page.mouse.move(x - 23, box.y + box.height + 40)
  await page.clock.runFor(3000)
  await expect(copies).toHaveValue('6')
  await page.mouse.up()
  await expect(copies).toHaveValue('6')
})

test('a hold stops at the bound and dims that button', async ({ page, isMobile }) => {
  const bags = page.getByRole('spinbutton', { name: 'Bags' })
  const { x, y } = await middle(stepper(page, 'Bags'))
  await pauseClock(page)
  await page.mouse.move(isMobile ? x + 23 : x, isMobile ? y : y - 6)
  await page.mouse.down()
  await page.clock.runFor(4000)
  await expect(bags).toHaveValue('5')
  await page.mouse.up()
  await expect(bags).toHaveValue('5')
  const [minus, plus] = await stepper(page, 'Bags').getByRole('button').all()
  await expect(plus).toHaveAttribute('aria-disabled', 'true')
  await expect(minus).not.toHaveAttribute('aria-disabled')
  expect(await plus.evaluate(el => getComputedStyle(el).color)).not.toBe(await minus.evaluate(el => getComputedStyle(el).color))
})

test('keys, labels and typing treat the stepper as one spin button', async ({ page }) => {
  const bags = page.getByRole('spinbutton', { name: 'Bags' })
  await page.locator('label[for=bags]').click()
  await expect(bags).toBeFocused()
  await expect(bags).toHaveValue('2')
  await page.keyboard.press('ArrowUp')
  await expect(bags).toHaveValue('3')
  await page.keyboard.type('9-e')
  await expect(bags).toHaveValue('3')
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowUp')
  await expect(bags).toHaveValue('5')
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowDown')
  await expect(bags).toHaveValue('0')
  await expect(bags).toHaveAttribute('min', '0')
  await expect(bags).toHaveAttribute('max', '5')
  await expect(page.getByRole('slider', { name: 'Temperature' })).toHaveAttribute('aria-valuetext', '20 degrees')
})

test('disabled controls ignore pointers', async ({ page, isMobile }) => {
  for (const name of ['Disabled stepper', 'Disabled slider']) {
    const root = name.endsWith('slider') ? slider(page, name) : stepper(page, name)
    const { x, y, box } = await middle(root)
    const input = root.locator('input')
    const before = await input.inputValue()
    await expect(input).toBeDisabled()
    const thumb = isMobile ? 36 : 20
    await page.mouse.move(name.endsWith('slider') ? box.x + thumb / 2 + (box.width - thumb) * 0.4 : x + box.width / 4, y)
    await page.mouse.down()
    await page.waitForTimeout(600)
    await page.mouse.move(x + 60, y, { steps: 4 })
    await page.mouse.up()
    await expect(input).toHaveValue(before)
  }
})

test('right to left mirrors the horizontal stepper and grows the slider leftwards', async ({ page, isMobile }) => {
  await page.locator('#glass-controls').evaluate(el => el.setAttribute('dir', 'rtl'))
  const { x, y } = await middle(stepper(page, 'Copies'))
  await page.mouse.click(isMobile ? x - 23 : x, isMobile ? y : y - 6)
  await expect(page.getByRole('spinbutton', { name: 'Copies' })).toHaveValue('3')
  const volume = page.getByRole('slider', { name: 'Volume' })
  const at = await middle(slider(page, 'Volume'))
  const thumb = isMobile ? 36 : 20
  await page.mouse.move(at.box.x + at.box.width - thumb / 2 - (at.box.width - thumb) * 0.4, at.y)
  await page.mouse.down()
  await page.mouse.move(at.box.x + 40, at.y, { steps: 10 })
  await page.mouse.up()
  expect(Number(await volume.inputValue())).toBeGreaterThan(isMobile ? 70 : 85)
})

test('a touch drag moves the thumb from where it was', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'A mouse keeps the browser range behaviour')
  const volume = page.getByRole('slider', { name: 'Volume' })
  const { y, box } = await middle(slider(page, 'Volume'))
  const thumb = box.x + 18 + (box.width - 36) * 0.4
  const value = async () => Number(await volume.inputValue())

  // The track doesn't respond, and nor does the thumb until the finger moves 10px.
  await page.mouse.click(box.x + box.width * 0.85, y)
  expect(await value()).toBe(40)
  await page.mouse.move(thumb + 14, y)
  await page.mouse.down()
  await page.mouse.move(thumb + 22, y)
  expect(await value()).toBe(40)

  // Then each track width of travel covers the whole range.
  await page.mouse.move(thumb + 24, y)
  await page.mouse.move(thumb + 24 + box.width * 0.2, y, { steps: 5 })
  await expect.poll(value).toBe(60)
  await page.mouse.up()
})

test('a release in motion glides on, and a pause before release does not', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'A mouse keeps the browser range behaviour')
  const volume = page.getByRole('slider', { name: 'Volume' })
  const root = slider(page, 'Volume')
  const { box } = await middle(root)
  const thumb = (value: number) => box.x + 18 + (box.width - 36) * value / 100
  const value = async () => Number(await volume.inputValue())
  // The first 12px of a 60px swipe start the drag.
  const dragged = 48 / box.width * 100
  await swipe(root, { dx: 60, fromX: thumb(40), hold: 250 })
  expect(await value()).toBe(Math.round(40 + dragged))
  await page.waitForTimeout(200)
  const held = await value()
  expect(held).toBe(Math.round(40 + dragged))
  // 600px/s carries on for 60px.
  await swipe(root, { dx: 60, fromX: thumb(held), speed: 600, hold: 0 })
  const rest = Math.round(held + dragged + 60 / box.width * 100)
  await expect.poll(value).toBeGreaterThanOrEqual(rest - 1)
  await page.waitForTimeout(200)
  expect(Math.abs(await value() - rest)).toBeLessThanOrEqual(1)
})

test('a drag past the end stretches the thumb and waits for the finger to return', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  const temperature = page.getByRole('slider', { name: 'Temperature' })
  const root = slider(page, 'Temperature')
  await temperature.press('End')
  await expect(temperature).toHaveValue('28')
  const lens = root.locator('[data-slot=glass-lens]')
  const { y, box } = await middle(root)
  const centre = async () => { const b = (await lens.boundingBox())!; return b.x + b.width / 2 }
  await expect.poll(centre).toBeCloseTo(box.x + box.width - 18, 0)
  const rest = await centre()
  await page.mouse.move(rest - 20, y)
  await page.mouse.down()
  await page.mouse.move(rest - 10, y)
  await page.mouse.move(rest + 30, y, { steps: 3 })
  // 40px past the end.
  await expect.poll(async () => await centre() - rest).toBeGreaterThan(8)
  expect(await centre() - rest).toBeLessThan(11)
  await page.mouse.move(rest, y)
  await expect(temperature).toHaveValue('28')
  // Values land on whole steps.
  await page.mouse.move(rest - 10 - box.width / 6, y)
  await expect(temperature).toHaveValue('26')
  await page.waitForTimeout(150)
  await page.mouse.up()
  await expect(temperature).toHaveValue('26')
})

test('cancelling a slider drag keeps its value without a glide', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  const root = slider(page, 'Volume')
  const { y, box } = await middle(root)
  const thumb = box.x + 18 + (box.width - 36) * 0.4
  const send = (type: string, x: number) => root.dispatchEvent(type, { isPrimary: true, pointerId: 9, pointerType: 'touch', button: 0, clientX: x, clientY: y })
  await send('pointerdown', thumb)
  await send('pointermove', thumb + 10)
  await send('pointermove', thumb + 60)
  const volume = page.getByRole('slider', { name: 'Volume' })
  const value = await volume.inputValue()
  expect(Number(value)).toBeGreaterThan(45)
  await send('pointercancel', thumb + 60)
  await expect(root.locator('[data-pressed]')).toHaveCount(0)
  await page.waitForTimeout(200)
  await expect(volume).toHaveValue(value)
})

test('a mouse on the track jumps there, as the browser range does', async ({ page, isMobile }) => {
  test.skip(isMobile)
  const { y, box } = await middle(slider(page, 'Volume'))
  await page.mouse.click(box.x + 10 + (box.width - 20) * 0.8, y)
  expect(Math.abs(Number(await page.getByRole('slider', { name: 'Volume' }).inputValue()) - 80)).toBeLessThan(2)
})

test('ticks sit where the thumb stops', async ({ page }) => {
  const root = slider(page, 'Temperature')
  const temperature = page.getByRole('slider', { name: 'Temperature' })
  const ticks = root.locator('[data-slot=slider-ticks] > span')
  await expect(ticks).toHaveCount(7)
  await expect(slider(page, 'Volume').locator('[data-slot=slider-ticks]')).toHaveCount(0)
  const centre = async (target: Locator) => { const b = (await target.boundingBox())!; return b.x + b.width / 2 }
  for (const dir of ['ltr', 'rtl']) {
    await page.locator('#glass-controls').evaluate((el, dir) => el.setAttribute('dir', dir), dir)
    await temperature.press('Home')
    for (const i of [0, 1, 2]) {
      const tick = await centre(ticks.nth(i))
      await expect.poll(async () => Math.abs(await centre(root.locator('[data-slot=glass-lens]')) - tick)).toBeLessThan(1)
      await temperature.press('ArrowUp')
    }
  }
})

test('desktop repeats from mouse-down, reverses, pauses outside and stops on blur', async ({ page, isMobile }) => {
  test.skip(isMobile)
  const copies = page.getByRole('spinbutton', { name: 'Copies' })
  const { x, y } = await middle(stepper(page, 'Copies'))
  await pauseClock(page)
  await page.mouse.move(x, y - 6)
  await page.mouse.down()
  await expect(copies).toHaveValue('3')
  await page.clock.runFor(499)
  await expect(copies).toHaveValue('3')
  await page.clock.runFor(102)
  await expect(copies).toHaveValue('5')
  await page.mouse.move(x, y + 6)
  await page.clock.runFor(100)
  await expect(copies).toHaveValue('4')
  await page.mouse.move(x + 50, y)
  await page.clock.runFor(500)
  await expect(copies).toHaveValue('4')
  await page.mouse.move(x, y - 6)
  await page.clock.runFor(100)
  await expect(copies).toHaveValue('5')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.clock.runFor(1000)
  await page.mouse.up()
  await expect(copies).toHaveValue('5')
})
