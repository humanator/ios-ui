'use client'

import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type PointerEvent } from 'react'
import { editInput, useControlValue, useHeldTouch } from '@/components/glass-lens'
import { useFinePointer, useInactiveWindow } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

type StepperProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'onChange'> & {
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  onValueChange?: (value: number) => void
  decrementLabel?: string
  incrementLabel?: string
}

type Direction = -1 | 1

// UIStepper repeats every 500ms for the first five steps, every 100ms for the
// next fifteen, then every 50ms.
const delayAfter = (steps: number) => steps < 5 ? 500 : steps < 20 ? 100 : 50

const decimals = (value: number) => {
  const [digits, exponent = '0'] = String(value).split('e')
  return Math.min(100, Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent)))
}

/** Put a label beside it with htmlFor, or pass aria-label. */
export function Stepper({ min = 0, max = 100, step = 1, value, defaultValue = min, onValueChange,
  decrementLabel = 'Decrement', incrementLabel = 'Increment', className, disabled = false, dir, ...props }: StepperProps) {
  const desktop = useFinePointer()
  const inactive = useInactiveWindow()
  const { root, current, update } = useControlValue(value, defaultValue, onValueChange)
  const bounded = Math.max(min, Math.min(max, current))
  const [pressed, setPressed] = useState<Direction | null>(null)
  const hold = useRef<{ id: number; side: Direction | null; steps: number; due: number; timer: number } | null>(null)
  const released = useRef(-Infinity)
  useHeldTouch(root, disabled)

  // Timers outlive the render that started them, so read the live input.
  function change(next: (value: number) => number) {
    const input = root.current?.querySelector('input')
    if (input && !input.disabled) editInput(input, Math.max(Number(input.min), Math.min(Number(input.max), next(input.valueAsNumber))))
  }
  const move = useRef<(direction: Direction) => void>(() => {})
  useEffect(() => {
    move.current = direction => change(value =>
      Number((value + direction * step).toFixed(Math.max(decimals(value), decimals(step)))))
  })

  function stop() {
    clearTimeout(hold.current?.timer)
    hold.current = null
    setPressed(null)
  }
  useEffect(() => { if (disabled) stop() }, [disabled])
  useEffect(() => {
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('blur', stop)
      clearTimeout(hold.current?.timer)
    }
  }, [])

  function repeat() {
    const at = hold.current
    if (!at) return
    // The beat carries on while the finger is outside, without counting.
    if (at.side) {
      at.steps++
      move.current(at.side)
    }
    // Keep to the beat when a timer runs late, without catching up in a burst.
    at.due = Math.max(performance.now(), at.due + (desktop ? 100 : delayAfter(at.steps)))
    at.timer = window.setTimeout(repeat, at.due - performance.now())
  }

  function sideAt(event: PointerEvent<HTMLElement>): Direction | null {
    const box = event.currentTarget.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return null
    if (desktop) return event.clientY < box.top + box.height / 2 ? 1 : -1
    const end = event.clientX >= box.left + box.width / 2
    return end === (getComputedStyle(event.currentTarget).direction === 'rtl') ? -1 : 1
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    props.onKeyDown?.(event)
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'ArrowUp') move.current(1)
    else if (event.key === 'ArrowDown') move.current(-1)
    else if (event.key === 'Home') change(() => min)
    else if (event.key === 'End') change(() => max)
    else return
    event.preventDefault()
  }

  return (
    <span ref={root} dir={dir} data-slot="stepper" data-pressed={pressed ?? undefined}
      onPointerDown={event => {
        if (!event.isPrimary || event.button || disabled) return
        const side = sideAt(event)
        stop()
        setPressed(side)
        if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId)
        // Continuous NSStepper sends its first action on mouse-down.
        if (desktop && side) move.current(side)
        hold.current = { id: event.pointerId, side, steps: 0, due: performance.now() + delayAfter(0), timer: window.setTimeout(repeat, delayAfter(0)) }
      }}
      onPointerMove={event => {
        const at = hold.current
        if (at?.id !== event.pointerId) return
        setPressed(at.side = sideAt(event))
      }}
      onPointerUp={event => {
        const at = hold.current
        if (at?.id !== event.pointerId) return
        const side = sideAt(event)
        released.current = event.timeStamp
        stop()
        if (!desktop && side && !at.steps) move.current(side)
      }}
      onPointerCancel={event => { if (hold.current?.id === event.pointerId) stop() }}
      onLostPointerCapture={event => { if (hold.current?.id === event.pointerId) stop() }}
      onContextMenu={stop}
      className={cn('relative inline-flex h-11 w-[93px] desktop:w-5 desktop:h-6 shrink-0 touch-pan-y items-center align-middle select-none [-webkit-touch-callout:none]', className)}>
      {/* Any step, because the bounds needn't be a whole number of steps apart. */}
      <input {...props} type="number" inputMode="none" min={min} max={max} step="any" value={bounded} disabled={disabled}
        onChange={event => update(event.target.valueAsNumber)} onKeyDown={onKeyDown}
        onBeforeInput={event => event.preventDefault()} onPaste={event => event.preventDefault()}
        className="peer pointer-events-none absolute inset-0 size-full appearance-none opacity-0" />
      <span className="relative flex h-8 desktop:h-6 desktop:bg-transparent desktop:dark:bg-transparent desktop:flex-col-reverse desktop:rounded-[6px] desktop:before:inset-y-auto desktop:before:top-[calc(50%-0.5px)] desktop:before:start-[3px] desktop:before:w-3.5 desktop:before:h-px desktop:before:bg-black/[0.14] desktop:dark:before:bg-white/[0.14] w-full overflow-hidden rounded-full bg-[rgb(60_60_67/9%)] text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 dark:bg-[rgb(235_235_245/8%)] contrast-more:bg-[rgb(60_60_67/40%)] dark:contrast-more:bg-[rgb(235_235_245/20%)] before:pointer-events-none before:absolute before:inset-y-1 before:start-[46px] before:w-px before:bg-(--quiet) [--quiet:rgb(60_60_67/30%)] dark:[--quiet:rgb(235_235_245/30%)] contrast-more:[--quiet:rgb(60_60_67/70%)] dark:contrast-more:[--quiet:rgb(235_235_245/55%)]">
        {([-1, 1] as const).map(direction => {
          const spent = disabled || (direction < 0 ? bounded <= min : bounded >= max)
          const label = direction < 0 ? decrementLabel : incrementLabel
          return (
            <button key={direction} type="button" tabIndex={-1} disabled={disabled} aria-disabled={spent || undefined}
              aria-label={props['aria-label'] ? `${props['aria-label']}, ${label}` : label}
              onClick={event => {
                // Pointers have already stepped. VoiceOver and Switch Control only click.
                if (event.detail === 0 || event.timeStamp - released.current > 700) move.current(direction)
              }}
              className={cn('relative grid h-full desktop:h-3 flex-1 cursor-default place-items-center outline-none', inactive ? 'desktop:text-black/50 desktop:dark:text-white/55' : 'desktop:text-(--mac-label)', spent ? 'text-(--quiet) desktop:bg-black/4 desktop:dark:bg-white/4' : 'desktop:bg-(--mac-button)', spent && !inactive && 'desktop:text-black/25 desktop:dark:text-white/25',
                pressed === direction && !spent && 'before:absolute before:inset-0 before:bg-black/8 before:[mix-blend-mode:plus-darker] dark:not-supports-[mix-blend-mode:plus-darker]:before:bg-black/45 desktop:before:bg-black/10 desktop:dark:before:bg-white/10 desktop:before:[mix-blend-mode:normal]')}>
              <svg aria-hidden fill="none" className="desktop:size-[13px]" width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth={desktop ? 1.6 : 2} strokeLinecap="round">
                <path d={desktop ? (direction < 0 ? "M3 5l4 4 4-4" : "M3 9l4-4 4 4") : direction < 0 ? 'M1 7h12' : 'M1 7h12M7 1v12'} />
              </svg>
            </button>
          )
        })}
      </span>
    </span>
  )
}
