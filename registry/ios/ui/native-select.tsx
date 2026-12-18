import * as React from 'react'
import { cn } from '@/lib/utils'

/** A styled native <select>: accessible, and the OS picker on phones. Matches Input. */
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 desktop:h-7 desktop:px-2 desktop:py-0.5 desktop:text-xs/relaxed dark:bg-input/30',
        className
      )}
      {...props}
    />
  )
}

export { NativeSelect }
