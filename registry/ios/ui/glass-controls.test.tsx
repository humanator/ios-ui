// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Switch } from './switch'
import { Slider } from './slider'
import { SegmentedControl } from './segmented-control'
import { Stepper } from './stepper'

// These gesture fixtures model the iOS layout, including the horizontal stepper.
vi.mock('@/hooks/use-fine-pointer', () => ({ useFinePointer: () => false, useInactiveWindow: () => false }))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const options = [
  { label: 'One', value: 'one' },
  { label: 'Two', value: 'two', disabled: true },
  { label: 'Three', value: 'three' },
]

it('serializes native inputs and restores uncontrolled defaults after reset', () => {
  const { container } = render(
    <form>
      <Switch name="lights" defaultChecked aria-label="Lights" />
      <Slider name="level" min={2} max={12} step={2} defaultValue={6} aria-label="Level" />
      <Stepper name="copies" min={1} defaultValue={3} aria-label="Copies" />
      <SegmentedControl name="mode" options={options} aria-label="Mode" />
    </form>
  )
  const form = container.querySelector('form')!
  const data = () => Object.fromEntries(new FormData(form))
  expect(data()).toEqual({ lights: 'on', level: '6', copies: '3', mode: 'one' })
  fireEvent.click(screen.getByRole('switch'))
  fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' })
  fireEvent.change(screen.getByRole('slider'), { target: { value: '10' } })
  fireEvent.click(screen.getByLabelText('Three'))
  expect(data()).toEqual({ level: '10', copies: '4', mode: 'three' })
  fireEvent.reset(form)
  expect(data()).toEqual({ lights: 'on', level: '6', copies: '3', mode: 'one' })
})

it('keeps controlled values authoritative and ignores disabled choices', () => {
  const change = vi.fn()
  render(<>
    <SegmentedControl options={options} aria-label="Mode" value="one" onValueChange={change} />
    <Switch aria-label="Lights" checked={false} onCheckedChange={change} />
    <Slider aria-label="Size" disabled value={55} />
  </>)
  screen.getByLabelText('Two').click()
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(screen.getByLabelText('Three'))
  expect(change).toHaveBeenCalledWith('three')
  expect((screen.getByLabelText('One') as HTMLInputElement).checked).toBe(true)
  fireEvent.click(screen.getByRole('switch'))
  expect(change).toHaveBeenCalledWith(true)
  expect((screen.getByRole('switch') as HTMLInputElement).checked).toBe(false)
  expect((screen.getByRole('slider') as HTMLInputElement).disabled).toBe(true)
})

// jsdom has no layout, so a pointer at 0,0 is always over the end button.
const finger = { isPrimary: true, button: 0, pointerId: 1, clientX: 0, clientY: 0 }
const held = (ms: number) => act(() => vi.advanceTimersByTime(ms))

it('repeats on the cadence measured on iOS 27.3', () => {
  vi.useFakeTimers()
  const times: number[] = []
  const started = Date.now()
  render(<Stepper aria-label="Copies" max={1000} onValueChange={() => times.push(Date.now() - started)} />)
  fireEvent.pointerDown(screen.getByLabelText('Copies, Increment'), finger)
  held(4200)
  expect(times).toEqual([
    500, 1000, 1500, 2000, 2500,
    ...Array.from({ length: 15 }, (_, i) => 2600 + i * 100),
    4050, 4100, 4150, 4200,
  ])
})

it.each(['pointerUp', 'pointerCancel', 'lostPointerCapture', 'contextMenu'] as const)('stops repeating on %s', end => {
  vi.useFakeTimers()
  const change = vi.fn()
  render(<Stepper aria-label="Copies" onValueChange={change} />)
  const button = screen.getByLabelText('Copies, Increment')
  fireEvent.pointerDown(button, finger)
  held(1000)
  fireEvent[end](button, finger)
  held(5000)
  expect(change.mock.calls).toEqual([[1], [2]])
})

