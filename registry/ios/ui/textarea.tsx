import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full resize-none rounded-md desktop:rounded-[6px] touch:min-h-[4.25rem] touch:rounded-none touch:border-0 touch:bg-transparent touch:px-[0.5625rem] touch:pt-[1.375rem] touch:pb-6 touch:text-[1.0625rem]/[1.375rem] touch:caret-primary touch:focus-visible:ring-primary/30 touch:focus-visible:ring-inset touch:focus-visible:rounded-xl touch:aria-invalid:text-destructive touch:aria-invalid:placeholder:text-destructive touch:aria-invalid:[&:not(:focus-visible)]:ring-0 border border-input bg-background px-3 py-2 text-base transition-colors outline-none placeholder:text-placeholder focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 desktop:bg-white desktop:dark:bg-white/7 desktop:border-black/8 desktop:dark:border-white/10 desktop:px-2 desktop:text-[0.8125rem]/[1rem] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
