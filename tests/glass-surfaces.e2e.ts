import { expect, test } from '@playwright/test'

test('floating actions track the background, cancel outside and support keyboard use', async ({ page, isMobile }) => {
  await page.goto('./glass/')
  const buttons = page.locator('[data-shape=button]:visible')
  await expect(buttons).toHaveCount(3)
  const palette = page.getByRole('button', { name: 'Change background' })
  const box = (await palette.boundingBox())!
  const diameter = isMobile ? 58 : 22
  expect(box.width).toBe(diameter)
  await palette.hover()
  await page.mouse.down()
  if (isMobile) await expect.poll(async () => (await palette.boundingBox())!.width).toBeGreaterThan(72)
  else {
    await expect(palette).toHaveCSS('filter', 'brightness(0.9)')
    expect((await palette.boundingBox())!.width).toBe(diameter)
  }
  await page.mouse.move(5, 5)
  await page.mouse.up()
  await expect(page.getByText('Cards · 6 stops')).toBeVisible()
  await palette.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Stripes · 6 stops')).toBeVisible()
  const pixels = () => buttons.first().evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await expect.poll(async () => (await palette.boundingBox())!.width).toBe(diameter)
  const before = await pixels()
  await page.evaluate(() => window.scrollBy(0, 21))
  await expect.poll(pixels).not.toBe(before)
  await page.emulateMedia({ contrast: 'more' })
  await expect(buttons).toHaveCount(0)
  await expect(palette).toBeEnabled()
})

test('sheet and alert rims follow resizing and release their backing stores', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./forms/')
  for (let i = 0; i < 3; i++) {
    for (const [name, shape] of [['Open dialog', 'alert'], ['New trip', 'sheet']]) {
      await page.getByRole('button', { name, exact: true }).click()
      const rim = page.locator(`[data-shape=${shape}]`)
      await expect(rim).toBeVisible()
      const handle = (await rim.elementHandle())!
      if (!i) {
        await page.setViewportSize({ width: 874, height: 402 })
        await expect.poll(() => rim.evaluate((c: HTMLCanvasElement) =>
          Math.abs(c.width - c.parentElement!.getBoundingClientRect().width))).toBeLessThan(1)
        await page.setViewportSize({ width: 402, height: 874 })
      }
      await page.keyboard.press('Escape')
      await expect(rim).toHaveCount(0)
      await expect.poll(() => handle.evaluate(c => (c as HTMLCanvasElement).width)).toBe(0)
      await handle.dispose()
    }
  }
})

test('CSS fallback keeps actions usable and disables deletion of an empty list', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      return args[0] === 'webgl2' ? null : Reflect.apply(getContext, this, args)
    } as typeof getContext
  })
  await page.goto('./glass/')
  const remove = page.getByRole('button', { name: 'Delete last stop' })
  for (let i = 0; i < 6; i++) {
    await remove.click()
    await expect(page.locator('[data-slot=glass-surface]:visible')).toHaveCount(0)
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  }
  await expect(remove).toBeDisabled()
})

test('visible actions share a renderer and reduced motion keeps the hit target still', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    const contexts = new Set<HTMLCanvasElement>()
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
      const result = Reflect.apply(original, this, args)
      if (args[0] === 'webgl2' && !this.isConnected && result) {
        contexts.add(this)
        document.documentElement.dataset.contexts = String(contexts.size)
      }
      return result
    } as typeof original
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./glass/')
  const visible = page.locator('[data-shape=button]:visible')
  await expect(visible).toHaveCount(3)
  await expect(page.locator('html')).toHaveAttribute('data-contexts', '1')
  const add = page.getByRole('button', { name: 'Add stop' })
  await add.hover()
  await page.mouse.down()
  expect((await add.boundingBox())!.width).toBe(isMobile ? 58 : 22)
  await page.mouse.move(1, 1)
  await page.mouse.up()
  await add.evaluate(el => { el.style.transform = 'translateX(200vw)' })
  await expect(visible).toHaveCount(2)
  await page.getByRole('button', { name: 'Delete last stop' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab')
    await expect(dialog.locator(':focus')).toHaveCount(1)
  }
})

test('presentation rims let the blurred material show through over stripes', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./glass/')
  await page.getByRole('button', { name: 'Change background' }).click()
  for (const [action, shape] of [['Delete last stop', 'alert'], ['Add stop', 'sheet']]) {
    await page.getByRole('button', { name: action }).click()
    const rim = page.locator(`[data-shape=${shape}]`)
    await expect(rim).toBeVisible()
    // Away from the specular hairline, the CSS blur must dominate the edge.
    const alpha = await rim.evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d')!
      const pixels = ctx.getImageData(2, Math.floor(canvas.height / 2) - 4, 1, 8).data
      return Math.max(...pixels.filter((_, i) => i % 4 === 3))
    })
    expect(alpha).toBeGreaterThan(0)
    expect.soft(alpha).toBeLessThan(64)
    await page.keyboard.press('Escape')
    await expect(rim).toHaveCount(0)
  }
})

test('floating button bevels preserve the blur over stripes', async ({ page }) => {
  await page.goto('./glass/')
  await page.getByRole('button', { name: 'Change background' }).click()
  await expect(page.getByText('Stripes · 6 stops')).toBeVisible()
  const rims = page.locator('[data-shape=button]:visible')
  await expect(rims).toHaveCount(3)
  for (const rim of await rims.all()) {
    const alpha = await rim.evaluate((canvas: HTMLCanvasElement) => {
      const scale = canvas.width / canvas.clientWidth
      const ctx = canvas.getContext('2d')!
      return ctx.getImageData(Math.floor(2 * scale), Math.floor(canvas.height / 2), 1, 1).data[3]
    })
    expect(alpha).toBeGreaterThan(0)
    expect(alpha).toBeLessThan(64)
  }
})
