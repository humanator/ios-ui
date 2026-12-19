import { expect, test } from '@playwright/test'

const tabs = [
  ['Controls', './'],
  ['Lists', './lists/'],
  ['Forms', './forms/'],
  ['Theme', './theme/'],
] as const

test('each tab opens its page and is marked as current', async ({ page }) => {
  await page.goto('./')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const [name] of tabs) {
    await nav.getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(nav.locator('[aria-current=page]')).toHaveText(name)
  }
})

for (const [name, path] of tabs) {
  test(`${name} loads directly, with nothing missing`, async ({ page }) => {
    const failed: string[] = []
    page.on('response', (r) => r.status() >= 400 && failed.push(r.url()))
    page.on('pageerror', (e) => failed.push(e.message))
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && failed.push(m.text()))
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(page.locator('[data-slot=tab-bar]')).toHaveCSS('position', 'fixed')
    expect(failed).toEqual([])
  })

  test(`the bar never covers the end of ${name}, or its title with a mouse`, async ({ page, isMobile }) => {
    await page.goto(path)
    const bar = (await page.locator('[data-slot=tab-bar]').boundingBox())!
    if (isMobile) {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const last = (await page.locator('main [data-items]').last().boundingBox())!
      expect(last.y + last.height).toBeLessThanOrEqual(bar.y)
    } else {
      const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
      expect(title.y).toBeGreaterThanOrEqual(bar.y + bar.height)
    }
  })

  test(`${name} doesn't scroll sideways with doubled text`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only')
    await page.goto(path)
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  })
}

test('the header action stays on screen after scrolling on a phone', async ({ page, isMobile }) => {
  await page.goto('./')
  const source = page.getByRole('link', { name: 'Source code' })
  await expect(source).toBeInViewport()
  test.skip(!isMobile, 'with a mouse the header scrolls away')
  await page.evaluate(() => window.scrollTo(0, 400))
  await expect(page.locator('[data-slot=bar-title]')).toBeVisible()
  await expect(source).toBeInViewport()
})

test('four tabs shrink equally inside the phone margins', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only')
  await page.goto('./')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const width of [320, 393, 402]) {
    await page.setViewportSize({ width, height: 874 })
    const bar = (await nav.boundingBox())!
    expect(bar.x).toBe(21)
    expect(bar.width).toBe(width - 42)
    const links = await nav.getByRole('link').evaluateAll((items) => items.map((el) => el.getBoundingClientRect()))
    expect(links).toHaveLength(4)
    expect(links[0].left).toBe(bar.x + 4)
    expect(links[3].right).toBe(bar.x + bar.width - 4)
    for (const link of links) expect(link.width).toBeCloseTo(links[0].width, 1)
  }
})
