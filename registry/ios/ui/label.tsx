"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-[1.0625rem]/[1.375rem] font-normal desktop:text-[0.8125rem]/[1rem] desktop:text-(--mac-label) desktop:indent-[0.375px] select-none has-[[data-slot=checkbox][data-disabled]]:text-muted-foreground group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }
