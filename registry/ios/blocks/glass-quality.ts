export type GlassQuality = 'full' | 'reduced' | 'blur'

// Sample consecutive active frames only. A single slow layout must not change
// quality, and recovery takes longer than a downgrade to prevent oscillation.
export function createGlassQuality() {
  const levels = ['full', 'reduced', 'blur'] as const
  let level = 0
  let last = 0
  let fast = 0
  let interval = 1000 / 60
  let slow = 0
  let stable = 0

  function reset() {
    last = fast = slow = stable = 0
    interval = 1000 / 60
  }

  function sample(now: number): GlassQuality {
    const ms = now - last
    const consecutive = last > 0 && ms > 0 && ms < 100
    last = now
    if (!consecutive) {
      slow = stable = fast = 0
      interval = 1000 / 60
      return levels[level]
    }
    // Require a sequence of fast callbacks before assuming a 120 Hz cadence.
    fast = ms < 11 ? fast + 1 : 0
    if (fast >= 8) interval = 1000 / 120
    if (ms > interval * 1.5) {
      stable = 0
      slow++
      if (slow >= 8) {
        level = Math.min(2, level + 1)
        slow = 0
      }
    } else {
      slow = Math.max(0, slow - 1)
      if (++stable >= 90) {
        level = Math.max(0, level - 1)
        stable = 0
      }
    }
    return levels[level]
  }
  return { sample, reset }
}
