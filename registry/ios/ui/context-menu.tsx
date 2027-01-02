'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ContextMenu as MenuPrimitive } from '@base-ui/react/context-menu'
import { MenuItems, MenuPanel, menuRow, type MenuAction } from '@/components/ui/menu'
import { HugeiconsIcon } from '@hugeicons/react'
import { GlassSurface } from '@/components/glass-surface'
import { placeContextMenu, type Box } from '@/lib/context-menu'
import { cn } from '@/lib/utils'

export type ContextAction = MenuAction

// Measured on iOS 27.3 (see reference/README.md). The preview starts to lift, then the hold commits,
// then the menu opens. Letting go after the commit opens it early.
const LIFTS = 200
const COMMITS = 400
const OPENS = 750
/** Moving further than this turns a hold into a scroll or swipe. */
const TOLERANCE = 10
/** Moving further than this between the commit and the menu calls the menu off. */
const LATE_TOLERANCE = 22
/** A held preview grows by this many points along its longer side. */
const GROWS = 14
const SETTLES_BACK = 200

/** The preview is a copy in <body>, where a list can't clip it. */
interface Lift {
  stage: 'press' | 'cancel' | 'open' | 'close'
  node: HTMLElement
  source: Box
  row: boolean
  /** The source's own corners, and those of the lifted preview. */
  radius: string
  liftedRadius: string
  inherited: CSSProperties
}

interface Press {
  id: number
  x: number
  y: number
  stage: 'wait' | 'held' | 'open' | 'off'
  /** Sliding onto an action only counts once the finger has moved. */
  armed: boolean
  timers: ReturnType<typeof setTimeout>[]
}

const boxOf = (el: Element): Box => {
  const { x, y, width, height } = el.getBoundingClientRect()
  return { x, y, width, height }
}

/** A still copy of the row or control, without anything that could collide with the original. */
function copy(source: HTMLElement) {
  const node = source.cloneNode(true) as HTMLElement
  node.querySelector(':scope > [data-slot=context-menu-button]')?.remove()
  for (const el of [node, ...node.querySelectorAll('*')]) {
    for (const name of ['id', 'name', 'for', 'data-testid', 'data-pressed', 'data-lifted']) el.removeAttribute(name)
  }
  const canvases = source.querySelectorAll('canvas')
  node.querySelectorAll('canvas').forEach((canvas, i) => {
    if (canvases[i].width && canvases[i].height) canvas.getContext('2d')?.drawImage(canvases[i], 0, 0)
  })
  return node
}

function lift(source: HTMLElement, stage: Lift['stage']): Lift {
  const row = source.closest('[data-slot=grouped-row]')
  const shape = getComputedStyle(row || parseFloat(getComputedStyle(source).borderTopLeftRadius) ? source : source.firstElementChild ?? source)
  const { color, font, letterSpacing, textAlign, direction } = getComputedStyle(source)
  const corner = (edge: string) => (row?.matches(edge) ? 'var(--radius-group)' : '0px')
  return {
    stage,
    node: copy(source),
    source: boxOf(source),
    row: !!row,
    radius: row ? `${corner(':first-child')} ${corner(':first-child')} ${corner(':last-child')} ${corner(':last-child')}` : shape.borderRadius,
    liftedRadius: row ? 'var(--radius-group)' : shape.borderRadius,
    inherited: { color, font, letterSpacing, textAlign, direction } as CSSProperties,
  }
}

/** An action may remove its own row. The menu still closes rather than vanishing with it. */
function closeWithoutReact(parts: (HTMLElement | null)[]) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const part of parts) {
    if (!part?.isConnected) continue
    const ghost = part.cloneNode(true) as HTMLElement
    const at = part.getBoundingClientRect()
    ghost.removeAttribute('id')
    ghost.inert = true
    ghost.ariaHidden = 'true'
    if (part.role === 'menu') {
      ghost.removeAttribute('role')
      Object.assign(ghost.style, { position: 'fixed', left: `${at.x}px`, top: `${at.y}px`, zIndex: '52', transition: 'none' })
    }
    document.body.append(ghost)
    const gone = ghost.animate(part.role === 'menu' ? { opacity: 0, scale: 0.2 } : { opacity: 0 }, { duration: 250, easing: 'ease-out', fill: 'forwards' })
    gone.finished.finally(() => ghost.remove())
  }
}

/**
 * Secondary actions for a list row or a control: hold it, right-click it, or press Shift+F10. `label` names
 * the menu, and a button that VoiceOver and the keyboard can reach in place of the hold.
 */
