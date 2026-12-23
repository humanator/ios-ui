import { expect, test } from '@playwright/test'
import { swipe } from './touch'

test.beforeEach(async ({ page }) => {
  await page.goto('./#glass-controls')
  await expect(page.locator('#glass-controls')).toBeVisible()
})

test('switch, range and group expose native keyboard and form behaviour', async ({ page }) => {
  const toggle = page.getByRole('switch', { name: 'Silent mode' })
  await expect(page.getByRole('switch', { name: 'Disabled' })).toBeDisabled()
  await toggle.focus()
  await toggle.press('Space')
  await expect(toggle).toBeChecked()
  await page.getByText('Silent mode', { exact: true }).click()
  await expect(toggle).not.toBeChecked()
  const volume = page.getByRole('slider', { name: 'Volume' })
  await volume.press('ArrowRight')
  await expect(volume).toHaveValue('41')
  await volume.press('End')
  await expect(volume).toHaveValue('100')
  await volume.press('Home')
  await expect(volume).toHaveValue('0')
  const group = page.getByRole('radiogroup', { name: 'View' })
  const week = group.getByRole('radio', { name: 'Week' })
  await expect(week).toBeChecked()
  await week.press('ArrowRight')
  await expect(group.getByRole('radio', { name: 'Month' })).toBeChecked()
  await expect(group.getByRole('radio', { name: 'Month' })).toBeFocused()
  const values = await page.locator('#glass-controls').evaluate(el => {
    const form = document.createElement('form')
    form.id = 'test-controls'
    document.body.append(form)
    el.querySelectorAll('input').forEach(input => input.setAttribute('form', form.id))
    return Object.fromEntries(new FormData(form))
  })
  expect(values).toEqual({ notifications: 'on', volume: '0', temperature: '20', copies: '2', bags: '2', view: 'Month' })
})

test('track dragging, reversal, cancellation and RTL isolate the active lens', async ({ page }) => {
  const silent = page.getByRole('switch', { name: 'Silent mode' })
  const enabled = page.getByRole('switch', { name: 'Notifications' })
  await swipe(silent, { dx: 22, cancel: true })
  await expect(silent).not.toBeChecked()
  await swipe(silent, { dx: 23 })
  await expect(silent).toBeChecked()
  await swipe(silent, { dx: -22, reverse: 42 })
  await expect(silent).toBeChecked()
  await expect(enabled).toBeChecked()
  const week = page.getByRole('radio', { name: 'Week' })
  await swipe(week, { dx: 90, cancel: true })
  await expect(week).toBeChecked()
  await page.locator('#glass-controls').evaluate(el => el.setAttribute('dir', 'rtl'))
  await swipe(week, { dx: 90 })
  await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked()
  await swipe(silent, { dx: 23 })
  await expect(silent).not.toBeChecked()
  await expect(page.locator('[data-slot=tab-glass]')).toHaveCount(1)
  await expect(page.locator('#glass-controls canvas')).toHaveCount(0)
})

test('only the pressed thumb lifts and Reduce Motion restores its resting size', async ({ page, isMobile }) => {
  const toggle = page.getByRole('switch', { name: 'Notifications' })
  const lens = page.locator('[data-slot=switch] [data-slot=glass-lens]').first()
  const down = { isPrimary: true, pointerId: 18, pointerType: 'touch', button: 0, clientX: 300 }
  await toggle.dispatchEvent('pointerdown', down)
  if (isMobile) await expect.poll(async () => (await lens.boundingBox())!.width).toBeGreaterThan(55)
  else {
    await expect(toggle).toHaveCSS('width', '54px')
    await expect(lens).toHaveCSS('width', '32px')
    await expect(page.locator('[data-slot=stepper]').first()).toHaveCSS('height', '24px')
  }
  expect((await page.locator('[data-slot=slider] [data-slot=glass-lens]').first().boundingBox())!.width).toBeCloseTo(isMobile ? 36 : 24)
  await page.emulateMedia({ reducedMotion: 'reduce', contrast: 'more' })
  await expect.poll(async () => (await lens.boundingBox())!.width).toBeCloseTo(isMobile ? 36 : 32)
  await toggle.dispatchEvent('pointercancel', down)
  await expect(toggle).toBeChecked()
})

test('a slow slider drag cannot select the neighbouring disabled label', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  const disabled = page.getByText('Disabled', { exact: true }).filter({ has: page.getByRole('switch') })
  const volume = page.getByRole('slider', { name: 'Volume' })
  await volume.scrollIntoViewIfNeeded()
  const rect = (await volume.boundingBox())!
  const y = rect.y + rect.height / 2
  await page.mouse.move(rect.x + 18 + (rect.width - 36) * 0.4, y)
  await page.mouse.down()
  await expect(disabled).toHaveCSS('-webkit-user-select', 'none')
  await page.mouse.move(rect.x + rect.width * 0.85, y, { steps: 30 })
  await page.mouse.up()
  expect(Number(await volume.inputValue())).toBeGreaterThan(70)
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('')
  await expect(page.locator('body')).not.toHaveCSS('-webkit-user-select', 'none')
})
