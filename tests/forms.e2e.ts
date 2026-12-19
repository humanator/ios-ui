import { expect, test } from '@playwright/test'

test.beforeEach(({ page }) => page.goto('./forms/'))

test('the form sheet is a bottom sheet on a phone and a centred dialog with a mouse', async ({ page, isMobile }) => {
  await page.getByRole('button', { name: 'New trip' }).click()
  const box = async () => (await page.getByRole('dialog').boundingBox())!
  const { width, height } = page.viewportSize()!
  if (isMobile) await expect.poll(async () => Math.round(height - (await box()).y - (await box()).height)).toBe(6)
  else await expect.poll(async () => Math.round((await box()).x + (await box()).width / 2)).toBe(width / 2)
})

test('Save needs a name, then adds the trip', async ({ page }) => {
  await page.getByRole('button', { name: 'New trip' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled()
  await sheet.getByLabel('Name').fill('Coast')
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByTestId('saved-trip')).toHaveText('Coast')
})

test('cancelling keeps nothing', async ({ page, isMobile }) => {
  await page.getByRole('button', { name: 'New trip' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Name').fill('Coast')
  await sheet.getByRole('button', { name: isMobile ? 'Cancel' : 'Close' }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByTestId('saved-trip')).toHaveText('None')
  await page.getByRole('button', { name: 'New trip' }).click()
  await expect(page.getByRole('dialog').getByLabel('Name')).toHaveValue('')
})

test('the dialog opens and closes', async ({ page }) => {
  await page.getByRole('button', { name: 'Open dialog' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('fields come in every layout', async ({ page }) => {
  for (const layout of ['vertical', 'horizontal', 'responsive'])
    await expect(page.locator(`[data-slot=field][data-orientation=${layout}]`).first()).toBeVisible()
  await expect(page.getByRole('group', { name: 'Reminders' })).toBeVisible()
  await expect(page.locator('[data-slot=field-separator]')).toBeVisible()
})

test('an invalid field shows its message', async ({ page }) => {
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert').filter({ hasText: 'Enter an email address' })).toBeVisible()
})

test('alert actions share a row and stack when text doubles', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch layout only')
  await page.getByRole('button', { name: 'Open dialog' }).click()
  const dialog = page.getByRole('dialog')
  const keep = dialog.getByRole('button', { name: 'Keep it' })
  const remove = dialog.getByRole('button', { name: 'Delete' })
  await expect(keep).toHaveCSS('height', '48px')
  await expect.poll(async () => (await keep.boundingBox())!.width).toBe(128)
  expect((await keep.boundingBox())!.y).toBe((await remove.boundingBox())!.y)
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  await expect.poll(async () => (await remove.boundingBox())!.y).toBeGreaterThan((await keep.boundingBox())!.y)
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await remove.click()
  await expect(dialog).toBeHidden()
})

test('the touch alert blurs the backdrop under a translucent fill', async ({ page, isMobile, colorScheme }) => {
  test.skip(!isMobile, 'touch layout only')
  await page.getByRole('button', { name: 'Open dialog' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveCSS('backdrop-filter', /blur\(\d+px\)/)
  if (colorScheme === 'light') {
    await expect(dialog).toHaveCSS('background-color', 'rgba(245, 245, 245, 0.6)')
  } else {
    await expect(dialog).toHaveCSS('background-color', /rgba\(0, 0, 0, 0\.39/)
    await expect(dialog).toHaveCSS('background-image', /linear-gradient\(rgba\(255, 255, 255, 0\.04/)
  }
})

test('touch editors and menu pickers match the iOS 27.2 row insets', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch layout only')
  for (const control of ['Notes', 'Locked notes', 'Short notes', 'Transport', 'Seat']) {
    const field = page.getByLabel(control, { exact: true })
    const layout = await field.evaluate(el => {
      const editor = el.tagName === 'TEXTAREA'
      const row = editor ? el : el.closest('[data-slot=select-container]')!.parentElement!
      const group = row.parentElement!
      const box = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      return {
        start: box.left - group.getBoundingClientRect().left + parseFloat(style.paddingLeft),
        top: editor ? parseFloat(style.paddingTop) : box.top - row.getBoundingClientRect().top,
        height: row.clientHeight,
      }
    })
    if (control === 'Transport' || control === 'Seat') {
      expect(layout).toEqual({ start: 32, top: 10, height: 64 })
    } else {
      expect(layout).toEqual({ start: 25, top: 22, height: 68 })
    }
  }
})

test('touch validation stays inside the editor and picker arrows follow the value', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch layout only')
  const invalid = page.getByLabel('Short notes')
  await expect(invalid).toHaveAttribute('aria-invalid', 'true')
  await expect(invalid).not.toHaveCSS('box-shadow', /0px 0px 0px 2px/)
  const picker = page.getByLabel('Transport')
  const arrows = picker.locator('..').locator('svg')
  for (const value of ['Car', 'Plane']) {
    await picker.selectOption(value)
    const control = (await picker.boundingBox())!
    const icon = (await arrows.boundingBox())!
    expect(Math.abs(control.x + control.width - icon.x - icon.width)).toBeLessThan(1)
  }
})

test('a menu selection updates both the standalone control and the sheet value', async ({ page }) => {
  const transport = page.getByLabel('Transport')
  await transport.selectOption('Plane')
  await expect(transport).toHaveValue('Plane')
  await page.getByRole('button', { name: 'New trip' }).click()
  const type = page.getByRole('dialog').getByLabel('Type', { exact: true })
  await type.selectOption('Holiday')
  await expect(type).toHaveValue('Holiday')
})

test('notes grow with their contents and locked notes stay disabled', async ({ page }) => {
  const notes = page.getByRole('textbox', { name: 'Notes', exact: true })
  const initial = (await notes.boundingBox())!.height
  await notes.fill('Passport\nTickets\nCharger\nHeadphones\nUmbrella')
  await expect.poll(async () => (await notes.boundingBox())!.height).toBeGreaterThan(initial)
  await expect(page.getByLabel('Locked notes')).toBeDisabled()
})
