'use client'

import { useEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react'
import { useInactiveWindow } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

type DatePickerProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue'> & {
  type?: 'date' | 'time' | 'datetime-local'
  value?: string
  defaultValue?: string
  incrementLabel?: string
  decrementLabel?: string
}

/** Civil values stay in HTML form format. The browser owns localization and editing. */
function DatePicker({ type = 'date', className, incrementLabel = 'Increment', decrementLabel = 'Decrement', ...props }: DatePickerProps) {
  const group = useRef<HTMLSpanElement>(null)
  const inactive = useInactiveWindow()
  const [pressed, setPressed] = useState<number | null>(null)
  const side = useRef<number | null>(null)
  const timer = useRef(0)
  const released = useRef(-Infinity)

  // Keep native constraint validation, local civil time and keyboard editing.
  // Match AppKit’s initial segment unless the caller specified a step.
  // HTML time and datetime-local inputs default to one-minute steps.
  function adjust(direction: number) {
    const input = group.current?.querySelector('input')
    if (!input || input.disabled || input.readOnly) return
    const before = input.value
    const count = props.step != null || type === 'date' ? 1 : type === 'time' ? 60 : 1440
    if (direction > 0) input.stepUp(count)
    else input.stepDown(count)
    if (before === input.value) return
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }

  // As NSStepper: step on mouse-down, again after 500ms, then every 100ms.
  // Crossing halves reverses, and leaving pauses until the pointer returns.
  function track(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
    side.current = !inside ? null : event.clientY < box.top + box.height / 2 ? 1 : -1
    setPressed(side.current)
  }
  function repeat(delay: number) {
    timer.current = window.setTimeout(() => {
      if (side.current) adjust(side.current)
      repeat(100)
    }, delay)
  }
  function stop() {
    clearTimeout(timer.current)
    timer.current = 0
    side.current = null
    setPressed(null)
  }
  useEffect(() => {
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('blur', stop)
      clearTimeout(timer.current)
    }
  }, [])

  return (
    <span ref={group} className="touch:contents desktop:inline-flex desktop:max-w-full desktop:items-center desktop:gap-1">
      <input
        {...props}
        type={type}
        data-slot="date-picker"
        className={cn(
          'min-w-0 max-w-full text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-destructive',
          'touch:field-sizing-content touch:h-[2.125rem] touch:[&:not([type=date])]:h-9 touch:rounded-full touch:border-0 touch:bg-[rgb(120_120_128/12%)] touch:dark:bg-[rgb(119_119_129/24%)] touch:ps-3 touch:pe-1.5 touch:py-0 touch:text-[1.0625rem] touch:leading-[1.375rem] touch:focus:text-primary',
          'desktop:h-6 desktop:rounded-[6px] desktop:border-0 desktop:bg-(--mac-field) desktop:shadow-[0_0_0_1px_light-dark(#ddd,#3d3d3d)] desktop:px-px desktop:[&[type=datetime-local]]:px-0.5 desktop:tracking-[-0.05em] desktop:text-[0.8125rem] desktop:text-(--mac-label)',
          className
        )}
      />
      {String(props.step).toLowerCase() !== 'any' && (
        <span data-slot="date-stepper"
          onPointerDown={event => {
            if (!event.isPrimary || event.button || props.disabled || props.readOnly) return
            stop()
            if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId)
            track(event)
            if (side.current) adjust(side.current)
            repeat(500)
          }}
          onPointerMove={event => { if (timer.current) track(event) }}
          onPointerUp={event => { released.current = event.timeStamp; stop() }}
          onPointerCancel={stop} onLostPointerCapture={stop} onContextMenu={stop}
          className={cn('touch:hidden flex w-5 shrink-0 flex-col overflow-hidden rounded-[6px] bg-(--mac-button)',
            inactive ? 'text-black/50 dark:text-white/55' : 'text-(--mac-label)')}>
          {[1, -1].map(direction => (
            <button key={direction} type="button" tabIndex={-1} disabled={props.disabled || props.readOnly}
              aria-label={direction > 0 ? incrementLabel : decrementLabel}
              onMouseDown={event => event.preventDefault()}
              onClick={event => {
                // The pointer has already stepped. Assistive technology only clicks.
                if (event.detail === 0 || event.timeStamp - released.current > 700) adjust(direction)
              }}
              className={cn('grid h-3 place-items-center disabled:opacity-50 last:relative last:before:absolute last:before:top-0 last:before:h-px last:before:w-3.5 last:before:bg-black/[0.14] dark:last:before:bg-white/[0.14]',
                pressed === direction && 'bg-black/10 dark:bg-white/10')}>
              <svg aria-hidden width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d={direction > 0 ? 'M1 5l4-4 4 4' : 'M1 1l4 4 4-4'} />
              </svg>
            </button>
          ))}
        </span>
      )}
    </span>
  )
}

export { DatePicker, type DatePickerProps }
