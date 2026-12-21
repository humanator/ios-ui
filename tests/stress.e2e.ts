import { expect, test } from '@playwright/test'

test('the stress test keeps refraction on for 1,000 rows and exports both passes', async ({ page, isMobile, colorScheme }) => {
  test.skip(!isMobile || colorScheme !== 'light', 'one timed run on touch WebKit')
  test.setTimeout(45000)
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('./stress/')
  const canvas = page.locator('[data-slot=tab-glass]')
  const start = page.getByRole('button', { name: 'Compare both' })
  const stopGlass = page.getByRole('button', { name: /Stop · HTML glass/ })
  await expect(canvas).toHaveAttribute('data-backdrop', 'html')

  // Check both starting orders before sustained scrolling can trigger timing
  // fallback. Changing row count doesn't reset the renderer's quality level.
  await page.getByRole('button', { name: '50 rows' }).click()
  await expect(page.locator('#stress-feed li')).toHaveCount(50)
  await expect(canvas).toHaveAttribute('data-backdrop', 'html')
  await start.click()
  await page.getByRole('button', { name: /Stop · CSS blur/ }).click()
  await expect(canvas).toHaveAttribute('data-backdrop', 'html')
  await start.click()
  await stopGlass.click()
  await expect(start).toBeVisible()
  await expect(page.locator('#stress-feed')).not.toHaveAttribute('inert')

  await page.getByRole('button', { name: '1000 rows' }).click()
  await expect(page.locator('#stress-feed li')).toHaveCount(1000)
  await expect(canvas).toHaveAttribute('data-backdrop', 'html')
  await start.click()
  await expect(canvas).toBeHidden()
  await expect(page.getByRole('button', { name: '500 rows' })).toBeDisabled()
  // A missing locator in expect() snapshots the entire accessibility tree.
  // At 1,000 rows that can block the pass's 750 ms warm-up. waitFor skips the snapshot.
  await stopGlass.waitFor({ state: 'visible', timeout: 15000 })
  await expect(canvas).toBeVisible()
  await start.waitFor({ state: 'visible', timeout: 15000 })
  await expect(page.getByText(/0\.0% node limit/)).toBeVisible()
  await page.getByText('Device test and export').click()
  const download = page.waitForEvent('download')
  await page.getByText('Export JSON').click()
  const path = await (await download).path()
  const data = JSON.parse(await (await import('node:fs/promises')).readFile(path!, 'utf8'))
  expect(data).toMatchObject({ context: 'standalone', navigatorStandalone: true, displayModeStandalone: false })
  expect(data.passes).toMatchObject([{ mode: 'CSS blur', rows: 1000 }, { mode: 'HTML glass', rows: 1000, budget: 0 }])
  expect(data.passes[1].cadence).toBeGreaterThan(0)
  await page.getByText('Device test and export').click()
  await expect(page.locator('tbody td')).toHaveCount(6)
  await expect(page.locator('tbody')).not.toContainText('—')
})

test('culling follows variable-height rows and keeps a limit for dense content', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./stress/')
  await page.getByRole('button', { name: '1000 rows' }).click()
  const feed = page.locator('#stress-feed')
  const glass = page.locator('[data-slot=tab-glass]')
  await expect(feed.locator('li')).toHaveCount(1000)
  await feed.evaluate(el => {
    for (const row of el.querySelectorAll<HTMLElement>('li:nth-child(3n)')) row.style.height = '140px'
    el.scrollTop = el.scrollHeight
  })
  await expect(glass).toHaveAttribute('data-backdrop', 'html')
  // Force a genuinely dense visible row directly under the bar, then reverse.
  await feed.evaluate(el => {
    const row = el.querySelectorAll('li')[950]
    const bar = document.querySelector('nav')!
    el.scrollTop += row.getBoundingClientRect().top - bar.getBoundingClientRect().top
    row.style.position = 'relative'
    for (let i = 0; i < 650; i++) {
      const dot = document.createElement('span')
      dot.style.cssText = 'position:absolute;top:10px;left:10px;width:3px;height:3px'
      row.appendChild(dot)
    }
  })
  await expect(glass).toHaveAttribute('data-backdrop', 'budget')
  await feed.evaluate(el => { el.scrollTop = 0 })
  await expect(glass).toHaveAttribute('data-backdrop', 'html')
})
