// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { spring } from './glass-lens'
import { createTabLens, rubberBand, tabDeformation } from './tab-lens'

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

it('keeps a quick tap raised through travel even when release precedes the first frame', () => {
  const nav = document.createElement('nav')
  nav.innerHTML = '<div data-slot="tab-selection"></div><div hidden></div>'
  const lens = nav.lastElementChild as HTMLElement
  nav.firstElementChild!.getBoundingClientRect = () => new DOMRect(0, 0, 100, 54)
  let frame: FrameRequestCallback
  vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) => { frame = tick; return 1 })
  vi.stubGlobal('matchMedia', () => new EventTarget())
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
  const motion = createTabLens(nav, lens)
  try {
    motion.press(135, 135)
    motion.release(135)
    frame!(1100)
    expect(parseFloat(lens.style.transform.replace('translateX(', ''))).toBeCloseTo(108, -1)
    frame!(1200)
    expect(Number(lens.style.getPropertyValue('--lift'))).toBeGreaterThan(0.95)
    frame!(1300)
    expect(Number(lens.style.getPropertyValue('--lift'))).toBeGreaterThan(0.2)
    frame!(1500)
    expect(lens.hidden).toBe(true)
  } finally {
    motion.dispose()
    now.mockRestore()
    vi.unstubAllGlobals()
  }
})

it('keeps slow pulls round and limits stretch through reversal and flicks', () => {
  expect(tabDeformation(0)).toBe(0)
  expect(tabDeformation(85)).toBeLessThan(0.04)
  expect(tabDeformation(280)).toBeCloseTo(0.22, 1)
  expect(tabDeformation(610)).toBeCloseTo(0.58, 1)
  expect(tabDeformation(-610)).toBe(tabDeformation(610))
  expect(tabDeformation(2500)).toBeLessThan(1)
})
