import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./stress/lifecycle/')
  await expect(page.locator('main:visible header > div').first()).toHaveCSS('--collapse', /\d/)
})

test('cached headers use the restored scroll position on the first visible frame', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  for (const y of [120, 0, 120, 0]) {
    for (const index of [1, 2, 0]) {
      const opacity = await page.getByText('Tab ' + index, { exact: true }).evaluate((button, { index, y }) => {
        window.scrollTo(0, y)
        ;(button as HTMLElement).click()
        return new Promise<string>(resolve => requestAnimationFrame(() => {
          const title = document.querySelectorAll('[data-slot=bar-title]')[index]
          resolve(title.getClientRects().length ? getComputedStyle(title.parentElement!).opacity : 'hidden')
        }))
      }, { index, y })
      expect(opacity).toBe(y ? '1' : '0')
    }
  }
})

test('disabling a drag discards the preview and pending activation', async ({ page }) => {
  const input = page.getByRole('switch')
  const lens = page.locator('[data-slot=glass-lens]')
  const box = (await input.boundingBox())!
  await page.mouse.move(box.x + 4, box.y + 10)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 4, box.y + 10)
  await expect(lens).toHaveAttribute('data-pressed', 'true')
  const toggle = page.getByText('Disable')
  await toggle.dispatchEvent('click')
  await expect(input).toBeDisabled()
  await expect(lens).not.toHaveAttribute('data-pressed')
  await toggle.dispatchEvent('click')
  await expect(input).toBeEnabled()
  await page.mouse.up()
  await expect(input).not.toBeChecked()
  await input.click()
  await expect(input).toBeChecked()
})

test('desktop alerts discover, override or omit the app icon', async ({ page, isMobile }) => {
  test.skip(isMobile)
  await page.getByText('Alert 0').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('img')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)

  await page.evaluate(() => {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'apple-touch-icon', href: '/icon.png' }))
  })
  for (const index of [0, 1, 2]) {
    await page.getByText('Alert ' + index).click()
    await expect(dialog).toBeVisible()
    if (index === 0) await expect(dialog.locator('img')).toHaveAttribute('src', /icon.png$/)
    else await expect(dialog.locator('img')).toHaveCount(0)
    await expect(dialog.getByText('Custom icon')).toHaveCount(index === 1 ? 1 : 0)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  }
})
