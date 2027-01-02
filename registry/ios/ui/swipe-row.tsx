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

/** The native pill has 10pt clearance at either end. */
const GUTTER = 10
/** A drag this long decides between swiping and scrolling. */
const DECIDES = 10
/** Swipes that start this close to the screen's edge belong to the system's back gesture. */
const EDGE = 24
// Sampled from the iOS 27.2 row's presentation layer at 50ms intervals.
const SLIDE = 700
const samples = [0, .13, .36, .57, .72, .82, .89, .93, .96, .975, .985, .991, .995, .998, 1]
const SETTLE = 'linear(' + samples.join(', ') + ')'

function thenSettle(slope: number) {
  return 'linear(' + samples.map((sample, i) => i === samples.length - 1 ? 1 : sample + slope * i * Math.exp(-0.8 * i)).join(', ') + ')'
}

/**
 * iOS swipe actions: right for `lead`, left for `trail`. A short swipe leaves the round button showing and
 * a long one runs it. Touch only, so each action needs a visible control somewhere else as well.
 */
export function SwipeRow({ lead, trail, children }: { lead?: SwipeAction; trail?: SwipeAction; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; from: number; time: number; lastX: number; velocity: number; swiping: boolean } | null>(null)
  const [easing, setEasing] = useState(SETTLE)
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

  const offset = (d: NonNullable<typeof drag.current>, e: PointerEvent) => {
    const to = d.from + e.clientX - d.x
    return (to > 0 && !lead) || (to < 0 && !trail) ? 0 : to
  }

  const start = (e: PointerEvent) => {
    if (!e.isPrimary || drag.current) return
    swiped.current = false
    const atEdge = e.clientX < EDGE || e.clientX > window.innerWidth - EDGE
    if (e.pointerType === 'mouse' || atEdge) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: 0, time: e.timeStamp, lastX: e.clientX, velocity: 0, swiping: false }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (!d.swiping) {
      const across = Math.abs(e.clientX - d.x)
      const along = Math.abs(e.clientY - d.y)
      if (Math.max(across, along) <= DECIDES) return
      if (along >= across) {
        drag.current = null
        return
      }
      // An interrupted spring can still be far from its target.
      d.from = e.currentTarget.getBoundingClientRect().left - row.current!.getBoundingClientRect().left
      d.swiping = true
      swiped.current = true
      setDragging(true)
      setButtons(true)
    }
    const elapsed = e.timeStamp - d.time
    if (elapsed > 0) {
      d.velocity = (e.clientX - d.lastX) / elapsed
      d.lastX = e.clientX
      d.time = e.timeStamp
    }
    setDx(offset(d, e))
  }
  const end = (e: PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (d.swiping) {
      const bounds = row.current!.getBoundingClientRect()
      const outcome = e.type === 'pointerup'
        ? swipeOutcome(offset(d, e), has, bounds.width, { from: d.from, releaseX: e.clientX - bounds.left })
        : 'closed'
      setDragging(false)
      const side = outcome === 'lead-open' ? 'lead' : outcome === 'trail-open' ? 'trail' : null
      const button = side && row.current?.querySelector<HTMLElement>(`[data-action="${side}"]`)
      const target = button ? (side === 'lead' ? 1 : -1) * (button.offsetWidth + 2 * GUTTER) : 0
      const distance = target - offset(d, e)
      // Add a damped initial velocity to the sampled return. A pause discards stale motion.
      const velocity = e.type === 'pointerup' && e.timeStamp - d.time < 80 ? d.velocity : 0
      const slope = Math.abs(distance) > 1 ? Math.max(-0.5, Math.min(0.5, velocity * 50 / distance)) : 0
      setEasing(slope ? thenSettle(slope) : SETTLE)
      setDx(target)
      if (outcome === 'lead-run') lead!.run()
      if (outcome === 'trail-run') trail!.run()
    }
  }

  return (
    <div ref={row} data-slot="swipe-row" data-swiped={dx !== 0 || undefined} className="relative isolate">
      <div
        className={cn(
          'relative z-1 touch-pan-y',
          dx !== 0 && 'overflow-hidden rounded-[34px] bg-swiped select-none',
          !dragging && 'transition-[transform,border-radius,background-color] motion-reduce:transition-none'
        )}
        style={{
          transform: dx ? `translateX(${dx}px)` : undefined,
          transitionDuration: dragging ? undefined : `${SLIDE}ms, 300ms, 300ms`,
          transitionTimingFunction: easing,
        }}
        onTransitionEnd={event => {
          if (event.target === event.currentTarget && event.propertyName === 'transform') setEasing(SETTLE)
        }}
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
      {buttons && <SwipeButton action={lead} shown={dx > 0} side="lead" onRun={() => setDx(0)} />}
      {buttons && <SwipeButton action={trail} shown={dx < 0} side="trail" onRun={() => setDx(0)} />}
    </div>
  )
}

/** The button behind a row. Fades as the row slides back. */
function SwipeButton({ action, shown, side, onRun }: { action?: SwipeAction; shown: boolean; side: 'lead' | 'trail'; onRun: () => void }) {
  if (!action) return null
  return (
    <button
      type="button"
      data-action={side}
      style={{ [side === 'lead' ? 'left' : 'right']: GUTTER }}
      disabled={!shown}
      onClick={() => {
        onRun()
        action.run()
      }}
      className={cn(
        'absolute top-1/2 flex h-[44px] min-w-[87px] max-w-[70%] -translate-y-1/2 items-center justify-center gap-[4px] rounded-full px-[13px] text-[min(0.8125rem,17px)]/[1.2] font-medium text-white transition-[opacity,visibility] duration-200 active:brightness-90 motion-reduce:transition-none',
        action.tone === 'green' ? 'bg-swipe-green' : 'bg-swipe-red',
        !shown && 'invisible opacity-0'
      )}
    >
      <HugeiconsIcon icon={action.icon} strokeWidth={2.5} className="size-[16px] shrink-0" />
      {action.label}
    </button>
  )
}
