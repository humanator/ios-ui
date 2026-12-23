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

test('desktop steppers respect civil values and range limits', async ({ page, isMobile }) => {
  const date = page.getByLabel('Date', { exact: true })
  const label = date.locator('xpath=ancestor::label')
  const down = label.getByRole('button', { name: 'Decrement' })
  if (isMobile) {
    await expect(down).toHaveCount(0)
    return
  }
  await down.click()
  await expect(date).toHaveValue('2028-02-28')
  const up = label.getByRole('button', { name: 'Increment' })
  await up.click()
  await up.click()
  await expect(date).toHaveValue('2028-02-29')
  const time = page.getByLabel('Time', { exact: true })
  await time.locator('xpath=ancestor::label').getByRole('button', { name: 'Increment' }).click()
  await expect(time).toHaveValue('17:31')
})
