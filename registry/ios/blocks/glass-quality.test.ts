import { expect, it } from 'vitest'
import { createGlassQuality } from './glass-quality'

function frames() {
  const monitor = createGlassQuality()
  let now = 1000
  monitor.sample(now)
  return {
    reset: monitor.reset,
    run(count: number, ms: number) {
      return Array.from({ length: count }, () => monitor.sample(now += ms)).at(-1)
    },
  }
}

it('reduces work on sustained misses and recovers one level at a time', () => {
  const f = frames()
  expect(f.run(7, 34)).toBe('full')
  expect(f.run(1, 34)).toBe('reduced')
  expect(f.run(8, 34)).toBe('blur')
  expect(f.run(89, 17)).toBe('blur')
  expect(f.run(1, 17)).toBe('reduced')
  expect(f.run(90, 17)).toBe('full')
})

it('ignores idle gaps, hidden intervals and occasional stalls', () => {
  const f = frames()
  for (let i = 0; i < 20; i++) {
    expect(f.run(1, 40)).toBe('full')
    f.run(5, 16)
  }
  f.run(7, 32)
  f.run(1, 1200)
  expect(f.run(7, 32)).toBe('full')
  f.reset()
  expect(f.run(2, 32)).toBe('full')
})

it('uses observed high refresh cadence without assuming the device supports it', () => {
  const f = frames()
  expect(f.run(90, 16.7)).toBe('full')
  expect(f.run(12, 8.3)).toBe('full')
  expect(f.run(8, 16.7)).toBe('reduced')
})

it('relearns the target after an idle change from 120 to 60 Hz', () => {
  const f = frames()
  f.run(12, 8.3)
  f.run(1, 500)
  expect(f.run(20, 16.7)).toBe('full')
})
