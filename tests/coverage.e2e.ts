import { expect, test } from '@playwright/test'
import registry from '../registry.json' with { type: 'json' }
import { swipe } from './touch'

const pages = ['./', './lists/', './forms/', './theme/']

// Most registry components render their name as a slot. Portals, hooks and helpers need
// their own checks. The swipe tests exercise both the row and its gesture calculations.
const slots: Record<string, string[]> = {
  './': ['button', 'badge', 'card', 'checkbox', 'collapsible', 'separator', 'tab-bar', 'glass-lens', 'switch', 'slider', 'stepper', 'segmented-control'],
  './lists/': ['grouped-list', 'context-menu'],
  './forms/': ['field', 'input', 'label', 'textarea', 'native-select', 'date-picker'],
}

test('every registry item is shown', async ({ page, isMobile }) => {
  const shown = new Set<string>()
  for (const path of pages) {
    await page.goto(path)
    for (const name of slots[path] ?? []) {
      await expect(page.locator(`[data-slot="${name}"]`).first()).toBeVisible()
      shown.add(name)
    }
    if (path === './') {
      await expect(page.getByRole('main')).toBeVisible()
      await expect(page.locator('header h1')).toBeVisible()
      shown.add('page-shell')
      shown.add('app-header')
    } else if (path === './lists/') {
      await page.getByRole('button', { name: 'Plain' }).click()
      await expect(page.locator('[data-sonner-toast]')).toBeVisible()
      shown.add('sonner')
      if (isMobile) {
        const row = page.getByTestId('packing-list').getByRole('listitem').first()
        await swipe(row, { dx: -100 })
        await expect(row.locator('[data-swiped=true]')).toBeVisible()
      }
      shown.add('swipe-row')
      shown.add('swipe')
    } else if (path === './forms/') {
      await page.getByRole('button', { name: 'Open dialog' }).click()
      await expect(page.locator('[data-slot=dialog-content]')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toBeHidden()
      shown.add('dialog')
      await page.getByRole('button', { name: 'New trip' }).click()
      await expect(page.getByRole('dialog').getByLabel('Name')).toBeVisible()
      shown.add('form-sheet')
    } else {
      await expect(page.getByTestId('fine-pointer')).toHaveText(String(!isMobile))
      shown.add('use-fine-pointer')
      await expect(page.getByTestId('color-primary')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      shown.add('theme')
    }
  }
  await page.goto('./stack/')
  await expect(page.locator('[data-slot=navigation-stack]')).toBeVisible()
  shown.add('navigation-stack')
  await page.goto('./refresh/')
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeVisible()
  shown.add('pull-to-refresh')
  await page.goto('./search/')
  await expect(page.getByRole('searchbox')).toBeVisible()
  shown.add('search-bar')
  await page.goto('./glass/')
  await expect(page.locator('[data-slot=floating-button]')).toHaveCount(3)
  await expect(page.locator('[data-slot=glass-surface]').first()).toBeVisible()
  shown.add('floating-button')
  shown.add('glass-surface')
  await page.goto('./examples/')
  async function visible(...names: string[]) {
    for (const name of names) {
      await expect(page.locator(`[data-slot="${name}"]`).first()).toBeVisible()
      shown.add(name)
    }
  }
  await visible('toolbar')
  await page.getByRole('radio', { name: 'Files' }).click()
  await visible('menu', 'popover', 'popup-button')
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Edit folder' }).click()
  await expect(page.getByRole('dialog').getByRole('textbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Remove all' }).click()
  await visible('empty-state')
  await page.getByRole('radio', { name: 'Photos' }).click()
  await visible('page-control', 'action-sheet', 'progress-view')
  expect([...shown].sort()).toEqual(registry.items.map((i) => i.name).sort())
})

test('contrast is reported, and never fails the run', async ({ page }, testInfo) => {
  const report: { page: string; text: string; ratio: number }[] = []
  for (const path of pages) {
    await page.goto(path)
    for (const found of await page.evaluate(contrast)) report.push({ page: path, ...found })
  }
  report.sort((a, b) => a.ratio - b.ratio)
  await testInfo.attach('contrast.json', { body: JSON.stringify(report, null, 2), contentType: 'application/json' })
  expect(report.length).toBeGreaterThan(0)
})

/** The WCAG contrast ratio of each piece of visible text. Runs in the page. */
function contrast() {
  type Color = [number, number, number, number]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  // Drawing a colour turns any CSS format into red, green, blue and opacity.
  const parse = (css: string): Color => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = css
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  const over = (top: Color, under: Color): Color => {
    const a = top[3] + under[3] * (1 - top[3])
    const mix = (i: number) => (a ? (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a : 0)
    return [mix(0), mix(1), mix(2), a]
  }
  const luminance = (color: Color) => {
    const [r, g, b] = color.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const found: { text: string; ratio: number }[] = []
  for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
    const text = [...el.childNodes].map((n) => (n.nodeType === Node.TEXT_NODE ? n.textContent : '')).join('').trim()
    // 1px boxes are text for screen readers only.
    if (!text || el.getBoundingClientRect().width <= 1 || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue
    let front = parse(getComputedStyle(el).color)
    let back: Color = [0, 0, 0, 0]
    // Work outwards, laying the text and its background over each ancestor, until nothing shows through.
    for (let at: HTMLElement | null = el; at && back[3] < 1; at = at.parentElement) {
      const style = getComputedStyle(at)
      const background = parse(style.backgroundColor)
      front = over(front, background)
      back = over(back, background)
      front[3] *= Number(style.opacity)
      back[3] *= Number(style.opacity)
    }
    const [light, dark] = [luminance(front), luminance(back)].sort((a, b) => b - a)
    found.push({ text: text.slice(0, 60), ratio: Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100 })
  }
  return found
}
