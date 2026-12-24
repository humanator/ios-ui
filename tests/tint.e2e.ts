import { expect, test, type Page } from '@playwright/test'
import { TINTS } from '../demo/components/tints'

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const tab = (page: Page) => page.locator('[data-slot=tab-bar] [aria-current=page]')

async function expectTint(page: Page, color: string) {
  const expected = await page.evaluate(color => {
    const probe = document.body.appendChild(document.createElement('div'))
    const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches
    const limit = matchMedia('(prefers-color-scheme: dark)').matches ? 'max(l, 0.81)' : 'min(l, 0.38)'
    probe.style.color = touch ? `oklch(from ${color} ${limit} min(c, 0.14) h / 1)` : color
    const value = getComputedStyle(probe).color
    probe.remove()
    return value
  }, color)
  if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
    const blue = ['rgb(0, 136, 255)', 'rgb(0, 145, 255)'].includes(color)
    await expect(tab(page)).toHaveCSS('background-color', blue ? 'rgb(0, 123, 255)' : expected)
    await expect(tab(page)).toHaveCSS('color', 'rgb(255, 255, 255)')
  } else await expect(tab(page)).toHaveCSS('color', expected)
}

test('blue is the default', async ({ page, colorScheme }) => {
  await page.goto('./theme/')
  await expect(page.getByRole('radio', { name: 'Blue' })).toBeChecked()
  await expectTint(page, rgb(colorScheme === 'dark' ? '#0091ff' : '#0088ff'))
})

for (const tint of TINTS) {
  test(`${tint.name} applies to every tab and survives a reload`, async ({ page, colorScheme }) => {
    const color = rgb(colorScheme === 'dark' ? tint.dark : tint.light)
    await page.goto('./theme/')
    const swatch = page.getByRole('radio', { name: new RegExp(`^${tint.name}$`, 'i') })
    await expect(swatch).toHaveCSS('background-color', color)
    await swatch.check()
    await expectTint(page, color)
    await page.getByRole('link', { name: 'Controls', exact: true }).click()
    await expect(tab(page)).toHaveText('Controls')
    await expectTint(page, color)
    await page.reload()
    await expectTint(page, color)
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
  await expectTint(page, 'rgb(0, 136, 255)')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expectTint(page, 'rgb(0, 145, 255)')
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

for (const mode of ['glass', 'contrast', 'transparency', 'no WebGL']) {
  test(`selected tab contrast across all tints with ${mode}`, async ({ page, isMobile }) => {
    test.skip(!isMobile)
    if (mode === 'contrast') await page.emulateMedia({ contrast: 'more' })
    if (mode === 'transparency') await page.addInitScript(() => {
      const match = window.matchMedia.bind(window)
      window.matchMedia = query => match(query.includes('prefers-reduced-transparency') ? 'all' : query)
    })
    if (mode === 'no WebGL') await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof get>) {
        return args[0] === 'webgl2' ? null : Reflect.apply(get, this, args)
      } as typeof get
    })
    await page.goto('./stress/')
    const glass = page.locator('[data-slot=tab-glass]')
    if (mode === 'glass') await expect(glass).toHaveAttribute('data-backdrop', 'html')
    else await expect(glass).toBeHidden()
    const ratios = await page.evaluate(tints => {
      const ctx = document.createElement('canvas').getContext('2d')!
      const ink = document.querySelector('[data-slot=tab-bar] [aria-current=page]')!
      const pill = document.querySelector('[data-slot=tab-selection]')!
      function luminance(color: string, base = '#fff') {
        ctx.fillStyle = base
        ctx.fillRect(0, 0, 1, 1)
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, v => {
          const c = v / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      return tints.flatMap(tint => {
        document.documentElement.dataset.tint = tint.name
        // Black and white bound every pixel of a patterned backdrop.
        return ['#000', '#fff', '#ad4e1c', tint.light, tint.dark].flatMap(base => {
          const bg = luminance(getComputedStyle(pill).backgroundColor, base)
          return [ink, ink.querySelector('svg')!].map(node => {
            const fg = luminance(getComputedStyle(node).color)
            return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
          })
        })
      })
    }, TINTS)
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5)
  })
}