export function ContextMenu({
  label,
  actions,
  disabled = false,
  glassSource,
  className,
  children,
}: {
  label: string
  actions: (ContextAction | 'separator')[]
  disabled?: boolean
  glassSource?: string | false
  className?: string
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const press = useRef<Press | null>(null)
  const slide = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  // One choice per opening, however many clicks a touch produces.
  const live = useRef(false)
  const swallow = useRef(false)
  const layer = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)

  const [lifted, setLifted] = useState<Lift | null>(null)
  const [open, setOpen] = useState(false)
  // Opened with a mouse, or from a desktop keyboard: a compact menu with no preview.
  const [point, setPoint] = useState<Box | null>(null)
  const [popup, setPopup] = useState<HTMLElement | null>(null)
  const [place, setPlace] = useState<ReturnType<typeof placeContextMenu> | null>(null)
  const [tracked, setTracked] = useState(-1)

  const letGo = useCallback(() => {
    press.current?.timers.forEach(clearTimeout)
    if (press.current) press.current.timers = []
    root.current?.removeAttribute('data-pressed')
  }, [])

  const callOff = useCallback((stage: 'off' | null) => {
    letGo()
    if (press.current && stage) press.current.stage = stage
    else press.current = null
    setLifted((l) => l && { ...l, stage: 'cancel' })
  }, [letGo])

  const show = useCallback((at: Box | null, from: HTMLElement | null) => {
    returnTo.current = from
    live.current = true
    setTracked(-1)
    setPlace(null)
    setPoint(at)
    setLifted((l) => (at ? null : l?.stage === 'press' ? { ...l, stage: 'open' } : lift(root.current!, 'open')))
    setOpen(true)
  }, [])

  const hide = () => {
    live.current = false
    setTracked(-1)
    setOpen(false)
    setLifted((l) => l && { ...l, stage: 'close' })
  }

  const showFromKeyboard = (from: HTMLElement | null) => {
    if (disabled || open) return
    letGo()
    press.current = null
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
    show(mouse ? boxOf(root.current!) : null, from)
  }

  // A cancelled lift goes once it has settled back.
  const stage = lifted?.stage
  useEffect(() => {
    if (stage !== 'cancel') return
    const timer = setTimeout(() => setLifted(null), SETTLES_BACK)
    return () => clearTimeout(timer)
  }, [stage])

  // Put the preview and menu in place before they are first painted.
  useLayoutEffect(() => {
    if (!open || point || !popup) return
    const measure = () => {
      const safe = getComputedStyle(layer.current!)
      const inset = { top: parseFloat(safe.paddingTop), right: parseFloat(safe.paddingRight), bottom: parseFloat(safe.paddingBottom), left: parseFloat(safe.paddingLeft) }
      const view = {
        x: inset.left,
        y: inset.top,
        width: layer.current!.clientWidth - inset.left - inset.right,
        height: layer.current!.clientHeight - inset.top - inset.bottom,
      }
      const source = boxOf(root.current!)
      setPlace(placeContextMenu(source, { width: popup.offsetWidth, height: popup.scrollHeight }, view))
      setLifted((l) => l && { ...l, source })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [open, point, popup])

  // A keyboard user starts on the first action.
  useEffect(() => {
    if (popup && open && returnTo.current) popup.querySelector<HTMLElement>('[role=menuitem]')?.focus()
  }, [popup, open])

  // React's touch listeners are passive. Safari decides whether a touch scrolls from its first moves, so these
  // have to be in place before it starts.
  useEffect(() => {
    const el = root.current!
    const held = () => !!press.current && press.current.stage !== 'wait'
    const move = (e: TouchEvent) => held() && e.cancelable && e.preventDefault()
    // Without this Safari clicks whatever is under the finger: the row, or an action that has just appeared.
    const end = (e: TouchEvent) => {
      if (swallow.current && e.cancelable) e.preventDefault()
      swallow.current = false
    }
    const scroll = () => press.current?.stage === 'wait' && callOff(null)
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end, { passive: false })
    window.addEventListener('scroll', scroll, { capture: true, passive: true })
    return () => {
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      window.removeEventListener('scroll', scroll, { capture: true })
      letGo()
    }
  }, [callOff, letGo])

  const parts = useRef<(HTMLElement | null)[]>([])
  useLayoutEffect(() => {
    parts.current = open ? [backdrop.current, layer.current, popup] : []
  })
  useLayoutEffect(() => () => closeWithoutReact(parts.current), [])

  const actionAt = (e: PointerEvent) => {
    const item = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-index]')
    return item && popup?.contains(item) && !item.ariaDisabled ? Number(item.dataset.index) : -1
  }
  const choose = (index: number) => {
    const action = actions[index]
    if (!live.current || !action || action === 'separator' || action.disabled) return
    if (action.children) {
      popup?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.click()
      return
    }
    hide()
    action.run()
  }

  const down = (e: PointerEvent) => {
    if (!e.isPrimary) {
      if (press.current && press.current.stage !== 'open') callOff('off')
      return
    }
    swallow.current = false
    // On iOS, touching one row while another's swipe actions are open only closes them. SwipeRow closes them,
    // and this row lifts nothing and takes no tap.
    const swipeOpen = document.querySelector('[data-swiped]')
    if (e.pointerType !== 'mouse' && swipeOpen && !root.current!.contains(swipeOpen)) {
      swallow.current = true
      return
    }
    // An open swipe row keeps its touch, and so does anything inside another menu.
    if (disabled || open || e.pointerType === 'mouse' || !root.current!.contains(e.target as Node) || root.current!.querySelector('[data-swiped]')) return
    letGo()
    root.current!.setAttribute('data-pressed', '')
    const p: Press = { id: e.pointerId, x: e.clientX, y: e.clientY, stage: 'wait', armed: false, timers: [] }
    press.current = p
    p.timers = [
      setTimeout(() => setLifted(lift(root.current!, 'press')), LIFTS),
      setTimeout(() => {
        p.stage = 'held'
        swallow.current = true
      }, COMMITS),
      setTimeout(() => openHeld(p), OPENS),
    ]
  }
  const openHeld = (p: Press) => {
    letGo()
    p.stage = 'open'
    show(null, null)
  }
  const move = (e: PointerEvent) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    const distance = Math.hypot(e.clientX - p.x, e.clientY - p.y)
    if (p.stage === 'wait') {
      if (distance > TOLERANCE) callOff(null)
      return
    }
    // The finger belongs to the menu now, so a swipe row underneath mustn't follow it.
    e.stopPropagation()
    if (p.stage === 'held' && distance > LATE_TOLERANCE) callOff('off')
    if (p.stage !== 'open') return
    p.armed ||= distance > TOLERANCE
    if (p.armed) setTracked(actionAt(e))
  }
  const up = (e: PointerEvent) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    if (p.stage === 'wait') return callOff(null)
    if (p.stage === 'held') openHeld(p)
    press.current = null
    if (p.stage === 'open' && p.armed) choose(actionAt(e))
    setTracked(-1)
  }
  const cancel = (e: PointerEvent) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    if (p.stage === 'open') press.current = null
    else callOff(null)
    setTracked(-1)
  }

  // A second touch can also slide between actions before it lets go.
  const slideDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || slide.current || !popup?.contains(e.target as Node)) return
    slide.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    setTracked(actionAt(e))
  }
  const slideMove = (e: PointerEvent) => {
    const s = slide.current
    if (!s || s.id !== e.pointerId) return
    s.moved ||= Math.hypot(e.clientX - s.x, e.clientY - s.y) > TOLERANCE
    setTracked(actionAt(e))
  }
  const slideEnd = (e: PointerEvent) => {
    const s = slide.current
    if (!s || s.id !== e.pointerId) return
    slide.current = null
    // A tap that stays put gets its own click.
    if (s.moved && e.type === 'pointerup') {
      // A synthetic click on the original item would undo a submenu opening.
      if (e.cancelable) e.preventDefault()
      choose(actionAt(e))
    }
    setTracked(-1)
  }

  const onContextMenu = (e: MouseEvent) => {
    const editable = (e.target as Element).closest('input:not([type=checkbox], [type=radio], [type=range]), textarea, [contenteditable]')
    if (disabled || editable) return
    e.preventDefault()
    // Android sends this during a hold, which the timers already cover.
    if (open || press.current) return
    if (e.button === 2 || e.ctrlKey) show({ x: e.clientX, y: e.clientY, width: 0, height: 0 }, null)
    else showFromKeyboard(document.activeElement as HTMLElement | null)
  }

  const { scale, preview, menu, below } = place ?? {}
  const anchor = point ?? menu
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation()

  return (
    <div
      ref={root}
      data-slot="context-menu"
      data-lifted={lifted && lifted.stage !== 'cancel' ? '' : undefined}
      className={cn(
        // The clone stands in for the original, which keeps its place in the layout.
        'relative data-lifted:opacity-0 touch:select-none touch:[-webkit-touch-callout:none] touch:[&_:is(a,img)]:[-webkit-user-drag:none]',
        'has-[>[data-slot=context-menu-button]:focus-visible]:outline-2 has-[>[data-slot=context-menu-button]:focus-visible]:-outline-offset-2 has-[>[data-slot=context-menu-button]:focus-visible]:outline-ring',
        className
      )}
      onPointerDown={down}
      onPointerMoveCapture={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onContextMenu={onContextMenu}
      onKeyDown={(e) => {
        if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return
        e.preventDefault()
        showFromKeyboard(document.activeElement as HTMLElement | null)
      }}
      onClickCapture={(e) => {
        // The release that opens the menu isn't a tap on what's underneath.
        // VoiceOver and the keyboard send clicks with no count.
        if (!swallow.current || !e.detail || !root.current!.contains(e.target as Node)) return
        swallow.current = false
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {children}
      <button
        type="button"
        data-slot="context-menu-button"
        className="sr-only"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation()
          showFromKeyboard(e.currentTarget)
        }}
      >
        {label}
      </button>
      {/* Events in a portal still bubble through React, so keep them from the row around this menu. */}
      <span hidden onClick={stop} onPointerDown={stop} onPointerMove={stop} onPointerUp={stop} onKeyDown={stop} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation() }}>
        {lifted &&
          createPortal(
            <div
              ref={layer}
              aria-hidden
              inert
              data-slot="context-menu-preview"
              data-stage={lifted.stage}
              data-row={lifted.row || undefined}
              className="pointer-events-none fixed inset-0 z-51 pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]"
              style={{
                '--held': 1 + GROWS / Math.max(lifted.source.width, lifted.source.height),
                '--scale': scale ?? 1,
                '--dx': preview ? `${preview.x + preview.width / 2 - lifted.source.x - lifted.source.width / 2}px` : '0px',
                '--dy': preview ? `${preview.y + preview.height / 2 - lifted.source.y - lifted.source.height / 2}px` : '0px',
                '--corner': lifted.radius,
                '--lifted-corner': lifted.liftedRadius,
              } as CSSProperties}
            >
              <div
                ref={(el) => {
                  // A cancelled copy goes at once, like iOS, and leaves its shadow to fade. Safari would also find a
                  // button in the copy instead of the one that was tapped, and drop the tap.
                  if (stage === 'cancel') el?.replaceChildren()
                  else if (el && el.firstChild !== lifted.node) el.replaceChildren(lifted.node)
                }}
                className="absolute overflow-hidden"
                style={{ left: lifted.source.x, top: lifted.source.y, width: lifted.source.width, height: lifted.source.height, ...lifted.inherited }}
              />
            </div>,
            document.body
          )}
        <MenuPrimitive.Root
          open={open}
          onOpenChange={(next, { reason, event }) => {
            // Base UI takes a drag outside for a dismissal. On iOS only a tap is, and the backdrop gets its click.
            if (!next && !(reason === 'outside-press' && 'touches' in event)) hide()
          }}
          onOpenChangeComplete={(now) => {
            if (!now) setLifted((l) => (l?.stage === 'close' ? null : l))
          }}
        >
          <MenuPrimitive.Portal>
            <MenuPrimitive.Backdrop
              ref={backdrop}
              data-slot="context-menu-overlay"
              // Base UI ignores outside presses for half a second after opening. iOS doesn't.
              onClick={hide}
              className={cn(
                'fixed inset-0 z-50 touch-none transition-opacity duration-350 ease-menu data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:duration-450 motion-reduce:ease-menu-fade',
                !point && 'bg-overlay'
              )}
            />
            <MenuPrimitive.Positioner
              className="z-52 outline-none"
              positionMethod="fixed"
              align="start"
              // Base UI nudges context menus away from the pointer by default.
              sideOffset={0}
              alignOffset={0}
              // A lifted menu is already in place. One opened at the pointer moves to fit.
              collisionAvoidance={point ? undefined : { side: 'none', align: 'none', fallbackAxisSide: 'none' }}
              collisionPadding={point ? 8 : 0}
              anchor={{ getBoundingClientRect: () => (anchor ? DOMRect.fromRect({ x: anchor.x, y: anchor.y, width: anchor.width, height: point ? point.height : 0 }) : new DOMRect()) }}
            >
              <MenuPrimitive.Popup
                ref={setPopup}
                data-slot="context-menu-content"
                data-scrolls={(menu && popup && menu.height < popup.scrollHeight) || undefined}
                aria-label={label}
                finalFocus={() => returnTo.current ?? false}
                onPointerDown={slideDown}
                onPointerMove={slideMove}
                onPointerUp={slideEnd}
                onPointerCancel={slideEnd}
                style={
                  point
                    ? undefined
                    : {
                        // It grows out of the preview's edge, 4px inside.
                        transformOrigin: preview && menu ? `${preview.x + preview.width / 2 - menu.x}px ${below ? '-20px' : 'calc(100% + 20px)'}` : undefined,
                        maxHeight: menu?.height,
                        '--slide': below ? '-16px' : '16px',
                      } as CSSProperties
                }
                className={cn(
                  'relative isolate text-popover-foreground outline-none select-none',
                  'touch:w-[250px] touch:max-w-[calc(100vw-32px)] touch:touch-none touch:rounded-[34px] touch:py-[10px] touch:menu-glass touch:data-scrolls:touch-pan-y touch:data-scrolls:overflow-y-auto touch:data-scrolls:overscroll-contain',
                  'transition-[scale,opacity,translate] duration-350 ease-menu data-ending-style:scale-20 data-ending-style:opacity-0 data-starting-style:scale-20 data-starting-style:opacity-0',
                  // iOS slides and fades the menu instead of growing it.
                  'motion-reduce:transition-[opacity,translate] motion-reduce:duration-450 motion-reduce:ease-menu-fade motion-reduce:data-ending-style:translate-y-(--slide) motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:translate-y-(--slide) motion-reduce:data-starting-style:scale-100',
                  'desktop:max-h-(--available-height) desktop:overflow-y-auto desktop:w-max desktop:max-w-[calc(100vw-16px)] desktop:rounded-[10px] desktop:bg-(--mac-panel) desktop:p-[5px] desktop:shadow-md desktop:ring-1 desktop:ring-foreground/10 desktop:transition-opacity desktop:duration-170 desktop:ease-linear desktop:data-starting-style:scale-100 desktop:data-starting-style:opacity-100 desktop:data-ending-style:scale-100 desktop:motion-reduce:data-starting-style:translate-y-0 desktop:motion-reduce:data-ending-style:translate-y-0'
                )}
              >
                <GlassSurface shape="alert" source={glassSource} />
                {actions.map((action, i) =>
                  action === 'separator' ? (
                    <MenuPrimitive.Separator key={i} className="mx-[24px] my-[10px] h-px bg-border desktop:-mx-1 desktop:my-1" />
                  ) : (
                    action.children ? <MenuPrimitive.SubmenuRoot key={i}>
                      <MenuPrimitive.SubmenuTrigger data-index={i} disabled={action.disabled} data-tracked={tracked === i || undefined}
                        className={cn(menuRow, 'mx-2.5 desktop:mx-0')}>
                        {action.icon && <HugeiconsIcon icon={action.icon} aria-hidden className="size-5 desktop:size-3.5" />}
                        {action.label}<span aria-hidden className="ms-auto rtl:rotate-180">›</span>
                      </MenuPrimitive.SubmenuTrigger>
                      <MenuPanel><MenuItems actions={action.children} /></MenuPanel>
                    </MenuPrimitive.SubmenuRoot> :
                    <MenuPrimitive.Item
                      key={i}
                      data-slot="context-menu-item"
                      data-index={i}
                      data-tracked={tracked === i || undefined}
                      disabled={action.disabled}
                      closeOnClick={false}
                      onClick={() => choose(i)}
                      className={cn(
                        'relative mx-[10px] flex min-h-[2.625rem] items-center gap-[0.875rem] rounded-[21px] py-2 pr-[18px] pl-[20px] text-[1.0625rem]/[1.375rem] outline-none',
                        'data-highlighted:bg-menu-highlight data-tracked:bg-menu-highlight data-disabled:bg-transparent data-disabled:text-placeholder',
                        'desktop:mx-0 desktop:min-h-6 desktop:gap-2 desktop:rounded-[7px] desktop:px-[11px] desktop:py-1 desktop:font-[425] desktop:text-[0.8125rem]/[1rem] desktop:data-highlighted:bg-primary desktop:data-highlighted:text-primary-foreground desktop:data-disabled:data-highlighted:bg-transparent desktop:data-disabled:data-highlighted:text-placeholder',
                        action.destructive && !action.disabled && 'text-destructive'
                      )}
                    >
                      {action.icon && <HugeiconsIcon icon={action.icon} aria-hidden strokeWidth={1.75} className="size-[1.25rem] shrink-0 desktop:size-3.5" />}
                      {action.label}
                    </MenuPrimitive.Item>
                  )
                )}
              </MenuPrimitive.Popup>
            </MenuPrimitive.Positioner>
          </MenuPrimitive.Portal>
        </MenuPrimitive.Root>
      </span>
    </div>
  )
}
