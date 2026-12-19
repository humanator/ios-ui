import * as React from 'react'
import { cn } from '@/lib/utils'

/** Keep the platform menu and keyboard behaviour. On touch the chevrons follow the current value. */
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <span data-slot="select-container" className="relative inline-flex w-fit min-w-0 max-w-full items-center text-primary desktop:contents">
      <select
        data-slot="native-select"
        className={cn(
          'peer h-11 min-w-0 rounded-md py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50',
          'touch:field-sizing-content touch:appearance-none touch:border-0 touch:bg-transparent touch:pe-4 touch:ps-0 touch:text-[1.0625rem] touch:text-primary',
          'desktop:h-7 desktop:w-full desktop:border desktop:border-input desktop:bg-background desktop:px-2 desktop:py-0.5 desktop:text-xs/relaxed desktop:text-foreground desktop:dark:bg-input/30',
          className
        )}
        {...props}
      />
      <svg aria-hidden="true" viewBox="0 0 12 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        className="pointer-events-none absolute end-0 h-4 w-3 peer-disabled:opacity-50 desktop:hidden">
        <path d="m2 6 4-4 4 4m-8 4 4 4 4-4" />
      </svg>
    </span>
  )
}

export { NativeSelect }
