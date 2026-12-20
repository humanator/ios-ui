import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('refresh experiment is opt-in, stops and exports draws independently of presentation', async ({ page, isMobile, colorScheme }) => {
  test.skip(!isMobile || colorScheme !== 'light')
  await page.goto('./stress/')
  await page.getByText('Device test and export').click()
  await page.getByText('Compare main-thread and worker draws').click()
  const start = page.getByRole('button', { name: 'Run 6-second test' })
  await expect(start).toBeVisible()
  expect(page.workers()).toHaveLength(0)
  await start.click()
  await expect.poll(() => page.workers().length).toBe(1)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect.poll(() => page.workers().length).toBe(0)
  await start.click()
  await expect(page.getByRole('status')).toContainText('Drag across')
  const canvas = page.locator('canvas').first()
  await page.waitForTimeout(300)
  for (const x of [75, 120, 180]) {
    await canvas.dispatchEvent('pointermove', { clientX: x, isPrimary: true, buttons: 1, pointerType: 'touch' })
  }
  await expect(page.getByRole('status')).toHaveText('Complete', { timeout: 12000 })
  await expect.poll(() => page.workers().length).toBe(0)
  const download = page.waitForEvent('download')
  await page.getByText('Export JSON').click()
  const report = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  expect(report.main.draws).toBeGreaterThan(0)
  expect(report.worker.draws).toBeGreaterThan(0)
  expect(report.worker.draws).toBeLessThanOrEqual(720)
  expect(report.moves).toBe(3)
  expect(report.presentedHz).toBeNull()
})

test('unavailable worker leaves a usable main-thread comparison', async ({ page, isMobile, colorScheme }) => {
  test.skip(!isMobile || colorScheme !== 'dark')
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', { value: undefined })
  })
  await page.goto('./stress/refresh/')
  await page.getByRole('button', { name: 'Run 6-second test' }).click()
  await expect(page.getByRole('status')).toContainText('Worker unavailable')
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeVisible({ timeout: 11000 })
  await expect(page.getByText(/draws\/s/)).toHaveCount(1)
  expect(page.workers()).toHaveLength(0)
})
