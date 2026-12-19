import { describe, expect, it } from 'vitest'
import { swipeOutcome } from './swipe'

const both = { lead: true, trail: true }

describe('swipeOutcome', () => {
  it.each([
    [0, 'closed'],
    [20, 'closed'],
    [21, 'lead-open'],
    [210, 'lead-open'],
    [225, 'lead-run'],
    [-20, 'closed'],
    [-21, 'trail-open'],
    [-255, 'trail-open'],
    [-256, 'trail-run'],
  ])('a row let go at %ipx is %s', (dx, outcome) => {
    expect(swipeOutcome(dx, both)).toBe(outcome)
  })

  it('requires both sufficient travel and a release near the leading edge for Delete', () => {
    expect(swipeOutcome(-190, both, 370, { releaseX: -6 })).toBe('trail-open')
    expect(swipeOutcome(-260, both, 370, { releaseX: 24 })).toBe('trail-run')
    expect(swipeOutcome(-290, both, 370, { releaseX: 45 })).toBe('trail-open')
  })

  it('scales the commit distance down for narrower rows', () => {
    expect(swipeOutcome(-210, both, 288)).toBe('trail-run')
    expect(swipeOutcome(-210, both, 370)).toBe('trail-open')
  })

  it('stays closed in a direction with no action', () => {
    for (const dx of [21, 256]) {
      expect(swipeOutcome(dx, { lead: false, trail: true })).toBe('closed')
      expect(swipeOutcome(-dx, { lead: true, trail: false })).toBe('closed')
    }
  })
})
