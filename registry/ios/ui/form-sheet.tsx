'use client'

import { createContext, useContext, useId, useRef, useState, type ReactNode } from 'react'
import { GlassSurface } from '@/components/glass-surface'
import { Drawer } from '@base-ui/react/drawer'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { useFinePointer } from '@/hooks/use-fine-pointer'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const sheetHeights = [0.5, 1]
const DesktopContext = createContext(false)

/**
 * A form that slides up as an iOS sheet on touch screens, and opens as a centred dialog with a
 * mouse. Put a FormSheetBody inside: it stays mounted until the sheet has finished closing, then
 * its state goes, so the form starts fresh next time.
 */
export function FormSheet({ open, onOpenChange, children, glassSource, detents = false }: { detents?: boolean; glassSource?: string | false; open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }) {
  const desktop = useFinePointer()
  const [expanded, setExpanded] = useState(false)
  if (desktop) {
    return (
      <DesktopContext value={true}>
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent desktopIcon={null} className="desktop:[&_[data-slot=dialog-close]:not(:focus-visible)]:opacity-0 desktop:hover:[&_[data-slot=dialog-close]:not(:focus-visible)]:opacity-100 desktop:w-[320px] desktop:min-h-[140px] desktop:gap-3 desktop:p-4 desktop:text-start">{children}</DialogContent>
        </Dialog>
      </DesktopContext>
    )
  }
  return (
    <Drawer.Root snapPoints={detents ? sheetHeights : undefined} snapPoint={detents ? (expanded ? 1 : 0.5) : undefined}
      onSnapPointChange={point => { if (point !== null) setExpanded(point === 1) }}
      onOpenChangeComplete={visible => { if (!visible) setExpanded(false) }}
      open={open} onOpenChange={onOpenChange}>
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-overlay opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-450 ease-sheet data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:opacity-0 data-swiping:duration-0 motion-reduce:transition-none" />
          <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center px-1.5 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-1.5">
            {/* Base UI applies the live transform, including the offset of an interrupted return. */}
            <Drawer.Popup
              onFocusCapture={event => {
                if (detents && event.target.closest('[data-sheet-scroll]')) setExpanded(true)
              }}
              className={cn(
              // The first upward pan belongs to the sheet. Allow content scrolling only at full height.
              detents && !expanded && '[&_[data-sheet-scroll]]:overflow-clip [&_[data-sheet-scroll]]:touch-none',
              detents && 'h-full transform-[translateY(calc(var(--drawer-snap-point-offset)+var(--drawer-swipe-movement-y,0px)))] pb-[max(0px,calc(var(--drawer-snap-point-offset)+var(--drawer-swipe-movement-y,0px)))]', "relative isolate flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-t-[34px] rounded-b-[58px] alert-glass text-foreground shadow-[0_8px_40px_rgb(0_0_0/12%)] transition-transform duration-450 ease-sheet outline-none data-ending-style:transform-[translateY(calc(100%+0.75rem))] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:transform-[translateY(calc(100%+0.75rem))] data-swiping:duration-0 data-swiping:select-none motion-reduce:transition-none")}>
              <GlassSurface shape="sheet" source={glassSource} />
              {children}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  )
}

