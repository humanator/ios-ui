import { expect, test } from '@playwright/test'

test('toolbar pairs follow native bridge heights and separate without replacing buttons', async ({ page, isMobile }) => {
  await page.goto('./glass/groups/')
  const pairs = page.locator('[data-slot=toolbar-pair]')
  await expect(pairs.first().locator('path')).toHaveAttribute('d', /^M/)
  if (isMobile) {
    const heights = await pairs.evaluateAll(rows => rows.slice(0, 9).map(row => {
      const path = row.querySelector('path')!
      const x = row.clientWidth / 2
      return Array.from({ length: 48 }, (_, y) => path.isPointInFill(new DOMPoint(x, y + .5))).filter(Boolean).length
    }))
    // iOS 27.3, 48pt capsules with GlassEffectContainer(spacing: 32).
    const native = [34, 30, 24, 18, 2, 0, 0, 0, 0]
    heights.forEach((height, i) => expect(Math.abs(height - native[i])).toBeLessThanOrEqual(3))
  }

  const path = pairs.last().locator('path')
  const toggle = pairs.last().getByRole('button').first()
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(path).toHaveAttribute('d', /ZM/)
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(path).not.toHaveAttribute('d', /ZM/)
  await page.emulateMedia({ reducedMotion: 'reduce', contrast: 'more' })
  await expect(pairs.last().locator('[data-glass-ignore] > div')).toHaveCSS('backdrop-filter', 'none')
  await toggle.click()
  await expect(path).toHaveAttribute('d', /ZM/)
})
