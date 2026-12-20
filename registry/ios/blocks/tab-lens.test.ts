import { expect, it } from 'vitest'
import { spring } from './glass-lens'
import { rubberBand } from './tab-lens'

it('settles at the same position at 60 and 120 Hz and after a missed frame', () => {
  for (const hz of [60, 120]) {
    let point = { x: 100, v: -700 }
    for (let i = 0; i < hz / 4; ++i) point = spring(point.x, point.v, 250, 1 / hz)
    expect(point.x).toBeCloseTo(spring(100, -700, 250, 0.25).x, 8)
    // A small overshoot precedes the final settle.
    expect(Math.abs(point.x - 250)).toBeLessThan(1)
    expect(spring(point.x, point.v, 250, 0.2).x).toBeCloseTo(250, 1)
  }
})

it('retains momentum when reversed and converges after a long pause', () => {
  const point = spring(100, 800, 0, 0.003)
  expect(point.x).toBeGreaterThan(100)
  expect(spring(point.x, point.v, 0, 1).x).toBeCloseTo(0, 4)
})

it('tracks within the bar and resists pulling past either end', () => {
  expect(rubberBand(180, 70, 300)).toBe(180)
  expect(rubberBand(-500, 70, 300)).toBeGreaterThan(56)
  expect(rubberBand(900, 70, 300)).toBeLessThan(314)
  expect(rubberBand(350, 70, 300) - 300).toBeCloseTo(70 - rubberBand(20, 70, 300))
})
