// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PageControl } from './page-control'
import { ProgressView } from './progress-view'
import { ActionSheet } from './action-sheet'

afterEach(cleanup)

it('keeps a long album bounded and restores the starting page on cancellation', () => {
  const change = vi.fn()
  const { container } = render(<PageControl count={200} page={102} onPageChange={change} />)
  expect(container.querySelectorAll('span')).toHaveLength(9)
  const input = screen.getByRole('slider')
  expect(input.getAttribute('aria-valuetext')).toBe('103 / 200')
  fireEvent.pointerDown(input)
  fireEvent.change(input, { target: { value: '130' } })
  expect(change).toHaveBeenLastCalledWith(130)
  fireEvent.pointerCancel(input)
  expect(change).toHaveBeenLastCalledWith(102)
})

it('exposes the progress fraction as a bounded percentage and omits it for a spinner', () => {
  const { rerender } = render(<ProgressView label="Download" />)
  const bar = screen.getByRole('progressbar', { name: 'Download' })
  expect(bar.hasAttribute('aria-valuenow')).toBe(false)
  rerender(<ProgressView label="Download" value={0.52} />)
  expect(bar.getAttribute('aria-valuenow')).toBe('52')
  rerender(<ProgressView label="Download" value={1.2} />)
  expect(bar.getAttribute('aria-valuenow')).toBe('100')
})

it('keeps the separate bottom cancel group independent of destructive actions', async () => {
  const run = vi.fn()
  render(<ActionSheet presentation="bottom" title="Remove file?" trigger="Remove"
    actions={[{ label: 'Delete', destructive: true, run }]} />)
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
  expect(run).not.toHaveBeenCalled()
})
