'use client'

import { useRef, type ComponentProps } from 'react'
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

  // Keep native constraint validation, local civil time and keyboard editing.
  // Browsers do not expose the focused date segment, so step the configured unit.
  function adjust(direction: number) {
    const input = group.current?.querySelector('input')
    if (!input || input.disabled || input.readOnly) return
    const before = input.value
    if (direction > 0) input.stepUp()
    else input.stepDown()
    if (before === input.value) return
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }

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
        <span className="touch:hidden flex w-5 shrink-0 flex-col overflow-hidden rounded-[6px] bg-(--mac-button) text-black/50 dark:text-white/50">
          {[1, -1].map(direction => (
            <button key={direction} type="button" tabIndex={-1} disabled={props.disabled || props.readOnly}
              aria-label={direction > 0 ? incrementLabel : decrementLabel}
              onMouseDown={event => event.preventDefault()}
              onClick={() => adjust(direction)}
              className="grid h-3 place-items-center enabled:active:bg-black/10 disabled:opacity-50 last:relative last:before:absolute last:before:top-0 last:before:h-px last:before:w-3.5 last:before:bg-current/25">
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
