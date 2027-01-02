import { expect, test, type Page } from '@playwright/test'
import { hold } from './touch'

const list = (page: Page) => page.getByTestId('trip-stops')
const row = (page: Page, name = 'Harbour ferry') => list(page).getByRole('button', { name, exact: true })
const status = (page: Page) => list(page).getByRole('status')
const item = (page: Page, name: string) => page.getByRole('menuitem', { name })

async function settled(page: Page) {
  await page.locator('[data-slot=context-menu-content]').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
}

/** Lets the event from a scroll arrive, since it would cancel a hold. */
const nextFrame = (page: Page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))

async function open(page: Page, name?: string) {
  const finger = await hold(row(page, name), 900)
  await finger.release()
  await expect(page.getByRole('menu')).toBeVisible()
  await settled(page)
  return finger
}

test.beforeEach(async ({ page }) => {
  await page.goto('./lists/')
  await row(page).evaluate(async (el) => {
    // A finger that lands before React attaches its handlers holds nothing.
    while (!Object.keys(el).some((key) => key.startsWith('__reactProps'))) await new Promise(requestAnimationFrame)
    window.scrollBy(0, el.getBoundingClientRect().top - 260)
  })
  await nextFrame(page)
})

test.describe('with a finger', () => {
  test.skip(({ isMobile }) => !isMobile, 'holding is touch only')

  test('a short hold is still a tap', async ({ page }) => {
    // The release has to land before the hold commits, however slow the runner is.
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
    const finger = await hold(row(page), 0)
    await page.clock.runFor(280)
    const preview = page.locator('[data-slot=context-menu-preview]')
    await expect(preview).toContainText('Harbour ferry')
    await finger.release()
    // Safari finds the tapped element a moment later, and drops the tap if a copy of it is still there.
    expect(await preview.evaluateAll((all) => all.map((el) => el.textContent).join(''))).toBe('')
    await expect(status(page)).toHaveText('Taps 1, last action none')
    // Long enough for the preview to go, and for a menu that shouldn't open.
    await page.clock.runFor(700)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)
  })

  test('letting go after the commit opens the menu without tapping the row', async ({ page }) => {
    const finger = await hold(row(page), 500)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await finger.release()
    const menu = page.getByRole('menu', { name: 'Actions for Harbour ferry' })
    await expect(menu).toBeVisible()
    await settled(page)
    // The finger is at the middle of a 52px row, 16px from its menu. The menu is 250px wide, centred.
    const box = (await menu.boundingBox())!
    expect(Math.abs(box.y - finger.at.y - 26 - 16)).toBeLessThan(1)
    expect(Math.abs(box.x + 125 - finger.at.x)).toBeLessThan(1)
    await item(page, 'Copy').click()
    await expect(status(page)).toHaveText('Taps 0, last action copy Harbour ferry')
  })

  test('a menu opened early and dismissed does not come back when the full hold would have opened it', async ({ page }) => {
    const finger = await hold(row(page), 450)
    await finger.release()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(700)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(row(page)).toBeVisible()
  })

  for (const [direction, dx, dy] of [['across', 1, 0], ['down', 0, 1]] as const) {
    test(`moving more than 10px ${direction} before the commit cancels the hold`, async ({ page }) => {
      const still = await hold(row(page), 100)
      await still.move(9 * dx, 9 * dy)
      await expect(page.getByRole('menu')).toBeVisible()
      await still.release(9 * dx, 9 * dy)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('menu')).toHaveCount(0)

      const moved = await hold(row(page), 100)
      await moved.move(12 * dx, 12 * dy)
      await page.waitForTimeout(900)
      await expect(page.getByRole('menu')).toHaveCount(0)
      await moved.release(12 * dx, 12 * dy)
      await expect(status(page)).toHaveText('Taps 0, last action none')
    })
  }

  test('a scroll cancels the hold, and lifting over an action row runs nothing', async ({ page }) => {
    // The scroll has to land before the hold commits, however slow the runner is.
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
    const finger = await hold(row(page), 0)
    await page.clock.runFor(300)
    await expect(page.locator('[data-slot=context-menu-preview]')).toBeAttached()
    await page.evaluate(() => new Promise((done) => {
      window.addEventListener('scroll', done, { once: true })
      window.scrollBy(0, 40)
    }))
    await page.clock.runFor(700)
    await finger.cancel()
    await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(status(page)).toHaveText('Taps 0, last action none')
  })

  test('moving away between the commit and the menu opens, taps and swipes nothing', async ({ page }) => {
    const finger = await hold(row(page), 550)
    await finger.move(40, 0)
    await finger.release(40, 0)
    await page.waitForTimeout(400)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(status(page)).toHaveText('Taps 0, last action none')
  })

  test('a second finger can slide while the first is still down', async ({ page }) => {
    const first = await hold(row(page), 900)
    await settled(page)
    const second = await hold(item(page, 'Copy'), 0, { secondary: true })
    const box = (await item(page, 'Share').boundingBox())!
    const dy = box.y + box.height / 2 - second.at.y
    await second.move(0, dy)
    await expect(item(page, 'Share')).toHaveAttribute('data-tracked')
    await second.release(0, dy)
    await first.release()
    await expect(status(page)).toHaveText('Taps 0, last action share Harbour ferry')
  })

  test('exactly 10px keeps the hold without starting a swipe', async ({ page }) => {
    const charger = page.getByTestId('packing-list').getByRole('listitem').filter({ hasText: 'Charger' })
    await charger.scrollIntoViewIfNeeded()
    await nextFrame(page)
    const finger = await hold(charger, 50, { x: 200 })
    await finger.move(-10, 0)
    await expect(page.getByRole('menu')).toBeVisible()
    await expect(charger.locator('[data-swiped]')).toHaveCount(0)
    await finger.release(-10, 0)
  })

  test('the holding finger slides onto an action and runs it on release', async ({ page }) => {
    const finger = await hold(row(page), 900)
    await settled(page)
    const { x, y } = finger.at
    const to = async (name: string) => {
      const box = (await item(page, name).boundingBox())!
      return [box.x + box.width / 2 - x, box.y + box.height / 2 - y] as const
    }
    await finger.move(...(await to('Copy')))
    await expect(item(page, 'Copy')).toHaveAttribute('data-tracked')
    await finger.move(...(await to('Share')))
    await expect(item(page, 'Copy')).not.toHaveAttribute('data-tracked')
    await expect(item(page, 'Share')).toHaveAttribute('data-tracked')
    await finger.release(...(await to('Share')))
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(status(page)).toHaveText('Taps 0, last action share Harbour ferry')
  })

  test('releasing on a disabled action or outside leaves the menu open', async ({ page }) => {
    const finger = await hold(row(page), 900)
    await settled(page)
    const box = (await item(page, 'Move').boundingBox())!
    const dy = box.y + box.height / 2 - finger.at.y
    await finger.move(0, dy)
    await expect(page.locator('[data-tracked]')).toHaveCount(0)
    await finger.release(0, dy)
    await expect(page.getByRole('menu')).toBeVisible()
    await page.getByRole('menuitem', { name: 'Move' }).click({ force: true })
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(status(page)).toHaveText('Taps 0, last action none')
  })

  test('tapping outside dismisses without tapping what is there', async ({ page }) => {
    await open(page)
    await page.touchscreen.tap(200, 286)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)
    await expect(status(page)).toHaveText('Taps 0, last action none')
  })

  test('dragging outside leaves the menu open and the page still', async ({ page }) => {
    await open(page)
    const top = await page.evaluate(() => scrollY)
    const overlay = page.locator('[data-slot=context-menu-overlay]')
    await expect(overlay).toHaveCSS('touch-action', 'none')
    // Base UI ignores every press outside for the first 500ms, which would hide a wrong dismissal.
    await page.waitForTimeout(600)
    await overlay.evaluate((el) => {
      for (const [type, y] of [['touchstart', 700], ['touchmove', 660], ['touchmove', 600], ['touchend', 600]] as const) {
        const touch = { identifier: 1, target: el, clientX: 200, clientY: y }
        const event = new Event(type, { bubbles: true, cancelable: true })
        el.dispatchEvent(Object.assign(event, { touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }))
      }
    })
    await page.waitForTimeout(500)
    await expect(page.getByRole('menu')).toBeVisible()
    expect(await page.evaluate(() => scrollY)).toBe(top)
  })

  test('the preview copies the row, and the row returns when it closes', async ({ page }) => {
    const passport = page.getByTestId('packing-list').getByRole('listitem').filter({ hasText: 'Passport' })
    await passport.scrollIntoViewIfNeeded()
    await nextFrame(page)
    await passport.getByRole('checkbox').click()
    const finger = await hold(passport, 900, { x: 200 })
    await finger.release()
    await settled(page)
    const preview = page.locator('[data-slot=context-menu-preview]')
    await expect(preview).toContainText('Passport')
    // The copy can't be reached, or take the original's identity.
    await expect(preview).toHaveAttribute('inert')
    await expect(preview.locator('[id], [name], [data-slot=context-menu-button]')).toHaveCount(0)
    // The menu hides the page from assistive technology, and so from role queries.
    const original = page.locator('[data-slot=grouped-row]', { hasText: 'Passport' }).first().locator('[data-slot=context-menu]')
    await expect(original).toHaveCSS('opacity', '0')
    await item(page, 'Unpack').click()
    await expect(preview).toHaveCount(0)
    await expect(original).toHaveCSS('opacity', '1')
    await expect(passport.getByRole('checkbox')).not.toBeChecked()
  })

  test('a held row does not swipe, and an open swipe does not hold', async ({ page }) => {
    const charger = page.getByTestId('packing-list').getByRole('listitem').filter({ hasText: 'Charger' })
    await charger.scrollIntoViewIfNeeded()
    await nextFrame(page)
    const finger = await hold(charger, 900, { x: 200 })
    await finger.move(-120, 0)
    await finger.release(-120, 0)
    await expect(page.locator('[data-swiped]')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)

    const swipe = await hold(charger, 50, { x: 300 })
    await swipe.move(-100, 0)
    await swipe.release(-100, 0)
    await expect(charger.locator('[data-swiped=true]')).toBeVisible()
    await expect.poll(async () => (await charger.locator('[data-swiped] > div').boundingBox())!.x).toBeLessThan(-80)
    const again = await hold(charger, 900, { x: 60 })
    await expect(page.getByRole('menu')).toHaveCount(0)
    await again.release()
  })

  // Jobsworth observed this on an iPhone with iOS 27.3: while one row's swipe actions are open, holding another
  // row only closes them. That touch lifts nothing, opens no menu and taps nothing.
  test('holding another row while a swipe is open only closes the swipe', async ({ page }) => {
    const list = page.getByTestId('packing-list')
    const passport = list.getByRole('listitem').filter({ hasText: 'Passport' })
    const charger = list.getByRole('listitem').filter({ hasText: 'Charger' })
    await charger.scrollIntoViewIfNeeded()
    await nextFrame(page)

    // With nothing open, the same hold opens Charger's menu.
    const first = await hold(charger, 900, { x: 200 })
    await first.release()
    await expect(page.getByRole('menu', { name: 'Actions for Charger' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)

    const swipe = await hold(passport, 50, { x: 300 })
    await swipe.move(-100, 0)
    await swipe.release(-100, 0)
    await expect(passport.locator('[data-swiped=true]')).toBeVisible()

    const finger = await hold(charger, 900, { x: 200 })
    await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)
    await finger.release()
    await expect(page.locator('[data-swiped]')).toHaveCount(0)
    await page.waitForTimeout(400)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)
    // Releasing on Charger's label would otherwise tick it.
    await expect(charger.getByRole('checkbox')).not.toBeChecked()
    await expect(passport.getByRole('checkbox')).not.toBeChecked()
    await expect(list.getByRole('listitem')).toHaveCount(4)
    await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
  })

  test('an action can delete its own row, and the close still plays out', async ({ page }) => {
    await open(page, 'Coastal walk')
    await item(page, 'Delete').click()
    await expect(row(page, 'Coastal walk')).toHaveCount(0)
    await expect(page.locator('[data-slot^=context-menu-content], [data-slot=context-menu-overlay], [data-slot=context-menu-preview]')).toHaveCount(0)
    // The page scrolls and responds again.
    await row(page, 'Gallery visit').click()
    await expect(status(page)).toHaveText('Taps 1, last action delete Coastal walk')
  })

  test('Reduce Motion fades the menu without growing it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const finger = await hold(row(page), 900)
    const properties = await page.getByRole('menu').evaluate((el) => {
      const frames = el.getAnimations().map((a) => (a as CSSTransition).transitionProperty)
      return frames.sort()
    })
    expect(properties).toEqual(['opacity', 'translate'])
    await finger.release()
  })
})

