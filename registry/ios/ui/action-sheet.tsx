'use client'

import { Popover } from '@base-ui/react/popover'
import { Dialog } from '@base-ui/react/dialog'
import type { ReactNode } from 'react'

export function ActionSheet({ trigger, title, message, actions, cancelLabel = 'Cancel', presentation = 'anchored' }: {
  presentation?: 'anchored' | 'bottom'
  trigger: ReactNode
  title: string
  message?: string
  actions: { label: string; destructive?: boolean; disabled?: boolean; run: () => void }[]
  cancelLabel?: string
}) {
  const row = 'block w-full min-h-14 px-4 py-2 active:bg-menu-highlight disabled:opacity-40 desktop:min-h-8'
  if (presentation === 'anchored') return <Popover.Root modal>
    <Popover.Trigger data-slot="action-sheet" className="min-h-11 text-primary active:opacity-50 desktop:min-h-6">{trigger}</Popover.Trigger>
    <Popover.Portal>
      <Popover.Backdrop className="fixed inset-0 z-50 dark:bg-black/60" />
      <Popover.Positioner side="inline-end" collisionAvoidance={{ side: 'flip', align: 'shift', fallbackAxisSide: 'end' }} sideOffset={12} collisionPadding={12} className="z-[60]">
        <Popover.Popup className="relative w-[240px] max-w-[calc(100vw-24px)] origin-(--transform-origin) rounded-[34px] menu-glass dark:bg-[rgb(58_58_60/85%)] p-4 text-start outline-none transition-[scale,opacity] duration-350 ease-menu data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none desktop:rounded-xl">
          <Popover.Arrow className="size-4 rotate-45 bg-[#f7f7f8] dark:bg-[#353538] data-[side=bottom]:-top-2 data-[side=top]:-bottom-2 data-[side=inline-end]:-start-2 data-[side=inline-start]:-end-2 data-[side=left]:-right-2 data-[side=right]:-left-2" />
          <div className="relative max-h-[calc(var(--available-height)-2rem)] overflow-auto">
            <Popover.Title className="mx-3 mt-1 text-[1.0625rem] font-semibold">{title}</Popover.Title>
            {message && <Popover.Description className="mx-3 mt-1 text-[0.9375rem]/5 text-muted-foreground">{message}</Popover.Description>}
            <div className="mt-5 space-y-2">
              {actions.map(action => <Popover.Close key={action.label} disabled={action.disabled} onClick={action.run}
                className={'block min-h-12 w-full rounded-full bg-foreground/10 dark:bg-white/15 px-3 py-2 text-[1.0625rem] active:bg-menu-highlight disabled:opacity-40 desktop:min-h-8 ' + (action.destructive ? 'text-destructive' : 'text-primary')}>{action.label}</Popover.Close>)}
            </div>
          </div>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  return <Dialog.Root>
    <Dialog.Trigger data-slot="action-sheet" className="min-h-11 text-primary active:opacity-50 desktop:min-h-6">{trigger}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-overlay transition-opacity data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <Dialog.Popup className="fixed inset-x-2 bottom-[max(8px,env(safe-area-inset-bottom))] z-50 mx-auto flex max-h-[90dvh] max-w-lg flex-col gap-2 text-center text-xl text-primary outline-none transition-transform duration-450 ease-sheet data-starting-style:translate-y-[110%] data-ending-style:translate-y-[110%] desktop:inset-y-0 desktop:my-auto desktop:h-fit desktop:max-w-xs desktop:text-sm desktop:data-starting-style:translate-y-0 desktop:data-ending-style:translate-y-0 motion-reduce:transition-none">
        <div className="alert-glass divide-y divide-border overflow-y-auto rounded-[30px] desktop:rounded-2xl">
          <div className="p-4 text-sm text-muted-foreground">
            <Dialog.Title className="font-semibold">{title}</Dialog.Title>
            {message && <Dialog.Description>{message}</Dialog.Description>}
          </div>
          {actions.map(action => <Dialog.Close key={action.label} disabled={action.disabled} onClick={action.run}
            className={row + (action.destructive ? ' text-destructive' : '')}>{action.label}</Dialog.Close>)}
        </div>
        <Dialog.Close className={row + ' alert-glass shrink-0 rounded-full font-semibold'}>{cancelLabel}</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
}
