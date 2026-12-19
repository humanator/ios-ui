import type { Locator } from '@playwright/test'

/**
 * Drags a finger across a row. Playwright can't, so this sends the pointer events Safari would: all to the
 * element first touched, and in separate calls so React renders between them.
 */
export async function swipe(row: Locator, { dx, dy = 0, fromX, cancel = false }: { dx: number; dy?: number; fromX?: number; cancel?: boolean }) {
  await row.scrollIntoViewIfNeeded()
  const touched = await row.evaluateHandle((el, fromX) => {
    const box = el.getBoundingClientRect()
    const x = fromX ?? box.x + box.width / 2
    const y = box.y + box.height / 2
    const target = document.elementFromPoint(x, y)
    if (!target || !el.contains(target)) throw new Error('Something covers the row')
    return { target, x, y }
  }, fromX)
  const send = (type: string, progress: number) =>
    touched.evaluate(
      ({ target, x, y }, { type, dx, dy }) =>
        target.dispatchEvent(
          new PointerEvent(type, {
            pointerType: 'touch',
            isPrimary: true,
            bubbles: true,
            cancelable: true,
            clientX: x + dx,
            clientY: y + dy,
          })
        ),
      { type, dx: dx * progress, dy: dy * progress }
    )
  await send('pointerdown', 0)
  for (let step = 1; step <= 5; step++) await send('pointermove', step / 5)
  await send(cancel ? 'pointercancel' : 'pointerup', 1)
}
