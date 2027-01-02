'use client'

import type { ReactNode } from 'react'
import { Menu as M } from '@base-ui/react/menu'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { GlassSurface } from '@/components/glass-surface'
import { cn } from '@/lib/utils'

export type MenuAction = {
  label: string
  icon?: IconSvgElement
  disabled?: boolean
  destructive?: boolean
} & ({ run: () => void; children?: never } | { children: MenuEntry[]; run?: never })
export type MenuEntry = MenuAction | 'separator'

// The trigger resolves from blur after the menu has collapsed on iOS 27.3.
export const menuTriggerMotion = 'touch:motion-safe:transition-[filter,opacity] touch:motion-safe:delay-100 touch:motion-safe:duration-[650ms,300ms] touch:motion-safe:ease-out touch:motion-safe:data-popup-open:delay-0 touch:motion-safe:data-popup-open:duration-100 touch:motion-safe:data-popup-open:opacity-0 touch:motion-safe:data-popup-open:blur-[4px]'

export const menuRow = 'relative flex min-h-[2.625rem] items-center gap-3.5 rounded-[21px] px-5 py-2 text-[1.0625rem]/[1.375rem] outline-none data-highlighted:bg-menu-highlight data-tracked:bg-menu-highlight data-disabled:text-placeholder desktop:min-h-6 desktop:gap-2 desktop:rounded-[7px] desktop:px-[11px] desktop:py-1 desktop:text-[0.8125rem]/4 desktop:data-highlighted:bg-primary desktop:data-highlighted:text-primary-foreground'

// Use non-passive listeners so Safari cannot scroll the page or click the
// original item after the finger has moved to a different command.
function trackMenuTouches(node: HTMLElement | null) {
  if (!node) return
  const panel = node
  // On iPhone, preventing touchmove after the tracking threshold is too late.
  // Give Safari the scroll policy before contact and preserve long-menu scrolling.
  function updateTouchAction() {
    panel.style.touchAction = panel.scrollHeight > panel.clientHeight ? 'pan-y' : ''
  }
  const resize = new ResizeObserver(updateTouchAction)
  resize.observe(panel)
  const items = new MutationObserver(updateTouchAction)
  items.observe(panel, { childList: true, subtree: true, characterData: true })
  updateTouchAction()
  let start: Touch | undefined
  let tracked: HTMLElement | null = null
  let moved = false
  function reset() {
    start = undefined
    moved = false
    tracked?.removeAttribute('data-tracked')
    tracked = null
  }
  function down(event: TouchEvent) {
    reset()
    if (event.touches.length === 1 && panel.scrollHeight <= panel.clientHeight) start = event.touches[0]
  }
  function move(event: TouchEvent) {
    const touch = event.changedTouches[0]
    if (!start || touch.identifier !== start.identifier) return
    moved ||= Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > 10
    if (!moved) return
    if (event.cancelable) event.preventDefault()
    tracked?.removeAttribute('data-tracked')
    const item = document.elementFromPoint(touch.clientX, touch.clientY)?.closest<HTMLElement>('[role^="menuitem"]')
    tracked = item && panel.contains(item) && !item.hasAttribute('data-disabled') ? item : null
    tracked?.setAttribute('data-tracked', '')
  }
  function up(event: TouchEvent) {
    if (moved) move(event)
    const selected = tracked
    reset()
    selected?.click()
  }
  node.addEventListener('touchstart', down)
  node.addEventListener('touchmove', move, { passive: false })
  node.addEventListener('touchend', up, { passive: false })
  node.addEventListener('touchcancel', reset)
  return () => {
    reset()
    resize.disconnect()
    items.disconnect()
    node.removeEventListener('touchstart', down)
    node.removeEventListener('touchmove', move)
    node.removeEventListener('touchend', up)
    node.removeEventListener('touchcancel', reset)
  }
}

export function MenuPanel({ children }: { children: ReactNode }) {
  return <M.Portal>
    <M.Positioner sideOffset={5} collisionPadding={8} className="z-[70]">
      <M.Popup ref={trackMenuTouches}
        className="relative isolate touch-none max-h-(--available-height) w-[250px] max-w-[calc(100vw-16px)] origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-[34px] p-2.5 text-popover-foreground outline-none select-none touch:menu-glass desktop:w-max desktop:min-w-40 desktop:rounded-[10px] desktop:bg-(--mac-panel) desktop:p-[5px] desktop:shadow-md transition-[scale,opacity] duration-350 ease-menu data-starting-style:opacity-0 data-ending-style:opacity-0 touch:data-starting-style:scale-20 touch:data-ending-style:scale-20 motion-reduce:transition-none desktop:duration-170">
        <GlassSurface shape="alert" />
        {children}
      </M.Popup>
    </M.Positioner>
  </M.Portal>
}

export function MenuItems({ actions }: { actions: MenuEntry[] }) {
  return actions.map((action, i) => {
    if (action === 'separator') return <M.Separator key={i} className="mx-3 my-2 h-px bg-border desktop:my-1" />
    const label = <>{action.icon && <HugeiconsIcon icon={action.icon} aria-hidden className="size-5 desktop:size-3.5" />}{action.label}</>
    return action.children ? <M.SubmenuRoot key={i}>
      <M.SubmenuTrigger disabled={action.disabled} className={menuRow}>{label}<span aria-hidden className="ms-auto rtl:rotate-180">›</span></M.SubmenuTrigger>
      <MenuPanel><MenuItems actions={action.children} /></MenuPanel>
    </M.SubmenuRoot> : <M.Item key={i} disabled={action.disabled} onClick={action.run}
      className={cn(menuRow, action.destructive && !action.disabled && 'text-destructive')}>{label}</M.Item>
  })
}

export function Menu({ children, actions, label }: { children: ReactNode; actions: MenuEntry[]; label: string }) {
  return <M.Root>
    <M.Trigger data-slot="menu" aria-label={label} className={cn(menuTriggerMotion, 'min-h-11 min-w-11 text-primary active:opacity-50 desktop:min-h-6')}>{children}</M.Trigger>
    <MenuPanel><MenuItems actions={actions} /></MenuPanel>
  </M.Root>
}
