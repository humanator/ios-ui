"use client"

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { cn } from "@/lib/utils"

function Collapsible({ className, ...props }: CollapsiblePrimitive.Root.Props) {
  return (
    <CollapsiblePrimitive.Root
      data-slot="collapsible"
      className={(state) => cn(
        "overflow-hidden rounded-group bg-card text-[1.0625rem]/[1.375rem] desktop:w-full desktop:rounded-none desktop:bg-transparent desktop:text-[0.8125rem]/4 desktop:text-(--mac-label)",
        typeof className === "function" ? className(state) : className
      )}
      {...props}
    />
  )
}

// AppKit opens a disclosure without animation. iOS 27.2 keeps DisclosureGroup's row and chevron motion with Reduce Motion on.
function CollapsibleTrigger({ className, ...props }: CollapsiblePrimitive.Trigger.Props) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      className={(state) => cn(
        "flex min-h-13 w-full items-center justify-between gap-3 px-5 py-2 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset touch:active:bg-muted desktop:active:after:opacity-65 desktop:dark:after:border-white desktop:dark:after:opacity-100 desktop:dark:active:after:opacity-100 disabled:opacity-50 desktop:min-h-6 desktop:justify-start desktop:gap-[5.5px] desktop:p-0 desktop:after:order-first desktop:after:size-1.5 desktop:after:border-t-[1.5px] desktop:after:border-r-[1.5px] desktop:after:opacity-31",
        "after:size-2 after:shrink-0 after:rotate-45 after:border-t-2 after:border-r-2 after:transition-transform after:duration-350 after:ease-chevron data-panel-open:after:rotate-135 rtl:after:-rotate-135 rtl:data-panel-open:after:rotate-135 desktop:after:duration-0",
        typeof className === "function" ? className(state) : className
      )}
      {...props}
    />
  )
}

function CollapsibleContent({ className, children, ...props }: CollapsiblePrimitive.Panel.Props) {
  return (
    <CollapsiblePrimitive.Panel
      data-slot="collapsible-content"
      className={(state) => cn(
        "h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-320 ease-disclosure data-starting-style:h-0 data-ending-style:h-0 desktop:duration-0",
        typeof className === "function" ? className(state) : className
      )}
      {...props}
    >
      <div className="mx-5 touch:min-h-13 shadow-[inset_0_1px_var(--border)] py-3.5 ps-5 desktop:mx-0 desktop:py-0 desktop:ps-[18px] desktop:shadow-none">{children}</div>
    </CollapsiblePrimitive.Panel>
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
