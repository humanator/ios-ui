/** Right reveals the leading action, left the trailing one. All positions are row-relative. */
export type SwipeOutcome = 'closed' | 'lead-open' | 'trail-open' | 'lead-run' | 'trail-run'

const REVEAL = 20

export function swipeOutcome(
  dx: number,
  has: { lead: boolean; trail: boolean },
  width = 370,
  { from = 0, releaseX = 0 } = {}
): SwipeOutcome {
  const side = dx > 0 ? 'lead' : 'trail'
  const distance = Math.abs(dx)
  if (!has[side] || distance <= REVEAL) return 'closed'
  if (Math.sign(dx) === Math.sign(from) && Math.abs(from) - distance > REVEAL) return 'closed'

  // iOS 27.2: the same distances worked at 270–1800pt/s. A fast flick alone
  // didn't commit. Keep the phone distances reachable on larger screens.
  const span = Math.min(width, 370)
  if (side === 'lead') return distance > span * 0.58 ? 'lead-run' : 'lead-open'

  // Delete also requires lifting near the leading edge. Interpolate the
  // measured release zones on 286–370pt rows (see reference/README.md).
  const zone = 30 + (370 - Math.max(span, 286)) * 0.16
  return distance > (span * 255) / 370 && releaseX < zone ? 'trail-run' : 'trail-open'
}
