import { expect, test } from '@playwright/test'
import { CHECKS, expected } from './apple'

for (const check of CHECKS) {
  test(check.id, async ({ page, isMobile, colorScheme }) => {
    const value = expected(check, colorScheme as 'light' | 'dark')
    test.skip(isMobile !== (check.on === 'iphone'), `${check.on} only`)
    test.skip(!value, `nothing to compare in ${colorScheme} mode`)

    await page.goto(check.path)
    await check.prepare?.(page)
    const target = page.locator(check.target).first()
    await target.waitFor({ state: 'attached' })

    const read = () =>
      target.evaluate(
        async (el, { property, pseudo, value }) => {
          await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
          if (property === 'width' || property === 'height') return { ours: `${Math.round(el.getBoundingClientRect()[property])}px`, want: value }
          // The browser rewrites the expected value too, so both are in its own format.
          const probe = document.body.appendChild(document.createElement('div'))
          probe.style.setProperty(property, value!)
          const want = getComputedStyle(probe).getPropertyValue(property)
          probe.remove()
          return { ours: getComputedStyle(el, pseudo).getPropertyValue(property), want }
        },
        { property: check.property, pseudo: check.pseudo, value }
      )
    await expect(async () => {
      const { ours, want } = await read()
      expect(ours).toBe(want)
    }).toPass({ timeout: 2000 })
  })
}