it('stops repeating when it unmounts or is disabled', () => {
  vi.useFakeTimers()
  const change = vi.fn()
  const { rerender, unmount } = render(<Stepper aria-label="Copies" onValueChange={change} />)
  fireEvent.pointerDown(screen.getByLabelText('Copies, Increment'), finger)
  held(500)
  rerender(<Stepper aria-label="Copies" onValueChange={change} disabled />)
  held(2000)
  rerender(<Stepper aria-label="Copies" onValueChange={change} />)
  held(2000)
  expect(change).toHaveBeenCalledTimes(1)
  fireEvent.pointerDown(screen.getByLabelText('Copies, Increment'), finger)
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('clamps steps to bounds that are not a whole number of steps apart', () => {
  const change = vi.fn()
  render(<Stepper aria-label="Bags" max={5} step={2} defaultValue={2} onValueChange={change} />)
  const input = screen.getByRole('spinbutton', { name: 'Bags' }) as HTMLInputElement
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'End', 'Home']) {
    fireEvent.keyDown(input, { key })
  }
  expect(change.mock.calls.flat()).toEqual([4, 5, 3, 1, 0, 5, 0])
  expect(input.validity.valid).toBe(true)
  expect(screen.getByLabelText('Bags, Decrement').getAttribute('aria-disabled')).toBe('true')
  expect(screen.getByLabelText('Bags, Increment').getAttribute('aria-disabled')).toBe(null)
})

it('steps decimals without rounding errors and returns to the start', () => {
  const change = vi.fn()
  render(<Stepper aria-label="Dose" min={-1} max={1} step={0.1} defaultValue={0} onValueChange={change} />)
  const input = screen.getByRole('spinbutton')
  for (let i = 0; i < 3; i++) fireEvent.keyDown(input, { key: 'ArrowUp' })
  for (let i = 0; i < 3; i++) fireEvent.keyDown(input, { key: 'ArrowDown' })
  expect(change.mock.calls.flat()).toEqual([0.1, 0.2, 0.3, 0.2, 0.1, 0])
})

it('lets assistive technology click the buttons and leaves controlled values alone', () => {
  const change = vi.fn()
  render(<Stepper aria-label="Copies" value={2} onValueChange={change} incrementLabel="Plus" />)
  fireEvent.click(screen.getByLabelText('Copies, Plus'))
  fireEvent.click(screen.getByLabelText('Copies, Plus'))
  expect(change.mock.calls).toEqual([[3], [3]])
  expect((screen.getByRole('spinbutton') as HTMLInputElement).value).toBe('2')
})

it('leaves touch scrolling alone when controls become disabled', () => {
  const controls = (disabled: boolean) => <><Slider disabled={disabled} /><Stepper disabled={disabled} /></>
  const { rerender } = render(controls(false))
  for (const disabled of [false, true, false]) {
    rerender(controls(disabled))
    for (const role of ['slider', 'spinbutton']) {
      const root = screen.getByRole(role).parentElement!
      fireEvent.touchStart(root, { touches: [{ clientX: 0, clientY: 0 }] })
      expect(fireEvent.touchMove(root, { touches: [{ clientX: 0, clientY: 2 }] })).toBe(disabled)
    }
  }
})

it('commits the release coordinate when there are too few samples to glide', () => {
  render(<Slider />)
  const input = screen.getByRole('slider') as HTMLInputElement
  const root = input.parentElement!
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 44))
  const commits: string[] = []
  input.addEventListener('change', () => commits.push(input.value))
  fireEvent.pointerDown(root, { ...finger, clientX: 50 })
  fireEvent.pointerMove(root, { ...finger, clientX: 61 })
  fireEvent.pointerUp(root, { ...finger, clientX: 71 })
  expect(commits).toEqual(['60'])
})

it('accepts click-only activations immediately after a pointer step', () => {
  const change = vi.fn()
  render(<Stepper aria-label="Copies" onValueChange={change} />)
  const plus = screen.getByLabelText('Copies, Increment')
  fireEvent.pointerDown(plus, finger)
  fireEvent.pointerUp(plus, finger)
  fireEvent.click(plus, { detail: 1 })
  fireEvent.click(plus, { detail: 0 })
  fireEvent.click(screen.getByLabelText('Copies, Decrement'), { detail: 0 })
  expect(change.mock.calls.flat()).toEqual([1, 2, 1])
})
