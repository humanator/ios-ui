'use client'

import { useEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react'
import { useFinePointer, useInactiveWindow } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

type DatePickerProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue'> & {
  type?: 'date' | 'time' | 'datetime-local'
  value?: string
  defaultValue?: string
  incrementLabel?: string
  decrementLabel?: string
}

// The Australian AppKit editor reserves two places for each numeric segment,
// padding with space instead of zero. Keep seconds and other locales native.
function restingLabel(value: string) {
  if (!value) return null
  const [date, time] = value.includes(':') && !value.includes('T') ? ['', value] : value.split('T')
  if (time && time.length !== 5) return null
  const [year, month, day] = date.split('-')
  const [hour, minute] = time?.split(':') ?? []
  return (
    <>
      {date && <>
        <span data-segment="day">{day.replace(/^0/, '\u2007')}</span>/
        <span data-segment="month">{month.replace(/^0/, '\u2007')}</span>/
        <span data-segment="year">{year}</span>
      </>}
      {date && time && ', \u200a'}
      {time && <>
        <span data-segment="hour">{Number(hour) % 12 || 12}</span>:
        <span data-segment="minute">{minute}</span>{'\u2009'}
        <span data-segment="period">{Number(hour) < 12 ? 'am' : 'pm'}</span>
      </>}
    </>
  )
}

// HTML exposes a civil timestamp for these fields. UTC arithmetic avoids DST
// and clamping the day first keeps a month step from skipping February.
function calendarDays(input: HTMLInputElement, months: number) {
  const start = input.valueAsNumber
  const end = new Date(start)
  const day = end.getUTCDate()
  end.setUTCMonth(end.getUTCMonth() + months + 1, 0)
  end.setUTCDate(Math.min(day, end.getUTCDate()))
  return Math.abs(end.getTime() - start) / 86400000
}

/** Civil values stay in HTML form format. The browser owns localization and editing. */
function DatePicker({ type = 'date', className, incrementLabel = 'Increment', decrementLabel = 'Decrement', ...props }: DatePickerProps) {
  const group = useRef<HTMLSpanElement>(null)
  const inactive = useInactiveWindow()
  const desktop = useFinePointer()
  const [civil, setCivil] = useState('')
  const [focused, setFocused] = useState(false)
  const segment = useRef<string | undefined>(undefined)
  const label = restingLabel(civil)
  useEffect(() => {
    const input = group.current?.querySelector('input')
    if (!input || !desktop || (props.lang || navigator.language).toLowerCase() !== 'en-au') {
      segment.current = undefined
      setCivil('')
      return
    }
    // WebKit can focus an internal date segment without bubbling focusin.
    const sync = () => {
      setFocused(input === document.activeElement)
      setCivil(input.value)
    }
    const blur = () => {
      segment.current = undefined
      setFocused(false)
      setCivil(input.value)
    }
    const reset = () => queueMicrotask(sync)
    sync()
    const form = input.form
    form?.addEventListener('reset', reset)
    input.addEventListener('input', sync)
    input.addEventListener('focus', sync)
    input.addEventListener('blur', blur)
    return () => {
      form?.removeEventListener('reset', reset)
      input.removeEventListener('input', sync)
      input.removeEventListener('focus', sync)
      input.removeEventListener('blur', blur)
    }
  }, [desktop, props.lang, props.value, props.defaultValue, props.form, type])
  // The label stays laid out but invisible over the focused native editor, whose
  // segments line up with it, so clicking another segment there is seen too.
  // WebKit keeps its keyboard selection inside a closed shadow tree.
  function rememberSegment(event: PointerEvent<HTMLSpanElement>) {
    segment.current = undefined
    for (const part of event.currentTarget.querySelectorAll<HTMLElement>('[data-segment]')) {
      const box = part.getBoundingClientRect()
      if (box.width && event.clientX >= box.left && event.clientX < box.right) {
        segment.current = part.dataset.segment
        break
      }
    }
  }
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
    const day = type === 'date' ? 1 : 1440
    let count = type === 'time' ? 60 : day
    if (props.step != null) count = 1
    else if (before && input === document.activeElement) {
      switch (segment.current) {
        case 'month': count = day * calendarDays(input, direction); break
        case 'year': count = day * calendarDays(input, direction * 12); break
        case 'hour': count = 60; break
        case 'minute': count = 1; break
        case 'period': count = 720; break
      }
    }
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
      <span className="touch:contents desktop:relative desktop:inline-flex desktop:min-w-0"
        onPointerDown={label ? rememberSegment : undefined}
        onKeyDown={() => { segment.current = undefined }}>
        <input
          {...props}
          type={type}
          data-slot="date-picker"
          className={cn(
            'min-w-0 max-w-full text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-destructive',
            'touch:field-sizing-content touch:h-[2.125rem] touch:[&:not([type=date])]:h-9 touch:rounded-full touch:border-0 touch:bg-[rgb(120_120_128/12%)] touch:dark:bg-[rgb(119_119_129/24%)] touch:ps-3 touch:pe-1.5 touch:py-0 touch:text-[1.0625rem] touch:leading-[1.375rem] touch:focus:text-primary',
            'desktop:h-6 desktop:rounded-[6px] desktop:border-0 desktop:bg-(--mac-field) desktop:shadow-[0_0_0_1px_light-dark(#ddd,#3d3d3d)] desktop:px-px desktop:[&[type=datetime-local]]:px-0.5 desktop:tracking-[-0.05em] desktop:text-[0.8125rem] desktop:text-(--mac-label)',
            label && !focused && 'peer desktop:[-webkit-text-fill-color:transparent] forced-colors:[-webkit-text-fill-color:currentColor]!',
            className
          )}
        />
        {label && (
          <span aria-hidden data-slot="date-display" className={cn("pointer-events-none absolute inset-0 content-center text-center overflow-hidden whitespace-pre text-[0.8125rem]/4 tabular-nums text-(--mac-label) peer-disabled:opacity-50 touch:hidden forced-colors:hidden", focused && 'invisible')}>
            {label}
          </span>
        )}
      </span>
      {String(props.step).toLowerCase() !== 'any' && (
        <span data-slot="date-stepper"
          // A surrounding label would refocus the field at its first segment.
          onClick={event => event.preventDefault()}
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
              <svg className={direction > 0 ? "translate-y-[0.5px]" : "-translate-y-[0.5px]"} aria-hidden width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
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
