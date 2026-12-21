import { expect, test } from '@playwright/test'

test('selection and save work without a vibration API', async ({ page }) => {
  await page.goto('./stress/haptics/')
  await expect(page.getByText('Browser · Vibration API unavailable')).toBeVisible()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Bus' }).click()
  await expect(page.getByRole('button', { name: 'Bus' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Save trip' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved 1 · Unavailable')
})

test('standalone probe is opt-in and never vibrates for repeated selections or unrelated actions', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(navigator, 'vibrate', { value: (duration: number) => {
      const root = document.documentElement
      root.dataset.requests = (root.dataset.requests ?? '') + duration + ','
      if (duration === 20) throw new Error('blocked')
      return true
    } })
  })
  await page.goto('./stress/haptics/')
  await expect(page.getByText('Standalone · Vibration API available')).toBeVisible()
  await page.getByRole('button', { name: 'Save trip' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved 1 · Off')
  await page.getByRole('checkbox').check()
  const bus = page.getByRole('button', { name: 'Bus' })
  await bus.click()
  await bus.click()
  await page.getByRole('textbox').fill('Device notes')
  await expect(page.locator('html')).toHaveAttribute('data-requests', '10,')
  await page.getByRole('button', { name: 'Save trip' }).press('Enter')
  await expect(page.getByRole('status')).toHaveText('Saved 2 · Request blocked')
  await expect(page.locator('html')).toHaveAttribute('data-requests', '10,20,')
})
