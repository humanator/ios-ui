"use client"

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { cn } from "@/lib/utils"

function Collapsible({ className, ...props }: CollapsiblePrimitive.Root.Props) {
  return (
    <CollapsiblePrimitive.Root
      data-slot="collapsible"
      className={(state) => cn(
        "overflow-hidden rounded-group bg-card text-[1.0625rem]/[1.375rem] desktop:rounded-lg desktop:text-sm",
        typeof className === "function" ? className(state) : className
      )}
      {...props}
    />
  )
}

// iOS 27.2 keeps DisclosureGroup's row and chevron motion with Reduce Motion on.
function CollapsibleTrigger({ className, ...props }: CollapsiblePrimitive.Trigger.Props) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      className={(state) => cn(
        "flex min-h-13 w-full items-center justify-between gap-3 px-5 py-2 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted disabled:opacity-50 desktop:min-h-9 desktop:px-3",
        "after:size-2 after:shrink-0 after:rotate-45 after:border-t-2 after:border-r-2 after:transition-transform after:duration-350 after:ease-chevron data-panel-open:after:rotate-135 rtl:after:-rotate-135 rtl:data-panel-open:after:rotate-135 desktop:motion-reduce:after:duration-0",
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
        "h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-320 ease-disclosure data-starting-style:h-0 data-ending-style:h-0 desktop:motion-reduce:duration-0",
        typeof className === "function" ? className(state) : className
      )}
      {...props}
    >
      <div className="mx-5 touch:min-h-13 shadow-[inset_0_1px_var(--border)] py-3.5 ps-5 desktop:mx-3 desktop:py-2 desktop:ps-3">{children}</div>
    </CollapsiblePrimitive.Panel>
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
