import { expect, test } from '@playwright/test'
import { swipe } from './touch'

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

test('a tab drag tracks horizontally and cancellation keeps the destination', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  await page.goto('./lists/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  const current = nav.locator('[aria-current=page]')
  const pill = nav.locator('[data-slot=tab-selection]')
  await swipe(nav.getByRole('link', { name: 'Lists' }), { dx: 170, cancel: true })
  await expect(current).toHaveText('Lists')
  await swipe(current, { dx: 170 })
  await expect(current).toHaveText('Theme')
  await swipe(current, { dx: -255, dy: -200 })
  await expect(current).toHaveText('Controls')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Controls')
  await expect.poll(async () => Math.abs((await pill.boundingBox())!.x - (await current.boundingBox())!.x)).toBeLessThan(1)
})

test('rapid selection interrupts the pill without changing the final destination', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  await page.goto('./')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const name of ['Theme', 'Lists', 'Forms']) {
    await nav.getByRole('link', { name }).click()
    await expect(nav.locator('[aria-current=page]')).toHaveText(name)
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Forms')
  const x = (await nav.getByRole('link', { name: 'Forms' }).boundingBox())!.x
  await expect.poll(async () => (await nav.locator('[data-slot=tab-selection]').boundingBox())!.x).toBeCloseTo(x, 0)
})

test('the title and subtitle collapse together and reverse at the same offset', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  await page.goto('./lists/')
  const compact = page.locator('[data-slot=bar-title]').locator('..')
  await expect(compact).toContainText('On a phone, swipe a row left or right')
  const expanded = page.locator('header h1').locator('..')
  for (const offset of [0, 20, 71, 72, 109, 72, 71, 20, 0]) {
    await page.evaluate((y) => window.scrollTo(0, y), offset)
    const progress = Number(offset >= 72)
    await expect.poll(() => compact.evaluate(el =>
      Number(getComputedStyle(el.parentElement!, '::before').opacity)
    )).toBeCloseTo(Math.min(offset / 54, 1), 1)
    await expect.poll(async () => compact.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeCloseTo(progress, 1)
    await expect.poll(async () => expanded.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeCloseTo(1 - progress, 1)
  }
})

test('a drag still selects the destination when pointerup targets the final link', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  await page.goto('./forms/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.evaluate(el => {
    const links = el.querySelectorAll('a')
    function send(target: Element, type: string) {
      const rect = target.getBoundingClientRect()
      target.dispatchEvent(new PointerEvent(type, {
        pointerType: 'touch', pointerId: 4, isPrimary: true, bubbles: true,
        clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2,
      }))
    }
    send(links[2], 'pointerdown')
    send(links[1], 'pointermove')
    send(links[1], 'pointerup')
  })
  await expect(nav.locator('[aria-current=page]')).toHaveText('Lists')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lists')
})

test('the selected tab tracks the backdrop as stripes move underneath', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch glass')
  await page.goto('./theme/')
  await page.addStyleTag({ content: `
    main { visibility: hidden }
    body { background: repeating-linear-gradient(black 0 64px, white 64px 128px) }
  ` })
  const pill = page.locator('[data-slot=tab-selection]')
  await expect(pill).toBeVisible()
  const { x, y } = (await pill.boundingBox())!
  const clip = { x: x + 12, y: y + 22, width: 8, height: 8 }
  const first = await page.screenshot({ clip })
  await page.evaluate(() => { document.body.style.backgroundPositionY = '64px' })
  await expect.poll(async () => (await page.screenshot({ clip })).equals(first)).toBe(false)
})

