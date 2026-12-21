import { expect, test, type Locator } from '@playwright/test'

async function pull(target: Locator, distances: number[], cancel = false) {
  return target.evaluate((element, { distances, cancel }) => {
    function send(type: string, y: number) {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'touches', { value: [{ clientX: 100, clientY: 120 + y }] })
      element.dispatchEvent(event)
      return event.defaultPrevented
    }
    send('touchstart', 0)
    const prevented = distances.map(y => send('touchmove', y))
    send(cancel ? 'touchcancel' : 'touchend', 0)
    return prevented
  }, { distances, cancel })
}

test.beforeEach(({ page }) => page.goto('./refresh/'))

test('threshold commits once, even on reversal or another pull while pending', async ({ page }) => {
  const row = page.getByText('Stop 1', { exact: true })
  const refresh = page.getByRole('button', { name: 'Refresh' })
  await pull(row, [150, 270])
  await pull(row, [160], true)
  await expect(refresh).toBeEnabled()
  await pull(row, [150, 280, 310, 60, 310])
  await expect(refresh).toBeDisabled()
  expect(await pull(row, [310])).toEqual([false])
  await expect(page.getByText('Completed refreshes: 1')).toBeVisible()
  await expect(refresh).toBeEnabled()
})

test('nested and scrolled regions keep their own gestures', async ({ page }) => {
  const row = page.getByText('Stop 1', { exact: true })
  const viewport = page.locator('[aria-busy]')
  await viewport.evaluate(node => { node.scrollTop = 120 })
  expect(await pull(row, [300])).toEqual([false])
  await viewport.evaluate(node => { node.scrollTop = 0 })
  await row.evaluate(node => {
    node.style.overflowY = 'auto'
    node.style.height = '52px'
    node.style.display = 'block'
    node.appendChild(document.createElement('div')).style.height = '200px'
  })
  expect(await pull(row, [300])).toEqual([false])
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeEnabled()
})

test('accessible retry after failure with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const fail = page.getByLabel('Simulate a network error')
  const refresh = page.getByRole('button', { name: 'Refresh' })
  await fail.check()
  await refresh.press('Enter')
  await expect(page.locator('[aria-busy] svg')).toHaveCSS('animation-name', 'none')
  await expect(page.getByText('Refresh failed. Try again.')).toBeVisible()
  await fail.uncheck()
  await refresh.press('Space')
  await expect(page.getByText('Completed refreshes: 1')).toBeVisible()
})
