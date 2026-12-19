import type { Locator } from '@playwright/test'

interface Gesture {
  dx: number
  dy?: number
  fromX?: number
  cancel?: boolean
  speed?: number
  hold?: number
  reverse?: number
  repeatRelease?: boolean
}

/**
 * Drags a finger across a row. Playwright can't, so this sends the pointer events Safari would: all to the
 * element first touched, and in separate calls so React renders between them.
 */
export async function swipe(row: Locator, {
  dx, dy = 0, fromX, cancel = false, speed = 270, hold = 250, reverse = 0, repeatRelease = false,
}: Gesture) {
  await row.scrollIntoViewIfNeeded()
  const touched = await row.evaluateHandle((el, fromX) => {
    const box = el.getBoundingClientRect()
    const x = fromX ?? box.x + box.width / 2
    const y = box.y + box.height / 2
    const target = document.elementFromPoint(x, y)
    if (!target || !el.contains(target)) throw new Error('Something covers the row')
    return { target, x, y }
  }, fromX)
  // Give synthetic events a consistent clock independent of the test runner's load.
  const send = (type: string, distance: number, elapsed: number) =>
    touched.evaluate(
      ({ target, x, y }, { type, distance, dy, elapsed }) => {
        const event = new PointerEvent(type, {
          pointerType: 'touch',
          isPrimary: true,
          bubbles: true,
          cancelable: true,
          clientX: x + distance,
          clientY: y + dy,
        })
        Object.defineProperty(event, 'timeStamp', { value: 1000 + elapsed })
        target.dispatchEvent(event)
      },
      { type, distance, dy: dx ? dy * distance / dx : 0, elapsed }
    )
  const duration = Math.abs(dx) * 1000 / speed
  await send('pointerdown', 0, 0)
  for (let step = 1; step <= 5; step++) await send('pointermove', dx * step / 5, duration * step / 5)
  const end = duration + Math.abs(reverse) * 1000 / speed
  if (reverse) await send('pointermove', dx + reverse, end)
  await send(cancel ? 'pointercancel' : 'pointerup', dx + reverse, end + hold)
  if (repeatRelease) await send('pointerup', dx + reverse, end + hold + 1)
}
