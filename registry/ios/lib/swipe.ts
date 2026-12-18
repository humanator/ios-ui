/** What a swiped row does when the finger lifts. Right is the leading action, left the trailing one. */

const OPENS_PAST = 40
const RUNS_PAST = 190

export type SwipeOutcome = 'closed' | 'lead-open' | 'trail-open' | 'lead-run' | 'trail-run'

export function swipeOutcome(dx: number, has: { lead: boolean; trail: boolean }): SwipeOutcome {
  const side = dx > 0 ? 'lead' : 'trail'
  const distance = Math.abs(dx)
  if (!has[side] || distance <= OPENS_PAST) return 'closed'
  return distance > RUNS_PAST ? `${side}-run` : `${side}-open`
}
