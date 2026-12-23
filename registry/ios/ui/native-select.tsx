import * as React from 'react'
import { cn } from '@/lib/utils'

/** Keep the platform menu and keyboard behaviour. On touch the chevrons follow the current value. */
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <span data-slot="select-container" className="relative inline-flex w-fit min-w-0 max-w-full items-center text-primary">
      <select
        data-slot="native-select"
        className={cn(
          'peer h-11 min-w-0 rounded-md desktop:rounded-[6px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50',
          'touch:field-sizing-content touch:appearance-none touch:border-0 touch:bg-transparent touch:pe-4 touch:ps-0 touch:text-start touch:disabled:text-muted-foreground touch:text-[1.0625rem] touch:text-primary',
          'desktop:h-6 desktop:max-w-full desktop:appearance-none desktop:border-0 desktop:bg-(--mac-button) desktop:ps-3 desktop:pe-[35px] desktop:py-0.5 desktop:text-[0.8125rem]/[1rem] desktop:text-(--mac-label)',
          className
        )}
        {...props}
      />
      <svg aria-hidden="true" viewBox="0 0 12 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
        className="pointer-events-none absolute end-0 h-4 w-3 touch:peer-disabled:text-muted-foreground peer-disabled:opacity-50 desktop:end-2 desktop:w-2.5 desktop:text-(--mac-label)">
        <path d="M2.5 6 6 2.5 9.5 6M2.5 10 6 13.5 9.5 10" />
      </svg>
    </span>
  )
}

export { NativeSelect }
