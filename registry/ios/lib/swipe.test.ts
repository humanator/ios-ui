import { describe, expect, it } from 'vitest'
import { swipeOutcome } from './swipe'

const both = { lead: true, trail: true }

describe('swipeOutcome', () => {
  it.each([
    [0, 'closed'],
    [40, 'closed'],
    [41, 'lead-open'],
    [190, 'lead-open'],
    [191, 'lead-run'],
    [-40, 'closed'],
    [-41, 'trail-open'],
    [-190, 'trail-open'],
    [-191, 'trail-run'],
  ])('a row let go at %ipx is %s', (dx, outcome) => {
    expect(swipeOutcome(dx, both)).toBe(outcome)
  })

  it('stays closed in a direction with no action', () => {
    for (const dx of [41, 191]) {
      expect(swipeOutcome(dx, { lead: false, trail: true })).toBe('closed')
      expect(swipeOutcome(-dx, { lead: true, trail: false })).toBe('closed')
    }
  })
})
