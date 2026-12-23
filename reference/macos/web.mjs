import { webkit } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'

const out = process.argv[2]
const browser = await webkit.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({
      viewport: { width: 720, height: 1120 }, deviceScaleFactor: 2, colorScheme, locale: 'en-AU',
    })
    // Serve only the local static export, without starting a dev server.
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== 'http://localhost' || !url.pathname.startsWith('/ios-ui/')) return route.abort()
      const file = decodeURIComponent(url.pathname.slice(8)) + (url.pathname.endsWith('/') ? 'index.html' : '')
      const root = path.resolve('demo/out')
      const target = path.resolve(root, file)
      if (!target.startsWith(root + path.sep)) return route.abort()
      return route.fulfill({ path: target }).catch(() => route.abort())
    })
    await page.goto('http://localhost/ios-ui/compare/mac/')
    await page.waitForSelector('#mac-controls[data-ready]')
    if (!await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches))
      throw Error('Desktop pointer media query did not match')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished))
    })
    const names = await page.locator('[data-case]').evaluateAll(cells => cells.map((cell, i) => {
      const r = cell.getBoundingClientRect()
      if (r.x !== i % 3 * 240 || r.y !== Math.floor(i / 3) * 80 || r.width !== 240 || r.height !== 80)
        throw Error('Unexpected layout for ' + cell.dataset.case)
      return cell.dataset.case
    }))
    await writeFile(path.join(out, 'cases.json'), JSON.stringify(names))
    await page.locator('#mac-controls').screenshot({ path: path.join(out, colorScheme + '-webkit.png') })
    for (const [name, trigger] of [['dialog', 'Alert'], ['sheet', 'Sheet'], ['menu', 'Actions']]) {
      if (name === 'menu') await page.locator('[data-slot=context-menu]').click({ button: 'right' })
      else await page.getByRole('button', { name: trigger, exact: true }).click()
      const popup = page.locator(name === 'menu' ? '[data-slot=context-menu-content]' : '[data-slot=dialog-content]')
      await popup.waitFor({ state: 'visible', timeout: 5000 })
      await popup.evaluate(async el => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        await Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished))
      })
      await popup.screenshot({ path: path.join(out, colorScheme + '-webkit-' + name + '.png'), animations: 'disabled', timeout: 5000 })
      await page.keyboard.press('Escape')
      await popup.waitFor({ state: 'hidden', timeout: 5000 })
    }
  }
  await writeFile(path.join(out, 'webkit.txt'), browser.version())
} finally {
  await browser.close()
}
