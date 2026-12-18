import { expect, test } from '@playwright/test'

const variants = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link']
const sizes = ['xs', 'sm', 'default', 'lg', 'icon-xs', 'icon-sm', 'icon', 'icon-lg']

test.beforeEach(({ page }) => page.goto('./'))

test('shows every button and badge variant', async ({ page }) => {
  for (const v of variants) {
    await expect(page.getByTestId(`button-${v}`)).toBeVisible()
    await expect(page.getByTestId(`badge-${v}`)).toBeVisible()
  }
  for (const s of sizes) await expect(page.getByTestId(`button-${s}`).first()).toBeVisible()
})

test('a disabled button and checkbox do nothing', async ({ page }) => {
  await expect(page.getByTestId('button-disabled')).toBeDisabled()
  await expect(page.getByRole('checkbox', { name: 'Unavailable' })).toBeDisabled()
})

test('a checkbox toggles from its label', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Window seat' })
  await page.getByText('Window seat', { exact: true }).click()
  await expect(box).toBeChecked()
  await page.getByText('Window seat', { exact: true }).click()
  await expect(box).not.toBeChecked()
})

test('the collapsible opens and closes', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'More details' })
  await trigger.click()
  await expect(page.getByTestId('collapsible-content')).toBeVisible()
  await trigger.click()
  await expect(page.getByTestId('collapsible-content')).toBeHidden()
})