test('glass samples the canvas, refreshes on demand and yields to contrast settings', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch glass')
  await page.goto('./theme/')
  const glass = page.locator('[data-slot=tab-glass]')
  const stripes = page.locator('#glass-stripes')
  await expect(glass).toBeVisible()
  await stripes.evaluate(el => {
    const bar = document.querySelector('[data-slot=tab-bar]')!
    scrollBy(0, el.getBoundingClientRect().top - bar.getBoundingClientRect().top + 91)
  })
  // Change only the uploaded texture after painting. The CSS background
  // beneath the glass stays fixed between the two screenshots.
  await stripes.evaluate((el: HTMLCanvasElement) => {
    const ctx = el.getContext('2d')!
    ctx.fillStyle = 'red'
    ctx.fillRect(0, 0, el.width, el.height)
    el.dispatchEvent(new Event('glasschange'))
  })
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => {
    requestAnimationFrame(() => resolve())
  })))
  const { x, y } = (await glass.boundingBox())!
  const clip = { x: x + 100, y: y + 15, width: 12, height: 20 }
  await stripes.evaluate((el: HTMLCanvasElement) => {
    const ctx = el.getContext('2d')!
    ctx.fillStyle = 'blue'
    ctx.fillRect(0, 0, el.width, el.height)
  })
  const before = await page.screenshot({ clip })
  await stripes.dispatchEvent('glasschange')
  await expect.poll(async () => (await page.screenshot({ clip })).equals(before)).toBe(false)
  await page.emulateMedia({ contrast: 'more' })
  await expect(glass).toBeHidden()
  await expect(page.getByRole('link', { name: 'Theme', exact: true })).toHaveAttribute('aria-current', 'page')
})

test('tabs still navigate without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      return args[0] === 'webgl2' ? null : Reflect.apply(getContext, this, args)
    } as typeof getContext
  })
  await page.goto('./')
  await expect(page.locator('[data-slot=tab-glass]')).toBeHidden()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Lists' }).click()
  await expect(page.getByRole('heading', { name: 'Lists', level: 1 })).toBeVisible()
})

