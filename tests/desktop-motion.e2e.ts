import { expect, test, type Locator, type Page } from '@playwright/test'

// Expected motion comes from composited macOS 27.3 frames. See reference/macos.
test.beforeEach(({ isMobile }) => { test.skip(isMobile) })

const left = async (target: Locator) => (await target.boundingBox())!.x

/** Record a property of an element on every frame while `act` runs. */
async function frames(page: Page, selector: string, act: () => Promise<void>, ms = 500) {
  const trace = page.evaluate(([selector, ms]) => new Promise<{ x: number; y: number; width: number; opacity: number }[]>(done => {
    const seen: { x: number; y: number; width: number; opacity: number }[] = []
    let until = Infinity
    function tick(now: number) {
      const el = document.querySelector(selector as string)
      if (el) {
        const { x, y, width } = el.getBoundingClientRect()
        seen.push({ x, y, width, opacity: Number(getComputedStyle(el).opacity) })
        if (until === Infinity) until = now + Number(ms)
      }
      if (now < until) requestAnimationFrame(tick)
      else done(seen)
    }
    requestAnimationFrame(tick)
  }), [selector, ms] as const)
  await act()
  return trace
}

test('buttons shade their bezel on press, and text buttons change only their text', async ({ page }) => {
  await page.goto('./')
  for (const [variant, bezel] of [['outline', true], ['secondary', true], ['destructive', true], ['ghost', false], ['link', false]] as const) {
    const button = page.getByTestId(`button-${variant}`)
    await button.scrollIntoViewIfNeeded()
    const box = (await button.boundingBox())!
    // The corner of the content box is clear of the label.
    const clip = { x: Math.round(box.x + 3), y: Math.round(box.y + box.height / 2 - 2), width: 3, height: 4 }
    await page.mouse.move(1, 1)
    const [restEdge, rest] = [await page.screenshot({ clip }), await button.screenshot()]
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    expect((await button.screenshot()).equals(rest), `${variant} has no hover state`).toBe(true)
    await page.mouse.down()
    expect((await button.screenshot()).equals(rest), `${variant} responds to a press`).toBe(false)
    expect((await page.screenshot({ clip })).equals(restEdge), `${variant} bezel unchanged`).toBe(!bezel)
    await page.mouse.move(1, 1)
    await page.mouse.up()
  }
})

test('a slider click changes the value at once and the thumb glides to it', async ({ page }) => {
  await page.goto('./')
  const input = page.getByRole('slider', { name: 'Volume' })
  await input.scrollIntoViewIfNeeded()
  await input.press('Home')
  const lens = input.locator('..').locator('[data-slot=glass-lens]')
  await input.evaluate(el => el.parentElement!.querySelector('[data-slot=glass-lens]')!.id = 'thumb')
  const box = (await input.boundingBox())!
  const start = await left(lens)
  const x = box.x + box.width * 0.75, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  const seen = await frames(page, '#thumb', async () => {
    await page.mouse.down()
    expect(Number(await input.inputValue())).toBeGreaterThan(70)
  })
  const centres = seen.map(at => at.x + at.width / 2)
  const between = centres.filter(at => at > start + 40 && at < x - 10)
  expect(between.length).toBeGreaterThan(2)
  expect(Math.abs(centres.at(-1)! - x)).toBeLessThan(3)
  // The pressed lens is larger than the 20px thumb, then settles back.
  expect(seen.at(-1)!.width).toBeGreaterThan(25)
  await page.mouse.move(box.x + box.width / 2, y)
  await expect.poll(async () => { const b = (await lens.boundingBox())!; return Math.abs(b.x + b.width / 2 - box.x - box.width / 2) }).toBeLessThan(3)
  await page.mouse.up()
  await expect.poll(async () => (await lens.boundingBox())!.width).toBeCloseTo(20, 0)
})

test('Reduce Motion places the slider thumb without a glide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const input = page.getByRole('slider', { name: 'Volume' })
  await input.scrollIntoViewIfNeeded()
  await input.press('Home')
  await input.evaluate(el => el.parentElement!.querySelector('[data-slot=glass-lens]')!.id = 'thumb')
  const box = (await input.boundingBox())!
  const start = await left(page.locator('#thumb'))
  const x = box.x + box.width * 0.75
  await page.mouse.move(x, box.y + box.height / 2)
  const seen = await frames(page, '#thumb', () => page.mouse.down())
  await page.mouse.up()
  expect(seen.filter(at => at.x > start + 2 && at.x + at.width / 2 < x - 5)).toEqual([])
  expect(Math.abs(seen.at(-1)!.x + seen.at(-1)!.width / 2 - x)).toBeLessThan(3)
})

test('a disclosure opens and closes without animation', async ({ page }) => {
  await page.goto('./')
  const trigger = page.getByRole('button', { name: 'More details' })
  await trigger.scrollIntoViewIfNeeded()
  const moving = () => trigger.evaluate(async el => {
    (el as HTMLElement).click()
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    return el.closest('[data-slot=collapsible]')!.getAnimations({ subtree: true }).length
  })
  expect(await moving()).toBe(0)
  await expect(page.getByTestId('collapsible-content')).toBeVisible()
  expect(await moving()).toBe(0)
  await expect(page.getByTestId('collapsible-content')).toBeHidden()
})

test('dialogs drop 30px into place as they fade, and return the same way', async ({ page }) => {
  await page.goto('./forms/')
  const popup = '[data-slot=dialog-content]'
  const open = await frames(page, popup, () => page.getByRole('button', { name: 'Open dialog' }).click())
  const rest = open.at(-1)!
  expect(open[0].opacity).toBeLessThan(0.5)
  expect(rest.y - open[0].y).toBeGreaterThan(20)
  expect(rest.y - Math.min(...open.map(at => at.y))).toBeLessThanOrEqual(30.5)
  for (const at of open) expect(at.width).toBeCloseTo(rest.width, 1)
  const close = await frames(page, popup, () => page.getByRole('button', { name: 'Keep it' }).click(), 150)
  expect(Math.min(...close.map(at => at.y))).toBeLessThan(rest.y - 2)
  await expect(page.locator(popup)).toHaveCount(0)
})

test('menus appear at once, then fade without shrinking', async ({ page }) => {
  await page.goto('./lists/')
  const popup = '[data-slot=context-menu-content]'
  const target = page.locator('[data-slot=context-menu]').first()
  const open = await frames(page, popup, () => target.click({ button: 'right' }), 200)
  const rest = open.at(-1)!
  for (const at of open.slice(1)) expect(at).toEqual(rest)
  const close = await frames(page, popup, () => page.keyboard.press('Escape'), 100)
  expect(Math.min(...close.map(at => at.opacity))).toBeLessThan(0.9)
  for (const at of close) expect(at.width).toBe(rest.width)
  await expect(page.locator(popup)).toHaveCount(0)
})
