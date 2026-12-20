import { expect, it } from 'vitest'
import { launchContext } from '../demo/app/stress/launch'

it.each([
  [true, false, 'standalone'],
  [false, true, 'standalone'],
  [true, true, 'standalone'],
  [undefined, true, 'standalone'],
  [false, false, 'browser'],
  [undefined, false, 'browser'],
] as const)('detects navigator.standalone=%s and display-mode standalone=%s', (ios, media, context) => {
  expect(launchContext(ios, media)).toEqual({
    context, navigatorStandalone: ios ?? null, displayModeStandalone: media,
  })
})
