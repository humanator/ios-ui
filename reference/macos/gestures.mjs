import { webkit } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { serveExport } from './fixture.mjs'
import assert from 'node:assert/strict'

const cases = JSON.parse(await readFile(new URL('./gestures.json', import.meta.url)))
const out = process.argv[2]
const browser = await webkit.launch()
try {
  await Promise.all(['light', 'dark'].map(async mode => {
    const page = await browser.newPage({ viewport: { width: 720, height: 1250 }, deviceScaleFactor: 2, colorScheme: mode, locale: 'en-AU' })
    await serveExport(page)
    page.setDefaultTimeout(4000)
    await page.goto('http://localhost/ios-ui/compare/mac/')
    await page.waitForSelector('#mac-controls[data-ready]')
    await page.evaluate(() => document.fonts.ready)
    assert.deepEqual(await page.locator('[data-case]').evaluateAll(rows => rows.map(row => row.dataset.case)), cases.map(c => c.name))
    const results = {}
    for (const [name, trigger] of [['dialog','Alert'], ['sheet','Sheet'], ['menu','Actions']]) {
      if (name === 'menu') await page.locator('[data-slot=context-menu]').click({button:'right'})
      else await page.getByRole('button',{name:trigger,exact:true}).click()
      const popup = page.locator(name === 'menu' ? '[data-slot=context-menu-content]' : '[data-slot=dialog-content]')
      await popup.waitFor({state:'visible'})
      const action = popup.getByRole(name === 'menu' ? 'menuitem' : 'button',{name:name === 'menu' ? 'Paste' : 'Save', exact:true})
      await action.click()
      await popup.waitFor({state:'hidden'})
      results[name] = ['activate']
    }
    await page.evaluate(() => scrollTo(0,0))
    for (const [i, {name, x, y}] of cases.entries()) {
      const cell = page.locator('[data-case="' + name + '"]')
      const clip = { x: i % 3 * 240, y: Math.floor(i / 3) * 80, width: 240, height: 80 }
      const sample = phase => page.screenshot({ clip, path: out + '/' + mode + '-webkit-' + name + '-' + phase + '.png' })
      await page.evaluate(() => document.activeElement.blur())
      await page.mouse.move(1, 1)
      await cell.evaluate(el => {
        el.addEventListener('click', e => {
          if (e.target.closest('button')) el.dataset.clicked = 'yes'
        })
      })
      await sample('rest')
      await page.mouse.move(clip.x+x,clip.y+y)
      await page.mouse.down()
      await page.waitForTimeout(100)
      await sample('held')
      await page.mouse.up()
      if (name === 'tabs') {
        await page.waitForURL('**/lists/**')
        results.tabs = ['Lists']
        break
      }
      if (name === 'select') await cell.locator('select').press('m')
      await page.waitForTimeout(80)
      await sample('release')
      if (['search','input','placeholder','textarea','field'].includes(name)) {
        await page.keyboard.press('Meta+a')
        await page.keyboard.type('Test')
      }
      await page.waitForTimeout(350)
      await sample('end')
      results[name] = await cell.evaluate((el, name) => {
        const input = el.querySelector('input,textarea,select')
        const checkbox = el.querySelector('[role=checkbox]')
        if (checkbox) return [checkbox.getAttribute('aria-checked')]
        if (input?.type === 'checkbox') return [String(input.checked)]
        if (input?.type === 'radio') return [el.querySelector(':checked').value]
        if (name === 'disclosure') return [el.querySelector('button').getAttribute('aria-expanded')]
        if (input) return [input.value]
        return el.dataset.clicked ? ['activate'] : []
      }, name)
      console.log(mode, name, results[name])
    }
    await writeFile(out + '/' + mode + '-webkit.json', JSON.stringify(results))
    await page.close()
  }))
} finally {
  await browser.close()
}
