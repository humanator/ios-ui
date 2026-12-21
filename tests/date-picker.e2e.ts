import { expect, test } from '@playwright/test'

test.use({ timezoneId: 'Australia/Sydney' })
test.beforeEach(({ page }) => page.goto('./forms/'))

test('native constraints, leap dates and invalid input', async ({ page }) => {
  const date = page.getByLabel('Date', { exact: true })
  await expect(date).toHaveValue('2028-02-29')
  await date.fill('2028-01-31')
  expect(await date.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true)
  await date.fill('2028-03-01')
  expect(await date.evaluate((el: HTMLInputElement) => el.validity.rangeOverflow)).toBe(true)
  await date.evaluate((el: HTMLInputElement) => { el.value = '2027-02-29' })
  await expect(date).toHaveValue('')
  await date.fill('2028-02-29')
  expect(await date.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(true)
})

test('local values preserve skipped and repeated Sydney wall times', async ({ page }) => {
  const departure = page.getByLabel('Departure', { exact: true })
  for (const local of ['2028-10-01T02:30', '2028-04-02T02:30']) {
    await departure.fill(local)
    await departure.blur()
    await expect(departure).toHaveValue(local)
  }
})

test('keyboard focus and dismissal preserve an unchanged selection', async ({ page }) => {
  const time = page.getByLabel('Time', { exact: true })
  await time.focus()
  await expect(time).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(time).toHaveValue('17:30')
  await time.fill('00:05')
  await page.keyboard.press('Tab')
  await expect(time).toHaveValue('00:05')
})
