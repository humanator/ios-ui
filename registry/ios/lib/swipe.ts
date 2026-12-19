/** What a swiped row does when the finger lifts. Right is the leading action, left the trailing one. */

// iOS 27.2, 370pt row, slow release: 15 closes, 25 opens, 250 stays open, 260 commits.
// Scale the full swipe down for narrow rows and keep it reachable on tablets.
const OPENS_PAST = 20
const RUNS_PAST = 255

export type SwipeOutcome = 'closed' | 'lead-open' | 'trail-open' | 'lead-run' | 'trail-run'

export function swipeOutcome(dx: number, has: { lead: boolean; trail: boolean }, width = 370): SwipeOutcome {
  const side = dx > 0 ? 'lead' : 'trail'
  const distance = Math.abs(dx)
  if (!has[side] || distance <= OPENS_PAST) return 'closed'
  return distance > RUNS_PAST * Math.min(width / 370, 1) ? `${side}-run` : `${side}-open`
}
