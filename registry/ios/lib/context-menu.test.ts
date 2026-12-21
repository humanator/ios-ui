import { describe, expect, it } from 'vitest'
import { placeContextMenu } from './context-menu'

// iPhone 17: 402 x 874pt, with 62pt and 34pt safe areas.
const phone = { x: 0, y: 62, width: 402, height: 778 }
const menu = { width: 250, height: 209 }
const row = (y: number) => ({ x: 16, y, width: 370, height: 52 })

describe('placeContextMenu', () => {
  // Frames read from UIContextMenuInteraction on iOS 27.3.
  it.each([
    ['the first row', row(168), 168, 236],
    ['a row just above the middle', row(413.67), 413.67, 481.67],
    ['a row just below the middle', row(445.67), 445.67, 220.67],
    ['a row whose menu would still fit below', row(517.33), 517.33, 292.33],
    ['a row under the bottom safe area', row(834.67), 772, 547],
  ])('matches native for %s', (_, source, previewY, menuY) => {
    const place = placeContextMenu(source, menu, phone)
    expect(place.scale).toBe(1)
    expect(place.preview.x).toBe(16)
    expect(place.preview.y).toBeCloseTo(previewY, 1)
    expect(place.menu.x).toBe(76)
    expect(place.menu.y).toBeCloseTo(menuY, 1)
  })

  it.each([
    ['leading', { x: 16, y: 168, width: 114, height: 34.33 }, 16, 131.33, 16],
    ['trailing', { x: 322.67, y: 168, width: 63.33, height: 34.33 }, 313, 73, 136],
  ])('matches native for a %s control', (_, source, x, width, menuX) => {
    const place = placeContextMenu(source, menu, phone)
    expect(Math.abs(place.preview.x - x)).toBeLessThan(0.5)
    expect(Math.abs(place.preview.width - width)).toBeLessThan(0.5)
    expect(Math.abs(place.preview.y - 165.67)).toBeLessThan(0.5)
    expect(place.menu.x).toBe(menuX)
    expect(Math.abs(place.menu.y - 221)).toBeLessThan(0.5)
  })

  it('keeps the preview and menu on screen without overlapping, whatever their sizes', () => {
    for (const view of [phone, { x: 59, y: 0, width: 756, height: 381 }, { x: 0, y: 0, width: 320, height: 400 }]) {
      for (const width of [40, 250, view.width]) {
        for (const height of [20, 200, 1500]) {
          for (const menuHeight of [62, 209, 900]) {
            for (let y = -400; y <= view.height; y += 97) {
              const { preview, menu: m } = placeContextMenu({ x: view.x, y, width, height }, { width: 250, height: menuHeight }, view)
              for (const box of [preview, m]) {
                expect(box.height).toBeGreaterThan(0)
                expect(box.x).toBeGreaterThanOrEqual(view.x + 16 - 1e-6)
                expect(box.y).toBeGreaterThanOrEqual(view.y + 16 - 1e-6)
                expect(box.x + box.width).toBeLessThanOrEqual(view.x + view.width - 16 + 1e-6)
                expect(box.y + box.height).toBeLessThanOrEqual(view.y + view.height - 16 + 1e-6)
              }
              const [upper, lower] = preview.y < m.y ? [preview, m] : [m, preview]
              expect(lower.y - upper.y - upper.height).toBeGreaterThanOrEqual(16 - 1e-6)
            }
          }
        }
      }
    }
  })
})
