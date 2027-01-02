import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => { await page.goto('./examples/') })

test('album deletion requires confirmation and cancellation keeps the current page', async ({ page }) => {
  await page.getByRole('radio', { name: 'Photos' }).click()
  const slider = page.getByRole('slider')
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', '2 / 4')
  const remove = page.getByRole('button', { name: 'Delete', exact: true })
  await remove.click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(slider).toHaveAttribute('aria-valuetext', '2 / 4')
  await remove.click()
  await page.getByRole('button', { name: 'Delete Photo' }).click()
  await expect(slider).toHaveAttribute('aria-valuetext', '1 / 3')
})

test('Files shares sort state across nested and radio menus', async ({ page, isMobile }) => {
  await page.getByRole('radio', { name: 'Files' }).click()
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  for (const name of ['Sort by', 'Size']) {
    const item = page.getByRole('menuitem', { name })
    if (isMobile) await item.tap()
    else await item.click()
  }
  await page.getByRole('button', { name: 'Sort by, Size' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Size' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('menuitemradio', { name: 'Name' }).click()
  await page.getByRole('button', { name: 'Info' }).click()
  await expect(page.getByRole('dialog')).toContainText('968 KB')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('Mail scopes, multi-select, deletion and restore', async ({ page }) => {
  const search = page.getByRole('searchbox')
  await search.fill('Ari')
  await page.getByRole('button', { name: 'Subject', exact: true }).click()
  await expect(page.getByText('No Messages')).toBeVisible()
  await search.fill('')
  await page.locator('strong').filter({ hasText: 'Ari Park' }).click()
  await page.locator('strong').filter({ hasText: 'Bella Lin' }).click()
  await page.getByRole('button', { name: 'Delete (2)' }).click()
  await expect(page.locator('strong').filter({ hasText: 'Ari Park' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.locator('strong').filter({ hasText: 'Ari Park' })).toBeVisible()
})

test('editor opens at medium height on touch and saves the draft', async ({ page, isMobile }) => {
  await page.getByRole('radio', { name: 'Files' }).click()
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Edit folder' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  if (isMobile) {
    await expect.poll(async () => Math.round((await dialog.boundingBox())!.y / page.viewportSize()!.height * 10)).toBe(5)
  }
  const content = dialog.locator('[data-sheet-scroll]')
  if (isMobile) await expect(content).toHaveCSS('overflow-y', 'clip')
  await dialog.getByRole('textbox').fill('Work')
  if (isMobile) {
    await expect(content).toHaveCSS('overflow-y', 'auto')
    await expect.poll(async () => (await dialog.boundingBox())!.y).toBeLessThan(100)
  }
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: /Work/ })).toBeVisible()
})

test('nested context action creates a removable search token', async ({ page }) => {
  const row = page.locator('[data-slot=context-menu-button]').first()
  await row.focus()
  await row.press('Enter')
  await page.getByRole('menuitem', { name: 'Search' }).click()
  await page.getByRole('menuitem', { name: 'From Ari Park' }).click()
  await expect(page.locator('[data-slot=grouped-row]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Remove Ari Park' }).click()
  await expect(page.locator('[data-slot=grouped-row]')).toHaveCount(5)
})

test('large RTL content keeps actions reachable with reduced motion and increased contrast', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', contrast: 'more' })
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
    document.documentElement.style.fontSize = '22px'
  })
  await page.getByRole('radio', { name: 'Files' }).click()
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Remove all' }).click()
  await page.getByRole('button', { name: 'Restore files' }).click()
  await expect(page.getByText('Ferry tickets.pdf')).toBeVisible()
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
})

