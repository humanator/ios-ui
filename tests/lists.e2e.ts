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

  test('a long swipe left deletes, and Undo puts the last one back', async ({ page }) => {
    const rows = page.getByTestId('packing-list').getByRole('listitem')
    await swipe(rows.filter({ hasText: 'Charger' }), { dx: -220 })
    await swipe(rows.filter({ hasText: 'Headphones' }), { dx: -220 })
    await expect(rows).toHaveCount(2)
    await page.getByRole('button', { name: 'Undo' }).first().click()
    await expect(rows).toContainText(['Passport', 'Headphones', 'Umbrella'])
  })

  test('a long swipe right marks it packed', async ({ page }) => {
    const row = page.getByTestId('packing-list').getByRole('listitem').filter({ hasText: 'Passport' })
    await swipe(row, { dx: 220 })
    await expect(row.getByRole('checkbox')).toBeChecked()
  })

  for (const [name, move] of [
    ['a vertical drag', { dx: -100, dy: 220 }],
    ['a swipe from the screen edge', { dx: 220, fromX: 20 }],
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
