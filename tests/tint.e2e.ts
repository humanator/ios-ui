import { expect, test, type Page } from '@playwright/test'
import { TINTS } from '../demo/components/tints'

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const tab = (page: Page) => page.locator('[data-slot=tab-bar] [aria-current=page]')

test('blue is the default', async ({ page, colorScheme }) => {
  await page.goto('./theme/')
  await expect(page.getByRole('radio', { name: 'Blue' })).toBeChecked()
  await expect(tab(page)).toHaveCSS('color', rgb(colorScheme === 'dark' ? '#0091ff' : '#0088ff'))
})

for (const tint of TINTS) {
  test(`${tint.name} applies to every tab and survives a reload`, async ({ page, colorScheme }) => {
    const color = rgb(colorScheme === 'dark' ? tint.dark : tint.light)
    await page.goto('./theme/')
    const swatch = page.getByRole('radio', { name: new RegExp(`^${tint.name}$`, 'i') })
    await expect(swatch).toHaveCSS('background-color', color)
    await swatch.check()
    await expect(tab(page)).toHaveCSS('color', color)
    await page.getByRole('link', { name: 'Controls' }).click()
    await expect(tab(page)).toHaveText('Controls')
    await expect(tab(page)).toHaveCSS('color', color)
    await page.reload()
    await expect(tab(page)).toHaveCSS('color', color)
  })
}

test('an unknown saved tint falls back to blue', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ios-ui-tint', 'plaid'))
  await page.goto('./theme/')
  await expect(page.getByRole('radio', { name: 'Blue' })).toBeChecked()
})

test('the picker works when storage is blocked', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError') } })
  )
  await page.goto('./theme/')
  await page.getByRole('radio', { name: 'Green' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-tint', 'green')
})

test('a tint tapped before the scripts are ready still applies', async ({ page }) => {
  let scriptsReady = () => {}
  const ready = new Promise<void>((resolve) => (scriptsReady = resolve))
  await page.route('**/*.js', async (route) => {
    await ready
    await route.continue()
  })
  await page.goto('./theme/', { waitUntil: 'commit' })
  await page.getByRole('radio', { name: 'Green' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-tint', 'blue')
  scriptsReady()
  await expect(page.locator('html')).toHaveAttribute('data-tint', 'green')
})

test('the tint follows the device when it changes', async ({ page }) => {
  await page.goto('./theme/')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(tab(page)).toHaveCSS('color', 'rgb(0, 136, 255)')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(tab(page)).toHaveCSS('color', 'rgb(0, 145, 255)')
})

test('shows which pointer the device has', async ({ page, isMobile }) => {
  await page.goto('./theme/')
  await expect(page.getByTestId('fine-pointer')).toHaveText(isMobile ? 'false' : 'true')
})

test('tints and colour names fit their cells at doubled text size', async ({ page }) => {
  await page.goto('./theme/')
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  const labels = page.locator('fieldset label, [data-testid^="color-"] + span')
  expect(await labels.count()).toBeGreaterThan(TINTS.length)
  const clipped = await labels.evaluateAll((items) => items.filter((el) => {
    const cell = el.getBoundingClientRect()
    const swatch = el.querySelector('input')?.getBoundingClientRect()
    const text = document.createRange()
    text.selectNodeContents(el.lastChild!)
    const name = text.getBoundingClientRect()
    return name.height > parseFloat(getComputedStyle(el).lineHeight) ||
      name.left < cell.left || name.right > cell.right ||
      (swatch && (swatch.left < cell.left || swatch.right > cell.right))
  }).map((el) => el.textContent))
  expect(clipped).toEqual([])
})

test('Increase Contrast uses the native warning and secondary label colours', async ({ page, colorScheme }) => {
  await page.emulateMedia({ contrast: 'more' })
  await page.goto('./theme/')
  const dark = colorScheme === 'dark'
  await expect(page.getByTestId('color-warning')).toHaveCSS('background-color', rgb(dark ? '#ffa056' : '#c55300'))
  await expect(page.getByTestId('color-muted-foreground')).toHaveCSS(
    'background-color', dark ? 'rgba(235, 235, 245, 0.7)' : 'rgba(60, 60, 67, 0.8)'
  )
})