/** The title, fields and submit button. `footer` sits beside the submit button on desktop, and below the fields on touch. */
export function FormSheetBody({
  title,
  description,
  submitLabel,
  submitDisabled,
  onSubmit,
  footer,
  children,
}: {
  title: string
  description?: string
  submitLabel: string
  submitDisabled?: boolean
  onSubmit: () => void
  footer?: ReactNode
  children: ReactNode
}) {
  const desktop = useContext(DesktopContext)
  const formId = useId()
  const initialFocus = useRef(true)
  const form = (className: string) => ({
    id: formId,
    className,
    onSubmit: (e: React.FormEvent) => {
      e.preventDefault()
      onSubmit()
    },
  })

  if (desktop) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form {...form('flex flex-col gap-3')} onFocus={event => {
          // AppKit selects the initial editor's contents when a sheet opens.
          const input = event.target
          if (!initialFocus.current) return
          initialFocus.current = false
          if (input instanceof HTMLInputElement && input.type === 'text' && !input.readOnly) input.select()
        }}>
          {children}
          <DialogFooter className="desktop:mt-0 desktop:*:flex-none desktop:*:h-6 desktop:*:rounded-[6px]">
            {footer}
            <Button type="submit" disabled={submitDisabled}>
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </>
    )
  }

  const round = 'grid size-[44px] place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [&_svg]:size-[20px]'
  return (
    <>
      <div className="shrink-0 px-[16px] pt-[5px] pb-2.5">
        <div className="mx-auto mb-1.5 h-[5px] w-[58px] rounded-full bg-grabber" />
        <div className="grid grid-cols-[44px_1fr_44px] items-center gap-2 text-center">
          <Drawer.Close aria-label="Cancel" className={cn(round, 'bg-secondary text-muted-foreground')}>
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2.5} />
          </Drawer.Close>
          <Drawer.Title className="text-[min(1.0625rem,20px)]/[1.3] font-semibold">{title}</Drawer.Title>
          <button type="submit" form={formId} disabled={submitDisabled} aria-label={submitLabel} className={cn(round, 'bg-primary text-primary-foreground')}>
            <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.5} />
          </button>
        </div>
      </div>
      <Drawer.Content data-sheet-scroll="" className="min-h-0 overflow-y-auto overscroll-contain px-[16px] pb-8">
        {description && <Drawer.Description className="px-4 pb-3 text-[0.8125rem]/[1.125rem] text-muted-foreground">{description}</Drawer.Description>}
        <form {...form('flex flex-col gap-5')}>
          {children}
          {footer && <FieldGroup>{footer}</FieldGroup>}
        </form>
      </Drawer.Content>
    </>
  )
}

/** Fields that belong together: one rounded card on touch, a plain stack on desktop. */
export function FieldGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex flex-col touch:[&>*:not(:last-child)]:shadow-[inset_0_-1px_var(--border)] @container/sheet-fields overflow-hidden rounded-group bg-sheet-card px-[16px] desktop:gap-4 desktop:overflow-visible desktop:rounded-none desktop:bg-transparent desktop:px-0',
        className
      )}
    >
      {children}
    </div>
  )
}

/** A label and its control: side by side on touch (or stacked, for long text), label on top on desktop. */
export function FieldRow({ label, htmlFor, stacked, children }: { label: string; htmlFor: string; stacked?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex min-h-13 gap-x-3 text-[1.0625rem]/[1.375rem] desktop:min-h-0 desktop:flex-col desktop:gap-1.5',
        'touch:**:data-[slot=input]:border-0 touch:**:data-[slot=input]:bg-transparent touch:**:data-[slot=input]:px-0 touch:**:data-[slot=input]:text-[1.0625rem] touch:**:data-[slot=input]:ring-0',
        'touch:[&_[data-slot=native-select]]:text-foreground',
        'touch:**:data-[slot=textarea]:border-0 touch:**:data-[slot=textarea]:bg-transparent touch:**:data-[slot=textarea]:p-0 touch:**:data-[slot=textarea]:text-[1.0625rem] touch:**:data-[slot=textarea]:ring-0',
        stacked ? 'flex-col gap-1 py-3' : // At large text sizes the control wraps under its label.
            'flex-wrap items-center touch:py-1 touch:**:data-[slot=input]:flex-[1_1_9rem] touch:**:data-[slot=input]:text-right touch:@min-[14rem]/sheet-fields:**:data-[slot=select-container]:ml-auto touch:@max-[14rem]/sheet-fields:[&>label]:w-full desktop:flex-nowrap desktop:items-stretch'
      )}
    >
      <label htmlFor={htmlFor} className="shrink-0 desktop:text-[0.8125rem]/[1rem] desktop:font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}

/** A command inside the form: a full-width row on touch, an outlined button on desktop. */
export function FieldAction({ destructive, className, ...props }: React.ComponentProps<typeof Button> & { destructive?: boolean }) {
  return (
    <Button
      type="button"
      variant={destructive ? 'destructive' : 'outline'}
      className={cn(
        'touch:h-13 touch:justify-start touch:rounded-none touch:border-x-0 touch:border-t-0 touch:border-border touch:bg-transparent touch:disabled:bg-transparent touch:dark:disabled:bg-transparent touch:px-0 touch:text-[1.0625rem] touch:font-normal touch:last:border-b-0',
        !destructive && 'touch:text-primary',
        className
      )}
      {...props}
    />
  )
}
