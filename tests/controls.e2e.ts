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

test('the disabled button suppresses clicks', async ({ page }) => {
  const button = page.getByTestId('button-disabled')
  await expect(button).toBeDisabled()
  const clicked = await button.evaluate((el: HTMLButtonElement) => {
    let fired = false
    el.addEventListener('click', () => { fired = true }, { once: true })
    el.click()
    return fired
  })
  expect(clicked).toBe(false)
})

test('the disabled checkbox is dimmed and stays unchecked when its label is clicked', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Unavailable' })
  await expect(box).toBeDisabled()
  await expect(box).toHaveCSS('opacity', '0.5')
  await expect(page.getByTestId('checkbox')).toHaveCSS('opacity', '1')
  await expect(box).not.toBeChecked()
  // Playwright normally waits for the label's control to become enabled before clicking.
  await page.getByText('Unavailable', { exact: true }).click({ force: true })
  await expect(box).not.toBeChecked()
})

test('a checkbox toggles from its label', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Window seat' })
  await page.getByText('Window seat', { exact: true }).click()
  await expect(box).toBeChecked()
  await expect(box.locator('[data-slot=checkbox-indicator]')).toBeVisible()
  const tint = await page.getByTestId('button-default').evaluate((el) => getComputedStyle(el).backgroundColor)
  await expect(box).toHaveCSS('background-color', tint)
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

test('a disclosure can reverse from the keyboard and respects Reduce Motion', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'More details' })
  const panel = page.getByTestId('collapsible-content')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Space')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await trigger.click()
  await expect(panel).toHaveCSS('transition-duration', '0s')
  await expect(panel).toBeVisible()
})
