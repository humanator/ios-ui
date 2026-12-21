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

/**
 * Holds a finger down, like Safari would report it: every event goes to the element first touched. Timing is real,
 * because the hold is.
 */
export async function hold(el: Locator, ms: number, { x, y, secondary = false }: { x?: number; y?: number; secondary?: boolean } = {}) {
  const touched = await el.evaluateHandle((el, at) => {
    const box = el.getBoundingClientRect()
    const x = at.x ?? box.x + box.width / 2
    const y = at.y ?? box.y + box.height / 2
    const target = document.elementFromPoint(x, y)
    if (!target || !el.contains(target)) throw new Error('Something covers the element')
    return { target, x, y }
  }, { x, y })
  const send = (type: string, dx = 0, dy = 0) =>
    touched.evaluate(({ target, x, y }, { type, dx, dy, secondary }) => {
      target.dispatchEvent(new PointerEvent(type, {
        pointerId: secondary ? 8 : 7, pointerType: 'touch', isPrimary: !secondary, bubbles: true, cancelable: true, clientX: x + dx, clientY: y + dy,
      }))
      // Safari follows with a click, unless the touch moved or its touchend was prevented.
      if (type !== 'pointerup') return
      const end = new Event('touchend', { bubbles: true, cancelable: true })
      if (target.dispatchEvent(end) && Math.hypot(dx, dy) <= 10) (target as HTMLElement).click()
    }, { type, dx, dy, secondary })
  await send('pointerdown')
  await el.page().waitForTimeout(ms)
  return {
    /** Moves to an offset from where the finger went down. */
    move: async (dx: number, dy: number) => {
      for (let step = 1; step <= 4; step++) await send('pointermove', dx * step / 4, dy * step / 4)
    },
    release: (dx = 0, dy = 0) => send('pointerup', dx, dy),
    cancel: () => send('pointercancel'),
    at: await touched.evaluate(({ x, y }) => ({ x, y })),
  }
}
