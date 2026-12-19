"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon, InformationCircleIcon, Alert02Icon, MultiplicationSignCircleIcon, Loading03Icon } from "@hugeicons/core-free-icons"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      offset={{ bottom: "var(--ios-toast-bottom, 24px)" }}
      mobileOffset={{ bottom: "var(--ios-toast-bottom, 16px)" }}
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
          toast: "cn-toast touch:glass! touch:min-h-13! touch:motion-reduce:transition-none! touch:rounded-group! touch:border-0! touch:px-5! touch:py-1! touch:gap-3! touch:text-foreground!",
          title: "touch:text-[0.9375rem]/[1.25rem]! touch:font-semibold!",
          description: "touch:text-[0.8125rem]/[1.125rem]! touch:text-muted-foreground!",
          actionButton:
            "bg-primary! font-semibold! text-primary-foreground! touch:bg-transparent! touch:text-primary! touch:h-[44px]! touch:rounded-full! touch:px-0! touch:text-[0.9375rem]!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
