// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Switch } from './switch'
import { Slider } from './slider'
import { SegmentedControl } from './segmented-control'

afterEach(cleanup)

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
      <SegmentedControl name="mode" options={options} aria-label="Mode" />
    </form>
  )
  const form = container.querySelector('form')!
  const data = () => Object.fromEntries(new FormData(form))
  expect(data()).toEqual({ lights: 'on', level: '6', mode: 'one' })
  fireEvent.click(screen.getByRole('switch'))
  fireEvent.change(screen.getByRole('slider'), { target: { value: '10' } })
  fireEvent.click(screen.getByLabelText('Three'))
  expect(data()).toEqual({ level: '10', mode: 'three' })
  fireEvent.reset(form)
  expect(data()).toEqual({ lights: 'on', level: '6', mode: 'one' })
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
