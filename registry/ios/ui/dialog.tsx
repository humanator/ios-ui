"use client"

import { GlassSurface } from "@/components/glass-surface"
import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { useInactiveWindow } from "@/hooks/use-fine-pointer"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 touch:bg-[rgb(0_0_0/20%)] desktop:bg-black/17 desktop:dark:bg-black/34 transition-opacity duration-250 ease-out desktop:duration-230 desktop:ease-in-out data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  )
}

type DialogContentProps = DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  /** The host application icon for macOS alerts. */
  desktopIcon?: React.ReactNode
  glassSource?: string | false
}

// Resolve the host icon when the portal mounts, including on subsequent opens.
function DialogContent(props: DialogContentProps) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPopup {...props} />
    </DialogPortal>
  )
}

function DialogPopup({
  className,
  children,
  showCloseButton = true,
  desktopIcon,
  glassSource,
  ...props
}: DialogContentProps) {
  const inactive = useInactiveWindow()
  const popup = React.useRef<HTMLDivElement>(null)
  const appIcon = desktopIcon === undefined && typeof document !== 'undefined'
    ? document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.href
    : undefined
  const icon = appIcon
    ? <img src={appIcon} width={64} height={64} className="-translate-y-0.5" alt="" />
    : desktopIcon
  return (
    <DialogPrimitive.Popup
      ref={popup}
      initialFocus={() => {
        if (desktopIcon === null || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return true
        // Let Return invoke the default alert action rather than the first (often Cancel).
        const panel = popup.current
        if (panel?.querySelector('input, textarea, select, [contenteditable=true]')) return true
        return panel?.querySelector<HTMLButtonElement>('[data-slot=dialog-footer] button[data-variant=default]:enabled') ?? true
      }}
      data-slot="dialog-content"
      data-inactive={inactive || undefined}
      className={cn(
        "fixed top-1/2 left-1/2 z-50 grid w-[320px] max-w-[calc(100%_-_2rem)] max-h-[calc(100dvh_-_2rem)] overflow-y-auto desktop:w-[260px] desktop:text-center -translate-x-1/2 -translate-y-1/2 gap-[20px] rounded-[34px] desktop:bg-(--mac-panel) touch:alert-glass p-[16px] text-sm desktop:gap-2 desktop:rounded-[18px] desktop:content-center desktop:p-4 desktop:text-[0.8125rem]/4 text-popover-foreground desktop:ring-1 desktop:ring-foreground/10 outline-none desktop:shadow-2xl transition-[scale,translate,opacity] duration-250 ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 touch:data-starting-style:scale-[1.16] desktop:[transition-duration:230ms,230ms,120ms] desktop:data-ending-style:duration-230 desktop:ease-in-out desktop:data-starting-style:-translate-y-[calc(50%+30px)] desktop:data-ending-style:-translate-y-[calc(50%+30px)] motion-reduce:transition-none",
        icon && "desktop:[&>[data-slot=dialog-description]]:mt-0.5",
        inactive && "desktop:[&_[data-slot=dialog-footer]_[data-variant=default]]:bg-(--mac-button) desktop:[&_[data-slot=dialog-footer]_[data-variant=default]]:text-(--mac-label)",
        showCloseButton && "touch:[&_[data-slot=dialog-title]]:pr-8",
        className
      )}
      {...props}
    >
      <GlassSurface shape="alert" source={glassSource} />
      {icon && <div aria-hidden className="touch:hidden mx-auto grid h-[76px] place-items-center">{icon}</div>}
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close
          data-slot="dialog-close"
          render={
            <Button
              variant="ghost"
              className="absolute top-2 right-2"
              size="icon-sm"
            />
          }
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Popup>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1 touch:px-[14px] touch:pt-[6px]", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-wrap gap-2 touch:*:h-auto touch:*:min-h-12 touch:*:flex-[1_1_7rem] touch:*:text-[1.0625rem]/[1.375rem] touch:*:font-medium desktop:mt-2 desktop:gap-2 desktop:justify-end desktop:*:flex-1 desktop:*:rounded-full desktop:*:h-7 desktop:*:text-[0.8125rem]",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-heading text-[1.0625rem]/[1.375rem] font-semibold desktop:text-[0.8125rem]/4 desktop:font-bold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-[0.9375rem]/[1.25rem] text-muted-foreground desktop:text-[0.8125rem]/4 desktop:text-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