test('the keyboard opens, moves through, runs and leaves the menu', async ({ page }) => {
  const actions = list(page).getByRole('button', { name: 'Actions for Harbour ferry' })
  await expect(actions).toHaveAttribute('aria-haspopup', 'menu')
  await row(page).focus()
  await page.keyboard.press('Shift+F10')
  await expect(page.getByRole('menu', { name: 'Actions for Harbour ferry' })).toBeVisible()
  await expect(item(page, 'Copy')).toBeFocused()
  // The page behind is out of reach.
  await expect(page.getByRole('main')).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Share')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Move')).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(row(page)).toBeFocused()

  await actions.focus()
  await page.keyboard.press('Enter')
  await expect(item(page, 'Copy')).toBeFocused()
  await page.keyboard.press('d')
  await expect(item(page, 'Delete')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status(page)).toHaveText('Taps 0, last action delete Harbour ferry')
  await expect(row(page)).toHaveCount(0)
})

test('a right-click opens the menu at the pointer, and a left-click outside closes it', async ({ page, isMobile }) => {
  const box = (await row(page).boundingBox())!
  await row(page).click({ button: 'right', position: { x: 60, y: 20 } })
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await settled(page)
  await expect(page.locator('[data-slot=context-menu-preview]')).toHaveCount(0)
  const at = (await menu.boundingBox())!
  expect(Math.abs(at.x - box.x - 60)).toBeLessThan(3)
  expect(Math.abs(at.y - box.y - 20)).toBeLessThan(3)
  if (!isMobile) {
    await page.mouse.click(5, 300)
    await expect(menu).toHaveCount(0)
    await expect(status(page)).toHaveText('Taps 0, last action none')
    await row(page).click({ button: 'right' })
  }
  await item(page, 'Share').click()
  await expect(status(page)).toHaveText('Taps 0, last action share Harbour ferry')
})

test('a compact menu scrolls in a short desktop viewport', async ({ page, isMobile }) => {
  test.skip(isMobile)
  await row(page).click({ button: 'right' })
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await settled(page)
  await page.setViewportSize({ width: 900, height: 110 })
  await expect.poll(() => menu.evaluate((el) => el.clientHeight < el.scrollHeight)).toBe(true)
  await item(page, 'Delete').scrollIntoViewIfNeeded()
  await expect(item(page, 'Delete')).toBeInViewport()
  expect(await menu.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
})
