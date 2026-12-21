'use client'

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Props = {
  /** Unique on this route. The stack owns one same-document history entry per push. */
  id: string
  children: (push: (key: string) => void) => ReactNode
  detail: (key: string) => ReactNode
  loading?: ReactNode
  backLabel?: string
  className?: string
}

export function NavigationStack({ id, children, detail, loading, backLabel = 'Back', className }: Props) {
  const [key, setKey] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const origin = useRef<HTMLElement | null>(null)
  const popping = useRef(false)
  const showing = useRef(false)
  const drag = useRef<{ x: number; y: number; sign: number; last: number; time: number; velocity: number; width: number; started: boolean } | null>(null)
  const stateKey = 'ios-stack:' + id

  useEffect(() => {
    function sync() {
      popping.current = false
      drag.current = null
      setProgress(null)
      const entry = history.state?.[stateKey]
      if (typeof entry === 'string') setKey(entry)
      setOpen(typeof entry === 'string')
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [stateKey])

  useLayoutEffect(() => {
    if (open) {
      back.current?.focus({ preventScroll: true })
    } else if (showing.current) {
      origin.current?.focus({ preventScroll: true })
    }
    showing.current = open
  }, [open])

  const push = useCallback((next: string) => {
    if (open || popping.current || history.state?.[stateKey] != null) return
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) origin.current = document.activeElement
    history.pushState({ [stateKey]: next }, '', location.href)
    setKey(next)
    setOpen(true)
    panel.current?.scrollTo(0, 0)
  }, [open, stateKey])

  // Pointer updates move the two surfaces without rebuilding their lists.
  const rootContent = useMemo(() => children(push), [children, push])
  const detailContent = useMemo(() => key === null ? null : detail(key), [detail, key])

  function pop() {
    if (popping.current || !open || history.state?.[stateKey] !== key) return cancel()
    popping.current = true
    history.back()
  }

  function cancel() {
    drag.current = null
    setProgress(null)
  }

  const fraction = progress ?? (open ? 0 : 1)
  const transition = progress === null ? 'motion-safe:transition-[translate,opacity,border-radius] motion-safe:duration-300 motion-safe:ease-sheet' : ''
  return (
    <div data-slot="navigation-stack" className={cn('relative isolate h-[70dvh] overflow-hidden', className)}>
      <div inert={open} aria-hidden={open} data-slot="stack-root"
        onClickCapture={event => {
          origin.current = (event.target as Element).closest<HTMLElement>('button,a,[tabindex]')
        }}
        className={cn('absolute inset-0 overflow-y-auto overscroll-contain rtl:[--direction:-1]', transition)}
        style={{ translate: `calc(${(fraction - 1) * 16}% * var(--direction, 1))`, opacity: 0.92 + fraction * 0.08 }}>
        {rootContent}
      </div>
      <div ref={panel} inert={!open} aria-hidden={!open} data-slot="stack-detail"
        className={cn(progress !== null && 'select-none', 'absolute inset-0 touch-pan-y touch-pinch-zoom overflow-y-auto overscroll-contain bg-background rtl:[--direction:-1]', transition)}
        style={{
          translate: `calc(${fraction * 100}% * var(--direction, 1))`,
          borderStartStartRadius: Math.min(60, fraction * 160),
          borderEndStartRadius: Math.min(60, fraction * 160),
        }}
        onPointerDown={event => {
          const target = event.target as Element
          if (event.pointerType !== 'touch' || !event.isPrimary || popping.current) return cancel()
          // Safari sends pointercancel when it takes over a history swipe.
          // SwipeRow reserves its outer 24 points for navigation.
          const edge = event.clientX < 24 || event.clientX > innerWidth - 24
          if (target.closest('button,a,input,select,textarea,[contenteditable=true],[data-no-pop]')) return
          if (!edge && target.closest('[data-slot=swipe-row]')) return
          const sign = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
          drag.current = { x: event.clientX, y: event.clientY, sign, last: 0, time: event.timeStamp, velocity: 0, started: false, width: event.currentTarget.clientWidth }
        }}
        onPointerMove={event => {
          const gesture = drag.current
          if (!gesture || !event.isPrimary) return
          const dx = gesture.sign * (event.clientX - gesture.x)
          if (!gesture.started) {
            if (Math.max(Math.abs(dx), Math.abs(event.clientY - gesture.y)) < 8) return
            if (dx <= Math.abs(event.clientY - gesture.y)) return cancel()
            gesture.started = true
          }
          const elapsed = event.timeStamp - gesture.time
          if (elapsed > 0) gesture.velocity = (dx - gesture.last) / elapsed
          gesture.last = dx
          gesture.time = event.timeStamp
          setProgress(Math.max(0, Math.min(1, (dx - 24) / gesture.width)))
        }}
        onPointerUp={event => {
          const gesture = drag.current
          if (!gesture?.started) return cancel()
          const velocity = event.timeStamp - gesture.time > 100 ? 0 : gesture.velocity
          const complete = gesture.last + velocity * 160 > gesture.width / 2
          drag.current = null
          if (complete) pop()
          else cancel()
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={() => { if (drag.current) cancel() }}>
        <button type="button" ref={back} onClick={pop} aria-label={backLabel}
          className="glass sticky top-1 z-10 ms-4 grid size-11 place-items-center rounded-full">
          <svg aria-hidden="true" className="size-6 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 4-8 8 8 8" />
          </svg>
        </button>
        {key !== null && <Suspense key={key} fallback={loading}>{detailContent}</Suspense>}
      </div>
    </div>
  )
}