test('confirmation anchors beside the source and dismisses outside', async ({ page, isMobile }) => {
  await page.goto('./compare/live/?component=actions')
  const trigger = page.getByRole('button', { name: 'Delete', exact: true })
  const source = await trigger.boundingBox()
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveCSS('width', '240px')
  await expect.poll(async () => (await dialog.boundingBox())!.x).toBeGreaterThan(source!.x + source!.width)
  if (isMobile) await expect(dialog.getByRole('button')).toHaveCSS('height', '48px')
  await page.mouse.click(4, 4)
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeVisible()
})

test('menu triggers recover after dismissal and skip blur with reduced motion', async ({ page, isMobile }) => {
  await page.goto('./compare/live/?component=actions')
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion })
    for (const slot of ['menu', 'popup-button']) {
      const trigger = page.locator(`[data-slot="${slot}"]`)
      await trigger.click()
      await expect(page.getByRole('menu')).toBeVisible()
      const animated = isMobile && reducedMotion === 'no-preference'
      await expect(trigger).toHaveCSS('filter', animated ? 'blur(4px)' : 'none')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('menu')).toBeHidden()
      await expect(trigger).toHaveCSS('opacity', '1')
      await expect(trigger).toHaveCSS('filter', 'none')
    }
  }
})

test('nested touch tracking cancels, ignores releases outside and selects the final row', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./compare/live/?component=actions')
  await page.getByRole('button', { name: 'Actions' }).tap()
  await page.getByRole('menuitem', { name: 'Sort by' }).tap()
  const size = page.getByRole('menuitem', { name: 'Size' })
  await expect(size).toBeVisible()
  const panel = page.getByRole('menu').filter({ has: size })
  await expect(panel).toHaveCSS('touch-action', 'none')
  await panel.evaluate(el => { el.style.maxHeight = '80px' })
  await expect(panel).toHaveCSS('touch-action', 'pan-y')
  await panel.evaluate(el => { el.style.removeProperty('max-height') })
  await expect(panel).toHaveCSS('touch-action', 'none')
  const first = page.getByRole('menuitem', { name: 'Name' })
  await first.evaluate(async el => {
    await Promise.all(el.closest('[role=menu]')!.getAnimations().map(a => a.finished))
  })
  for (const end of ['cancel', 'outside', 'select']) {
    const box = (await size.boundingBox())!
    await first.evaluate((el, { box, end }) => {
      const from = el.getBoundingClientRect()
      const send = (type: string, x: number, y: number) => {
        // WebKit exposes Touch but disallows its constructor.
        const touch = { identifier: 1, target: el, clientX: x, clientY: y }
        const event = new Event(type, { bubbles: true, cancelable: true })
        el.dispatchEvent(Object.assign(event, { changedTouches: [touch], touches: type === 'touchend' ? [] : [touch] }))
      }
      send('touchstart', from.x + 20, from.y + 20)
      send('touchmove', box.x + 20, box.y + 20)
      send(end === 'cancel' ? 'touchcancel' : 'touchend', end === 'outside' ? 1 : box.x + 20, box.y + 20)
    }, { box, end })
    if (end !== 'select') {
      await expect(size).toBeVisible()
      await expect(page.locator('[data-tracked]')).toHaveCount(0)
    }
  }
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sort by, Size' })).toBeVisible()
})

test('reopening during trigger recovery keeps the second menu active', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./compare/live/?component=actions')
  const trigger = page.locator('[data-slot=menu]')
  await trigger.tap()
  await expect(trigger).toHaveCSS('opacity', '0')
  await page.keyboard.press('Escape')
  // Reopen as soon as the portal unmounts. Locator polling can miss the recovery.
  const interrupted = await trigger.evaluate(async el => {
    const deadline = performance.now() + 1500
    while (document.querySelector('[role=menu]') && performance.now() < deadline) {
      await new Promise(requestAnimationFrame)
    }
    const running = el.getAnimations().some(a => a.playState === 'running')
    ;(el as HTMLElement).click()
    return running
  })
  expect(interrupted).toBe(true)
  await expect(trigger).toHaveCSS('opacity', '0')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toHaveCSS('filter', 'none')
})
