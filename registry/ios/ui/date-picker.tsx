import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type DatePickerProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue'> & {
  type?: 'date' | 'time' | 'datetime-local'
  value?: string
  defaultValue?: string
}

/** Civil values stay in HTML form format. The browser owns localization and editing. */
function DatePicker({ type = 'date', className, ...props }: DatePickerProps) {
  return (
    <input
      {...props}
      type={type}
      data-slot="date-picker"
      className={cn(
        'min-w-0 max-w-full text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-destructive',
        'touch:field-sizing-content touch:h-[2.125rem] touch:[&:not([type=date])]:h-9 touch:rounded-full touch:border-0 touch:bg-[rgb(120_120_128/12%)] touch:dark:bg-[rgb(120_120_128/36%)] touch:ps-3 touch:pe-1.5 touch:py-0 touch:text-[1.0625rem] touch:leading-[1.375rem] touch:focus:text-primary',
        'desktop:h-7 desktop:rounded-md desktop:border desktop:border-input desktop:bg-background desktop:px-2 desktop:text-xs desktop:dark:bg-input/30',
        className
      )}
    />
  )
}

export { DatePicker, type DatePickerProps }