test('a released pill stays at its destination while the route loads', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/lists/**', async route => {
    await gate
    await route.continue()
  })
  try {
    await page.goto('./', { waitUntil: 'domcontentloaded' })
    const nav = page.getByRole('navigation', { name: 'Main' })
    const lists = nav.getByRole('link', { name: 'Lists' })
    await expect(nav.locator('[data-slot=tab-glass]')).toBeVisible()
    await swipe(lists, { dx: 0, hold: 350 })
    const pill = nav.locator('[data-slot=tab-selection]')
    // Hold the response beyond the entire 300ms return transition.
    await page.waitForTimeout(450)
    await expect(nav.locator('[aria-current=page]')).toHaveText('Controls')
    expect((await pill.boundingBox())!.x).toBeCloseTo((await lists.boundingBox())!.x, 0)
  } finally {
    release()
  }
  await expect(page.locator('[aria-current=page]')).toHaveText('Lists')
})

test('ordinary HTML changes the refracted rim while the centre stays transparent', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch glass')
  await page.goto('./lists/')
  const glass = page.locator('[data-slot=tab-glass]')
  await expect(glass).toBeVisible()
  // Isolate shader output from the browser's own backdrop blur.
  await page.addStyleTag({ content: '[data-slot=tab-bar] { background: black !important; backdrop-filter: none !important }' })
  const box = (await glass.boundingBox())!
  const list = page.getByTestId('glass-itinerary')
  await list.evaluate((el, y) => scrollBy(0, el.getBoundingClientRect().top - y + 48), box.y)
  const row = list.locator('li').nth(1)
  await row.evaluate(el => { el.style.backgroundColor = 'red' })
  const sample = (offset: number) => page.screenshot({ clip: {
    x: box.x + 107, y: box.y + offset, width: 12, height: 4,
  } })
  const centre = await sample(25)
  const red = await sample(1)
  await row.evaluate(el => { el.style.backgroundColor = 'blue' })
  await expect.poll(async () => (await sample(1)).equals(red)).toBe(false)
  expect((await sample(25)).equals(centre)).toBe(true)
  const blue = await sample(1)
  await page.evaluate(() => scrollBy(0, 48))
  await expect.poll(async () => (await sample(1)).equals(blue)).toBe(false)
  await expect(list.getByRole('listitem')).toHaveCount(6)
})

for (const dir of ['ltr', 'rtl']) {
  test(`lifted lens follows a partial drag, reverses and cancels in ${dir}`, async ({ page, isMobile }) => {
    test.skip(!isMobile)
    await page.goto('./lists/')
    const nav = page.locator('[data-slot=tab-bar]')
    await expect(nav.locator('canvas')).toBeVisible()
    await nav.evaluate((el, dir) => { el.setAttribute('dir', dir) }, dir)
    const pill = nav.locator('[data-slot=tab-selection]')
    const lens = nav.locator('[data-slot=tab-lens]')
    const rect = (await nav.locator('[aria-current=page]').boundingBox())!
    const center = rect.x + rect.width / 2
    const send = (type: string, dx: number) => nav.dispatchEvent(type, {
      pointerType: 'touch', pointerId: 12, isPrimary: true, clientX: center + dx, clientY: rect.y + 20,
    })
    const offset = async () => {
      const box = (await lens.boundingBox())!
      return box.x + box.width / 2 - center
    }
    await send('pointerdown', 0)
    await expect(lens).toBeVisible()
    await expect(pill).toBeHidden()
    await expect.poll(async () => (await lens.boundingBox())!.height).toBeGreaterThan(68)
    await send('pointermove', 27)
    await expect.poll(offset).toBeCloseTo(27, 0)
    await send('pointermove', -30)
    await expect.poll(offset).toBeCloseTo(-30, 0)
    await send('pointercancel', -30)
    await send('pointerdown', 0)
    await expect(lens).toBeVisible()
    await send('pointercancel', 0)
    await expect(lens).toBeHidden()
    await expect(pill).toBeVisible()
    await expect(nav.locator('[aria-current=page]')).toHaveText('Lists')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await send('pointerdown', 0)
    await send('pointermove', 75)
    await expect(lens).toBeHidden()
    await send('pointercancel', 75)
  })
}

test('a quick pull stretches the raised lens without moving links or requiring WebGL', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.emulateMedia({ contrast: 'more' })
  await page.goto('./lists/')
  const nav = page.locator('[data-slot=tab-bar]')
  const link = nav.locator('[aria-current=page]')
  const rect = (await link.boundingBox())!
  const lens = nav.locator('[data-slot=tab-lens]')
  const send = (type: string, dx: number) => nav.dispatchEvent(type, {
    pointerType: 'touch', pointerId: 5, isPrimary: true, clientX: rect.x + rect.width / 2 + dx,
  })
  await send('pointerdown', 0)
  await expect(lens).toBeVisible()
  await expect(nav.locator('canvas')).toBeHidden()
  await expect.poll(async () => (await lens.boundingBox())!.height).toBeGreaterThan(70)
  await send('pointermove', 280)
  const peak = await lens.evaluate(async el => {
    let max = 0
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame)
      max = Math.max(max, el.getBoundingClientRect().width)
    }
    return max
  })
  expect(peak).toBeGreaterThan(rect.width * 1.22)
  expect(await link.boundingBox()).toEqual(rect)
  await send('pointercancel', 280)
  await expect(lens).toBeHidden()
  await expect(link).toHaveText('Lists')
})

test('a normal one-tab drag visibly deforms the already lifted lens and relaxes on hold', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./lists/')
  const nav = page.locator('[data-slot=tab-bar]')
  await expect(nav.locator('canvas')).toBeVisible()
  const result = await nav.evaluate(async el => {
    const lens = el.querySelector('[data-slot=tab-lens]')!
    const link = el.querySelector('[aria-current=page]')!.getBoundingClientRect()
    const send = (type: string, dx: number) => el.dispatchEvent(new PointerEvent(type, {
      pointerType: 'touch', pointerId: 7, isPrimary: true, bubbles: true,
      clientX: link.x + link.width / 2 + dx, clientY: link.y + 20,
    }))
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
    send('pointerdown', 0)
    await wait(400)
    const lifted = lens.getBoundingClientRect()
    let width = 0, height = Infinity
    const start = performance.now()
    let progress = 0
    while (progress < 1) {
      await new Promise(requestAnimationFrame)
      progress = Math.min(1, (performance.now() - start) / 300)
      send('pointermove', progress * 81)
      const box = lens.getBoundingClientRect()
      width = Math.max(width, box.width)
      height = Math.min(height, box.height)
    }
    await wait(450)
    const held = lens.getBoundingClientRect()
    send('pointercancel', 81)
    return { gain: width - lifted.width, squeeze: lifted.height - height, drift: held.width - lifted.width, held: held.width }
  })
  expect(result.held).toBeCloseTo(119, 0)
  expect(result.gain).toBeGreaterThan(2)
  expect(result.gain).toBeLessThan(8)
  expect(result.squeeze).toBeGreaterThan(1)
  expect(result.squeeze).toBeLessThan(6)
  expect(Math.abs(result.drift)).toBeLessThan(1)
})

test('the lens magnifies live tab content while link geometry and accessible names stay fixed', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./theme/')
  const nav = page.locator('[data-slot=tab-bar]')
  await expect(nav.locator('canvas')).toBeVisible()
  const theme = nav.getByRole('link', { name: 'Theme' })
  const forms = nav.getByRole('link', { name: 'Forms' })
  const box = (await theme.boundingBox())!
  const content = theme.locator('[data-slot=tab-content]')
  const original = (await content.boundingBox())!
  const send = (type: string, x: number) => nav.dispatchEvent(type, {
    pointerId: 21, pointerType: 'touch', isPrimary: true, clientX: x, clientY: box.y + 25,
  })
  await send('pointerdown', box.x + box.width / 2)
  await expect.poll(async () => (await content.boundingBox())!.height).toBeGreaterThan(original.height * 1.12)
  expect(await theme.boundingBox()).toEqual(box)
  await expect(nav.getByRole('link')).toHaveCount(4)
  const next = (await forms.boundingBox())!
  await send('pointermove', next.x + next.width / 2)
  await expect.poll(async () => (await forms.locator('svg').boundingBox())!.height).toBeGreaterThan(27)
  await expect(content).toHaveCSS('transform', 'none')
  await expect(theme).toHaveAttribute('aria-current', 'page')
  await send('pointercancel', next.x)
  await expect(nav.locator('[data-slot=tab-lens]')).toBeHidden()
  await expect(content).toHaveCSS('transform', 'none')
  await page.emulateMedia({ contrast: 'more' })
  await expect(nav.locator('canvas')).toBeHidden()
  await send('pointerdown', box.x + box.width / 2)
  await expect(nav.locator('[data-slot=tab-lens]')).toBeVisible()
  await expect(content).toHaveCSS('transform', 'none')
  await send('pointercancel', box.x)
})

test('the selected bevel responds to local luminance without replacing the HTML centre', async ({ page, isMobile, colorScheme }) => {
  test.skip(!isMobile)
  await page.goto('./forms/')
  const glass = page.locator('[data-slot=tab-glass]')
  await expect(glass).toHaveAttribute('data-backdrop', 'html')
  await page.addStyleTag({ content: `
    main { position: fixed !important; inset: 0 !important; width: 100% !important; height: 100% !important }
    main > * { display: none !important }
  ` })
  const sample = (background: string) => glass.evaluate(async (canvas: HTMLCanvasElement, background) => {
    const source = document.querySelector('main')!
    source.style.background = background
    const bar = canvas.getBoundingClientRect()
    const pill = document.querySelector('[data-slot=tab-selection]')!.getBoundingClientRect()
    const ctx = document.createElement('canvas').getContext('2d')!
    // Read in the draw frame, before WebKit discards the WebGL buffer.
    source.dispatchEvent(new Event('glasschange'))
    await new Promise(requestAnimationFrame)
    const alpha = (offset: number) => {
      const x = (pill.x - bar.x + offset) * canvas.width / bar.width
      ctx.clearRect(0, 0, 1, 1)
      ctx.drawImage(canvas, Math.round(x), canvas.height / 2, 1, 1, 0, 0, 1, 1)
      return ctx.getImageData(0, 0, 1, 1).data[3]
    }
    return [alpha(8), alpha(24)]
  }, background)
  const dark = colorScheme === 'dark'
  await expect.poll(async () => (await sample(dark ? 'white' : 'black'))[0]).toBeGreaterThan(150)
  expect(await sample(dark ? 'black' : 'white')).toEqual([0, 0])
  expect((await sample(dark ? 'white' : 'black'))[1]).toBe(0)
})
