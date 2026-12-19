import { test, expect } from '@playwright/test'

test.beforeEach(({ isMobile }) => test.skip(!isMobile, 'touch presentations'))

test('Reduce Motion removes the sheet and alert transitions, including dimming', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./forms/')
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'New trip' }).click()
  await expect(dialog).toHaveCSS('transition-property', 'none')
  await expect(page.locator('.bg-overlay')).toHaveCSS('transition-property', 'none')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'Open dialog' }).click()
  for (const el of [dialog, page.locator('[data-slot=dialog-overlay]')]) {
    await expect(el).toHaveCSS('animation-name', 'none')
    await expect(el).toHaveCSS('transition-property', 'none')
  }
})

test('an alert requires an explicit choice and can be presented repeatedly', async ({ page }) => {
  await page.goto('./forms/')
  const dialog = page.getByRole('dialog')
  for (const name of ['Keep it', 'Delete']) {
    await page.getByRole('button', { name: 'Open dialog' }).click()
    await expect(dialog).toBeVisible()
    await page.touchscreen.tap(30, 160)
    await expect(dialog).toHaveAttribute('data-open', '')
    await dialog.getByRole('button', { name }).click()
    await expect(dialog).toBeHidden()
  }
})

test('an exiting Undo cannot restore a newly deleted item', async ({ page }) => {
  await page.goto('./lists/')
  const remove = page.getByRole('button', { name: 'Remove Passport' })
  await remove.click()
  const undo = page.getByRole('button', { name: 'Undo' }).first()
  await expect(undo).toBeVisible()
  await undo.evaluate(async (button) => {
    const click = (el: Element) => (el as HTMLElement).click()
    click(button)
    await Promise.resolve()
    click(document.querySelector('[aria-label="Remove Passport"]')!)
    await Promise.resolve()
    click(button)
  })
  await expect(remove).toHaveCount(0)
})

for (const [width, height] of [[402, 874], [874, 402]]) {
  test(`stacked messages stay above the tab bar at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('./lists/')
    // Fire one burst without letting the first message obscure later triggers.
    const triggers = page.getByRole('button', { name: /^(Plain|Success|Warning)$/ })
    await expect(triggers).toHaveCount(3)
    await triggers.evaluateAll(buttons => buttons.forEach(button => (button as HTMLElement).click()))
    const messages = page.locator('[data-sonner-toast]')
    await expect(messages).toHaveCount(3)
    // Sonner pauses the timeout while a pointer hovers over the stack.
    await page.mouse.move(2, 2)
    const bar = (await page.locator('[data-slot=tab-bar]').boundingBox())!
    await expect.poll(() => messages.evaluateAll((nodes) => Math.max(...nodes.map(el => el.getBoundingClientRect().bottom)))).toBeLessThan(bar.y)
    await expect(messages).toHaveCount(0, { timeout: 7500 })
  })
}

test('swiping a delete message away does not run Undo', async ({ page }) => {
  await page.goto('./lists/')
  const remove = page.getByRole('button', { name: 'Remove Passport' })
  await remove.click()
  const message = page.locator('[data-sonner-toast]')
  await expect(message).toHaveAttribute('data-mounted', 'true')
  await message.hover()
  const { x, y, width, height } = (await message.boundingBox())!
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + height / 2 + 80, { steps: 8 })
  await page.mouse.up()
  await expect(message).toHaveCount(0, { timeout: 2000 })
  await expect(remove).toHaveCount(0)
})

test('increased contrast and reduced motion work together at accessibility text sizes', async ({ page }) => {
  await page.emulateMedia({ contrast: 'more', reducedMotion: 'reduce' })
  await page.goto('./forms/')
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  const bar = page.locator('[data-slot=tab-bar]')
  await expect(bar).toHaveCSS('backdrop-filter', 'none')
  await expect(bar.locator('[data-slot=tab-selection]')).toHaveCSS('transition-property', 'none')
  for (const name of ['New trip', 'Open dialog']) {
    await page.getByRole('button', { name }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveCSS('backdrop-filter', 'none')
    await expect(dialog).toHaveCSS('transition-property', 'none')
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
    await dialog.getByRole('button', { name: name === 'New trip' ? 'Cancel' : 'Keep it' }).click()
    await expect(dialog).toBeHidden()
  }
})

test('a status message settles gradually and skips the slide with Reduce Motion', async ({ page }) => {
  await page.goto('./lists/')
  await page.getByRole('button', { name: 'Plain', exact: true }).click()
  const message = page.locator('[data-sonner-toast]').first()
  await expect(message).toHaveAttribute('data-mounted', 'true')
  await expect(message).toHaveCSS('transition-duration', '0.5s')
  const fraction = await message.evaluate(el => {
    const easing = getComputedStyle(el).transitionTimingFunction
    const effect = new KeyframeEffect(null, [], { duration: 500, easing })
    const animation = new Animation(effect)
    return [100, 200, 300].map(ms => {
      animation.currentTime = ms
      return effect.getComputedTiming().progress!
    })
  })
  for (const [i, expected] of [0.45, 0.8, 0.94].entries()) {
    expect(Math.abs(fraction[i] - expected)).toBeLessThan(0.08)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(message).toHaveCSS('transition-property', 'none')
})

test('the sheet follows the finger once and can be grabbed during snap-back', async ({ page }) => {
  await page.goto('./forms/')
  await page.getByRole('button', { name: 'New trip' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.hover()
  const top = async () => (await sheet.boundingBox())!.y
  const rest = await top()
  await page.mouse.move(201, rest + 30)
  await page.mouse.down()
  await page.mouse.move(201, rest + 170, { steps: 14 })
  const held = await top()
  expect(held - rest).toBeGreaterThan(115)
  expect(held - rest).toBeLessThanOrEqual(140)
  // Let the velocity sample expire so the drawer returns instead of dismissing.
  await page.waitForTimeout(300)
  await page.mouse.up()
  await sheet.evaluate(el => {
    const motion = el.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'transform')!
    motion.pause()
    motion.currentTime = 80
  })
  const returning = await top()
  expect(returning).toBeGreaterThan(rest + 10)
  expect(returning).toBeLessThan(held)
  await page.mouse.move(201, returning + 30)
  await page.mouse.down()
  expect(Math.abs(await top() - returning)).toBeLessThan(2)
  await page.mouse.move(201, returning + 70, { steps: 8 })
  expect(await top() - returning).toBeGreaterThan(20)
  expect(await top() - returning).toBeLessThanOrEqual(41)
  await page.waitForTimeout(300)
  await page.mouse.up()
  await expect.poll(top).toBeCloseTo(rest, 0)
})

test('a second swipe cannot recall a sheet after dismissal commits', async ({ page }) => {
  await page.goto('./forms/')
  const open = page.getByRole('button', { name: 'New trip' })
  await open.click()
  const sheet = page.getByRole('dialog')
  await sheet.hover()
  const { y, height } = (await sheet.boundingBox())!
  await page.mouse.move(201, y + 30)
  await page.mouse.down()
  await page.mouse.move(201, y + height * 0.7, { steps: 8 })
  await page.mouse.up()
  await page.mouse.move(201, y + height * 0.85)
  await page.mouse.down()
  await page.mouse.move(201, y + 65, { steps: 6 })
  await page.mouse.up()
  await expect(sheet).toBeHidden()
  await open.click()
  await expect(sheet).toBeVisible()
})
