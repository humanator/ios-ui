"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon, InformationCircleIcon, Alert02Icon, MultiplicationSignCircleIcon, Loading03Icon } from "@hugeicons/core-free-icons"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      offset={{ bottom: "max(var(--ios-toast-bottom, 24px), env(safe-area-inset-bottom, 0px) + 16px)" }}
      mobileOffset={{ bottom: "max(var(--ios-toast-bottom, 16px), env(safe-area-inset-bottom, 0px) + 16px)" }}
      className="toaster group"
      icons={{
        success: (
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4" />
        ),
        info: (
          <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} className="size-4" />
        ),
        warning: (
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} className="size-4" />
        ),
        error: (
          <HugeiconsIcon icon={MultiplicationSignCircleIcon} strokeWidth={2} className="size-4" />
        ),
        loading: (
          <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast touch:select-none touch:glass! touch:min-h-13! touch:data-[swiping=false]:data-[removed=false]:duration-500! touch:data-[swiping=false]:data-[removed=false]:ease-status! touch:data-[removed=true]:duration-200! touch:data-[removed=true]:ease-out! touch:motion-reduce:transition-none! touch:rounded-group! touch:border-0! touch:px-5! touch:py-1! touch:gap-3! touch:text-foreground!",
          title: "touch:text-[0.9375rem]/[1.25rem]! touch:font-semibold!",
          description: "touch:text-[0.8125rem]/[1.125rem]! touch:text-muted-foreground!",
          actionButton:
            "bg-primary! font-semibold! text-primary-foreground! touch:bg-transparent! touch:text-primary! touch:h-[44px]! touch:min-w-[44px]! touch:active:opacity-50! touch:rounded-full! touch:px-0! touch:text-[0.9375rem]!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
