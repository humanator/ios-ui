import { expect, test } from '@playwright/test'

const variants = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link']
const sizes = ['xs', 'sm', 'default', 'lg', 'icon-xs', 'icon-sm', 'icon', 'icon-lg']

test.beforeEach(({ page }) => page.goto('./'))

test('shows every button and badge variant', async ({ page }) => {
  for (const v of variants) {
    await expect(page.getByTestId(`button-${v}`)).toBeVisible()
    await expect(page.getByTestId(`badge-${v}`)).toBeVisible()
  }
  for (const s of sizes) await expect(page.getByTestId(`button-${s}`).first()).toBeVisible()
})

test('the disabled button suppresses clicks', async ({ page }) => {
  const button = page.getByTestId('button-disabled')
  await expect(button).toBeDisabled()
  const clicked = await button.evaluate((el: HTMLButtonElement) => {
    let fired = false
    el.addEventListener('click', () => { fired = true }, { once: true })
    el.click()
    return fired
  })
  expect(clicked).toBe(false)
})

test('the disabled checkbox is dimmed and stays unchecked when its label is clicked', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Unavailable' })
  await expect(box).toBeDisabled()
  await expect(box).toHaveCSS('opacity', '0.5')
  await expect(page.getByTestId('checkbox')).toHaveCSS('opacity', '1')
  await expect(box).not.toBeChecked()
  // Playwright normally waits for the label's control to become enabled before clicking.
  await page.getByText('Unavailable', { exact: true }).click({ force: true })
  await expect(box).not.toBeChecked()
})

test('a checkbox toggles from its label', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Window seat' })
  await page.getByText('Window seat', { exact: true }).click()
  await expect(box).toBeChecked()
  await expect(box.locator('[data-slot=checkbox-indicator]')).toBeVisible()
  const tint = await page.getByTestId('button-default').evaluate((el) => getComputedStyle(el).backgroundColor)
  await expect(box).toHaveCSS('background-color', tint)
  await page.getByText('Window seat', { exact: true }).click()
  await expect(box).not.toBeChecked()
})

test('the collapsible opens and closes', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'More details' })
  await trigger.click()
  await expect(page.getByTestId('collapsible-content')).toBeVisible()
  await trigger.click()
  await expect(page.getByTestId('collapsible-content')).toBeHidden()
})

test('a disclosure can reverse from the keyboard with the platform’s Reduce Motion behavior', async ({ page, isMobile }) => {
  const trigger = page.getByRole('button', { name: 'More details' })
  const panel = page.getByTestId('collapsible-content')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Space')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await trigger.click()
  await expect(panel).toHaveCSS('transition-duration', isMobile ? '0.32s' : '0s')
  await expect(panel).toBeVisible()
})

test('disclosure moves the next row along the native collapse curve', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'iPhone motion reference')
  const trigger = page.getByRole('button', { name: 'More details' })
  const panel = page.getByTestId('collapsible-content')
  await trigger.click()
  await expect(panel).toHaveCSS('height', '72px')
  const samples = await panel.evaluate(async (el) => {
    const button = document.querySelector<HTMLElement>('[data-slot=collapsible-trigger]')!
    const next = document.querySelector('[data-testid=separator]')!
    const top = next.getBoundingClientRect().top
    const started = new Promise<void>((resolve) => {
      el.addEventListener('transitionrun', () => resolve(), { once: true })
    })
    button.click()
    await started
    const animation = el.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'height')!
    animation.pause()
    const frames = [50, 100, 200, 310].map(ms => {
      animation.currentTime = ms
      return [el.getBoundingClientRect().height, top - next.getBoundingClientRect().top]
    })
    animation.play()
    return frames
  })
  for (const [i, [height, movement]] of samples.entries()) {
    expect(Math.abs(movement - [25, 48, 67, 72][i])).toBeLessThan(4)
    expect(Math.abs(height + movement - 72)).toBeLessThan(1)
  }
  await expect(panel).toBeHidden()
})

test('releasing outside a button or checkbox cancels activation and allows a new press', async ({ page }) => {
  for (const control of [page.getByTestId('button-default'), page.getByTestId('checkbox')]) {
    await control.evaluate(el => {
      el.addEventListener('click', () => el.setAttribute('data-activated', 'true'))
      el.scrollIntoView({ block: 'center' })
    })
    const { x, y, width, height } = (await control.boundingBox())!
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2, y + height + 70)
    await page.mouse.up()
    await expect(control).not.toHaveAttribute('data-activated', 'true')
    if (await control.getAttribute('data-slot') === 'checkbox') await expect(control).not.toBeChecked()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2, y + height + 70)
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.up()
    await expect(control).toHaveAttribute('data-activated', 'true')
  }
})

test('the disclosure chevron trails the expanding rows', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'iPhone disclosure')
  const trigger = page.getByRole('button', { name: 'More details' })
  await trigger.scrollIntoViewIfNeeded()
  const angles = await trigger.evaluate(async button => {
    const started = new Promise<void>(resolve => {
      button.addEventListener('transitionrun', function start(event) {
        if ((event as TransitionEvent).propertyName !== 'rotate') return
        button.removeEventListener('transitionrun', start)
        resolve()
      })
    })
    ;(button as HTMLElement).click()
    await started
    const turn = button.getAnimations({ subtree: true }).find(a =>
      a instanceof CSSTransition && a.transitionProperty === 'rotate'
    )!
    turn.pause()
    const samples = [100, 200, 350].map(ms => {
      turn.currentTime = ms
      return parseFloat(getComputedStyle(button, '::after').rotate) - 45
    })
    turn.play()
    return samples
  })
  for (const [i, expected] of [33, 68, 90].entries()) {
    expect(Math.abs(angles[i] - expected)).toBeLessThan(8)
  }
})

test('one-line disclosure settles at a full row after reversal', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'iPhone disclosure')
  await page.setViewportSize({ width: 740, height: 874 })
  const trigger = page.getByRole('button', { name: 'More details' })
  const panel = page.getByTestId('collapsible-content')
  await trigger.click()
  await expect(panel).toHaveCSS('height', '52px')
  await trigger.evaluate(async (el: HTMLElement) => {
    const content = document.querySelector('[data-slot=collapsible-content]')!
    const started = new Promise<void>(resolve => {
      content.addEventListener('transitionrun', () => resolve(), { once: true })
    })
    el.click()
    await started
    el.click()
  })
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toHaveCSS('height', '52px')
})

test('the touch checkmark appears without a separate scale animation', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'iPhone selection circle')
  const box = page.getByTestId('checkbox')
  await box.click()
  await expect(box).toBeChecked()
  await expect(box.locator('[data-slot=checkbox-indicator]')).toHaveCSS('transition-property', 'none')
})
