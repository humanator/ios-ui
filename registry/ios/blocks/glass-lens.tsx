'use client'

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type MouseEvent } from 'react'
import { cn } from '@/lib/utils'

// Closed-form damped spring. Position and velocity survive interruption and
// use elapsed seconds, independent of the display's callback frequency.
export function spring(x: number, v: number, target: number, dt: number) {
  const delta = x - target
  const decay = Math.exp(-22 * dt)
  const c = Math.cos(14 * dt), s = Math.sin(14 * dt)
  const b = (v + 22 * delta) / 14
  return {
    x: target + decay * (delta * c + b * s),
    v: decay * (v * c - (14 * delta + 22 * b) * s),
  }
}

export function LensSurface() {
  return <span className="absolute inset-0 rounded-full opacity-[var(--lift,1)] shadow-[0_5px_9px_-2px_#0003,inset_0_1px_0_#fffe,inset_0_-1px_0_#fff9,inset_0_3px_7px_#0002] ring-[0.5px] ring-black/15 dark:ring-white/30 contrast-more:ring-0 contrast-more:shadow-none" />
}

// A lens over a known track only needs the edge, shadow and transmitted
// track colour. No extra WebGL contexts or background sampling per control.
export function ControlLens({ offset, raised, segmented = false }: {
  offset: string; raised: boolean; segmented?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const motion = useRef({ x: 0, v: 0 })
  useLayoutEffect(() => {
    const node = ref.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, last = performance.now()
    function tick(now: number) {
      const target = Number(raised && !reduced.matches)
      const { x, v } = reduced.matches ? { x: 0, v: 0 } :
        spring(motion.current.x, motion.current.v, target, Math.max(0, now - last) / 1000)
      last = now
      const done = Math.abs(target - x) < 0.002 && Math.abs(v) < 0.05
      motion.current = done ? { x: target, v: 0 } : { x, v }
      node.style.setProperty('--lift', String(motion.current.x))
      if (!done) frame = requestAnimationFrame(tick)
    }
    function restart() {
      cancelAnimationFrame(frame)
      tick(performance.now())
    }
    restart()
    reduced.addEventListener('change', restart)
    return () => {
      cancelAnimationFrame(frame)
      reduced.removeEventListener('change', restart)
    }
  }, [raised])
  return (
    <span ref={ref} aria-hidden data-slot="glass-lens" data-pressed={raised || undefined}
      className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full [--lift:0]',
        !raised && 'transition-[inset-inline-start] duration-200 ease-sheet motion-reduce:transition-none',
        segmented ? 'h-[calc(100%-4px)] w-[calc(100%/var(--count)-4px)]' : 'h-6 w-9')}
      style={{ insetInlineStart: offset, transform: segmented
        ? 'scale(calc(1 + var(--lift) * .17),calc(1 + var(--lift) * .55))'
        : 'scale(calc(1 + var(--lift) * .6),calc(1 + var(--lift) * .58))' }}>
      <span className={cn('absolute inset-0 rounded-full bg-white shadow-[0_1px_6px_#0002] opacity-[calc(1-var(--lift)*.94)] contrast-more:opacity-100 [@media(prefers-reduced-transparency:reduce)]:opacity-100',
        segmented && 'shadow-sm dark:bg-[#5b5b60]')} />
      <LensSurface />
    </span>
  )
}

// Prevent a synthetic click after a drag, leaving ordinary label, keyboard
// and assistive technology activation to the native input.
export function useLensDrag(disabled: boolean, commit: (fraction: number) => void) {
  const active = useRef<{ id: number; x: number; rtl: boolean; moved: boolean } | null>(null)
  const suppress = useRef(false)
  const [position, setPosition] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  function cancel() {
    active.current = null
    setPosition(null)
    setDragging(false)
  }
  useEffect(() => { if (disabled) cancel() }, [disabled])
  function fraction(event: PointerEvent<HTMLElement>, rtl: boolean) {
    const box = event.currentTarget.getBoundingClientRect()
    const t = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    return rtl ? 1 - t : t
  }
  return { position, dragging, handlers: {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!event.isPrimary || event.button !== 0 || disabled) return
      suppress.current = false
      if ((event.target as Element).closest(':disabled,[data-disabled=true]')) return
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
      active.current = { id: event.pointerId, x: event.clientX, rtl, moved: false }
      setPosition(fraction(event, rtl))
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const drag = active.current
      if (!drag || event.pointerId !== drag.id || disabled) return
      if (!drag.moved && Math.abs(event.clientX - drag.x) < 3) return
      if (!drag.moved) setDragging(true)
      drag.moved = true
      if (event.isTrusted && !event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      setPosition(fraction(event, drag.rtl))
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const drag = active.current
      if (!drag || drag.id !== event.pointerId) return
      cancel()
      if (drag.moved && !disabled) {
        suppress.current = true
        commit(fraction(event, drag.rtl))
      }
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (active.current?.id === event.pointerId) cancel()
    },
    onLostPointerCapture(event: PointerEvent<HTMLElement>) {
      if (event.target === event.currentTarget && active.current?.id === event.pointerId) cancel()
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (suppress.current && event.detail) {
        event.preventDefault()
        event.stopPropagation()
      }
    },
  } }
}

export function useControlValue<T>(value: T | undefined, initial: T, change?: (value: T) => void) {
  const [local, setLocal] = useState(initial)
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const form = root.current?.querySelector('input')?.form
    const reset = () => setLocal(initial)
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [initial])
  function update(next: T) {
    if (value === undefined) setLocal(next)
    change?.(next)
  }
  return { root, current: value ?? local, update }
}
