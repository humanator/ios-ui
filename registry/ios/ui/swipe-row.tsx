'use client'

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { swipeOutcome } from '@/lib/swipe'
import { cn } from '@/lib/utils'

export interface SwipeAction {
  label: string
  icon: IconSvgElement
  tone: 'green' | 'red'
  run: () => void
}

/** How far an open row sits from its place: the width of its button. */
const OPEN = 82
/** A drag this long decides between swiping and scrolling. */
const DECIDES = 10
/** Swipes that start this close to the screen's edge belong to the system's back gesture. */
const EDGE = 24
/** How long a row takes to slide back, in ms: its duration-300. */
const SLIDE = 300

/**
 * iOS swipe actions: right for `lead`, left for `trail`. A short swipe leaves the round button showing and
 * a long one runs it. Touch only, so each action needs a visible control somewhere else as well.
 */
export function SwipeRow({ lead, trail, children }: { lead?: SwipeAction; trail?: SwipeAction; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; from: number; swiping: boolean } | null>(null)
  const swiped = useRef(false)
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  // The buttons exist only from the start of a swipe until the row has slid back.
  const [buttons, setButtons] = useState(false)
  const has = { lead: !!lead, trail: !!trail }
  const open = dx !== 0 && !dragging

  // Touching anywhere else closes an open row.
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => !row.current?.contains(e.target as Node) && setDx(0)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  useEffect(() => {
    if (!buttons || dragging || dx !== 0) return
    const timer = setTimeout(() => setButtons(false), SLIDE)
    return () => clearTimeout(timer)
  }, [buttons, dragging, dx])

  const offset = (e: PointerEvent) => {
    const to = drag.current!.from + e.clientX - drag.current!.x
    return (to > 0 && !lead) || (to < 0 && !trail) ? 0 : to
  }

  const start = (e: PointerEvent) => {
    swiped.current = false
    const atEdge = e.clientX < EDGE || e.clientX > window.innerWidth - EDGE
    drag.current = e.pointerType === 'mouse' || !e.isPrimary || atEdge ? null : { x: e.clientX, y: e.clientY, from: dx, swiping: false }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d || !e.isPrimary) return
    if (!d.swiping) {
      const across = Math.abs(e.clientX - d.x)
      const along = Math.abs(e.clientY - d.y)
      if (Math.max(across, along) < DECIDES) return
      if (along >= across) {
        drag.current = null
        return
      }
      d.swiping = true
      swiped.current = true
      setDragging(true)
      setButtons(true)
    }
    setDx(offset(e))
  }
  const end = (e: PointerEvent) => {
    const d = drag.current
    if (!d || !e.isPrimary) return
    if (d.swiping) {
      const outcome = e.type === 'pointerup' ? swipeOutcome(offset(e), has) : 'closed'
      setDragging(false)
      setDx(outcome === 'lead-open' ? OPEN : outcome === 'trail-open' ? -OPEN : 0)
      if (outcome === 'lead-run') lead!.run()
      if (outcome === 'trail-run') trail!.run()
    }
    drag.current = null
  }

  return (
    <div ref={row} data-swiped={dx !== 0 || undefined} className="relative isolate">
      <div
        className={cn(
          'relative z-1 touch-pan-y',
          dx !== 0 && 'overflow-hidden rounded-[34px] bg-swiped select-none',
          !dragging && 'transition-[transform,border-radius,background-color] duration-300 ease-sheet motion-reduce:transition-none'
        )}
        style={dx ? { transform: `translateX(${dx}px)` } : undefined}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onClickCapture={(e) => {
          // The tap that ends a swipe, or closes an open row, isn't a tap on what's inside.
          if (!swiped.current && !open) return
          e.preventDefault()
          e.stopPropagation()
          if (!swiped.current) setDx(0)
          swiped.current = false
        }}
      >
        {children}
      </div>
      {buttons && <SwipeButton action={lead} shown={dx > 0} className="left-0" onRun={() => setDx(0)} />}
      {buttons && <SwipeButton action={trail} shown={dx < 0} className="right-0" onRun={() => setDx(0)} />}
    </div>
  )
}

/** The button behind a row. Fades as the row slides back. */
function SwipeButton({ action, shown, className, onRun }: { action?: SwipeAction; shown: boolean; className: string; onRun: () => void }) {
  if (!action) return null
  return (
    <button
      type="button"
      onClick={() => {
        onRun()
        action.run()
      }}
      className={cn(
        'absolute inset-y-0 flex w-[82px] flex-col items-center justify-center gap-0.5 text-[min(0.8125rem,16px)]/[1.2] font-medium text-muted-foreground transition-[opacity,visibility] duration-200 motion-reduce:transition-none',
        !shown && 'invisible opacity-0',
        className
      )}
    >
      <span className={cn('grid size-[44px] place-items-center rounded-full text-white', action.tone === 'green' ? 'bg-swipe-green' : 'bg-swipe-red')}>
        <HugeiconsIcon icon={action.icon} strokeWidth={2.5} className="size-[22px]" />
      </span>
      {action.label}
    </button>
  )
}
