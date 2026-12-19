import { expect, test } from '@playwright/test'
import { swipe } from './touch'

const order = ['Passport', 'Charger', 'Headphones', 'Umbrella']

test.beforeEach(({ page }) => page.goto('./lists/'))

test.describe('with a finger', () => {
  test.skip(({ isMobile }) => !isMobile, 'swiping is touch only')

  test('a short swipe shows the button, which deletes', async ({ page }) => {
    const rows = page.getByTestId('packing-list').getByRole('listitem')
    await swipe(rows.filter({ hasText: 'Charger' }), { dx: -100 })
    await expect(rows).toHaveCount(4)
    await rows.filter({ hasText: 'Charger' }).getByRole('button', { name: 'Delete' }).click()
    await expect(rows).toHaveCount(3)
  })

  test('a partial swipe snaps open and a reverse drag closes it', async ({ page }) => {
    const row = page.getByTestId('packing-list').getByRole('listitem').first()
    await swipe(row, { dx: -250, fromX: 300 })
    await expect(row.locator('[data-swiped]')).toBeVisible()
    await expect(row.getByRole('button', { name: 'Delete' })).toBeVisible()
    // The centre of the row is briefly uncovered while it slides back from -250.
    const content = row.locator('[data-swiped] > div')
    await expect.poll(async () => {
      const start = (await row.boundingBox())!.x
      return Math.round(start - (await content.boundingBox())!.x)
    }).toBe(107)
    await swipe(row, { dx: 107 })
    await expect(row.locator('[data-swiped]')).toHaveCount(0)
    await expect(row).toContainText('Passport')
  })

  for (const sign of [-1, 1]) {
    test(`a short drag opens and a reverse drag closes (direction ${sign})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const row = page.getByTestId('packing-list').getByRole('listitem').first()
      const open = row.locator('[data-swiped]')
      for (const speed of [270, 1500]) {
        const timing = { speed, hold: speed === 270 ? 250 : 0 }
        await swipe(row, { dx: sign * 15, ...timing })
        await expect(open).toHaveCount(0)
        await swipe(row, { dx: sign * 25, ...timing })
        await expect(open).toHaveCount(1)
        await swipe(row, { dx: -sign * 15, ...timing })
        await expect(open).toHaveCount(1)
        await swipe(row, { dx: -sign * 25, ...timing })
        await expect(open).toHaveCount(0)
      }
    })
  }

  for (const [width, leftOpen, leftRun, rightOpen, rightRun] of [
    [370, 290, 334, 204, 224],
    [336, 241, 266, 184, 204],
    [286, 207, 232, 155, 175],
  ]) {
    test(`full swipes on a ${width}px row`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const list = page.getByTestId('packing-list')
      await list.evaluate((el, width) => { el.style.width = width + 'px' }, width)
      const rows = list.getByRole('listitem')
      const { x } = (await rows.first().boundingBox())!
      for (const speed of [270, 1500]) {
        const timing = { speed, hold: speed === 270 ? 250 : 0 }
        const row = rows.first()
        await swipe(row, { dx: rightOpen, fromX: x + 35, ...timing })
        await expect(row.getByRole('button', { name: 'Packed' })).toBeVisible()
        await swipe(row, { dx: -35 })
        await swipe(row, { dx: rightRun, fromX: x + 35, ...timing, repeatRelease: true })
        await expect(row.getByRole('checkbox')).toBeChecked()
        await swipe(row, { dx: -leftOpen, fromX: x + width - 35, ...timing })
        await expect(row.getByRole('button', { name: 'Delete' })).toBeVisible()
        await swipe(row, { dx: 35 })
        await swipe(row, { dx: -leftRun, fromX: x + width - 35, ...timing })
        await expect(rows).toHaveCount(speed === 270 ? 3 : 2)
      }
    })
  }

  test('an interrupted spring resumes from its visible position', async ({ page }) => {
    const row = page.getByTestId('packing-list').getByRole('listitem').first()
    await swipe(row, { dx: -25 })
    const content = row.locator('[data-swiped] > div')
    await content.evaluate((el) => {
      const spring = el.getAnimations().find((a) => (a as CSSTransition).transitionProperty === 'transform')!
      spring.pause()
      spring.currentTime = 100
    })
    // At 100ms the row has travelled about 36% of the way from -25 to -107.
    const start = (await row.boundingBox())!.x
    expect(start - (await content.boundingBox())!.x).toBeCloseTo(54.52, 0)
    // -55 - 158 stays open. Jumping to the -107 target first would delete.
    await swipe(row, { dx: -158, fromX: 184 })
    await expect(content).toBeVisible()
    await expect(row).toContainText('Passport')
  })

  test('reversing before release disarms a full swipe', async ({ page }) => {
    const row = page.getByTestId('packing-list').getByRole('listitem').first()
    await swipe(row, { dx: 280, reverse: -270, hold: 0 })
    await expect(row.locator('[data-swiped]')).toHaveCount(0)
    await expect(row.getByRole('checkbox')).not.toBeChecked()
  })

  test('a cancelled full swipe leaves the row in place', async ({ page }) => {
    const row = page.getByTestId('packing-list').getByRole('listitem').first()
    await swipe(row, { dx: -260, fromX: 300, cancel: true, repeatRelease: true })
    await expect(row.locator('[data-swiped]')).toHaveCount(0)
    await expect(row).toContainText('Passport')
  })

  test('a long swipe left deletes, and Undo puts the last one back', async ({ page }) => {
    const rows = page.getByTestId('packing-list').getByRole('listitem')
    await swipe(rows.filter({ hasText: 'Charger' }), { dx: -260, fromX: 300 })
    await swipe(rows.filter({ hasText: 'Headphones' }), { dx: -260, fromX: 300 })
    await expect(rows).toHaveCount(2)
    await page.getByRole('button', { name: 'Undo' }).first().click()
    await expect(rows).toContainText(['Passport', 'Headphones', 'Umbrella'])
  })

  test('a long swipe right marks it packed', async ({ page }) => {
    const row = page.getByTestId('packing-list').getByRole('listitem').filter({ hasText: 'Passport' })
    await swipe(row, { dx: 260, repeatRelease: true })
    await expect(row.getByRole('checkbox')).toBeChecked()
  })

  for (const [name, move] of [
    ['a vertical drag', { dx: -100, dy: 220 }],
    ['a swipe from the screen edge', { dx: 260, fromX: 20 }],
  ] as const) {
    test(`${name} leaves the row alone`, async ({ page }) => {
      const rows = page.getByTestId('packing-list').getByRole('listitem')
      await swipe(rows.first(), move)
      await expect(page.locator('[data-swiped]')).toHaveCount(0)
      await expect(rows).toContainText(order)
      await expect(rows.first().getByRole('checkbox')).not.toBeChecked()
    })
  }
})

test('every swipe action also works without swiping', async ({ page }) => {
  const rows = page.getByTestId('packing-list').getByRole('listitem')
  await rows.first().getByRole('checkbox').click()
  await expect(rows.first().getByRole('checkbox')).toBeChecked()
  await page.getByRole('button', { name: 'Remove Umbrella' }).click()
  await expect(rows).toHaveCount(3)
})

for (const [name, size] of [
  ['', undefined],
  [' on a wide screen', { width: 820, height: 1180 }],
  [' on its side', { width: 874, height: 402 }],
] as const) {
  test(`a toast leaves the tab bar clear${name}`, async ({ page }) => {
    if (size) await page.setViewportSize(size)
    await page.getByRole('button', { name: 'Plain' }).click()
    const toast = page.locator('[data-sonner-toast]')
    const bar = (await page.locator('[data-slot=tab-bar]').boundingBox())!
    const overlaps = async () => {
      const box = (await toast.boundingBox())!
      return box.y < bar.y + bar.height && box.y + box.height > bar.y
    }
    await expect(toast).toHaveAttribute('data-mounted', 'true')
    await toast.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    expect(await overlaps()).toBe(false)
  })
}

test('a toast uses the regular mobile gap without a tab bar', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only')
  await page.locator('[data-slot=tab-bar]').evaluate((bar) => bar.remove())
  await page.getByRole('button', { name: 'Plain' }).click()
  await expect(page.locator('[data-sonner-toaster]')).toHaveCSS('bottom', '16px')
})
