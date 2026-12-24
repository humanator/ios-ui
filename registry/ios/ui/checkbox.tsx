"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "@/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-[22px] shrink-0 items-center justify-center rounded-[100px] border-[1.5px] border-[#c5c5c7] transition-[background-color,border-color,box-shadow] touch:transition-none motion-reduce:transition-none touch:active:opacity-60 outline-none dark:border-[#5a5a5e] contrast-more:border-input",
        "after:absolute after:-inset-[13px] desktop:size-4 desktop:rounded-[5.5px] desktop:border-0 desktop:data-unchecked:bg-black/10 desktop:dark:data-unchecked:bg-white/10 desktop:data-disabled:data-checked:opacity-100 desktop:data-disabled:data-checked:bg-(--mac-disabled) desktop:data-disabled:data-checked:text-black/25 desktop:dark:data-disabled:data-checked:text-white/25 desktop:transition-none desktop:not-data-disabled:active:after:inset-0 desktop:not-data-disabled:active:after:rounded-[inherit] desktop:not-data-disabled:active:after:bg-black/10 desktop:dark:not-data-disabled:active:after:bg-white/10 desktop:after:-inset-1 desktop:contrast-more:outline",
        "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 group-has-[:focus-visible]/field-label:ring-0",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        "data-checked:border-transparent data-checked:bg-primary data-checked:text-primary-foreground",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none [&>svg]:size-[16px] desktop:[&>svg]:size-3.5"
      >
        <HugeiconsIcon icon={Tick02Icon} strokeWidth={3} className="desktop:hidden" />
        <svg aria-hidden className="touch:hidden" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7.75 6 11 10.75 4" />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
