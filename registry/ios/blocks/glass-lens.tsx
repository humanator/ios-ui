'use client'

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { cn } from '@/lib/utils'

// Closed-form damped spring. Position and velocity survive interruption and
// use elapsed seconds, independent of the display's callback frequency.
export function spring(x: number, v: number, target: number, dt: number, damping = 22, frequency = 14) {
  const delta = x - target
  const decay = Math.exp(-damping * dt)
  const c = Math.cos(frequency * dt), s = Math.sin(frequency * dt)
  const b = (v + damping * delta) / frequency
  return {
    x: target + decay * (delta * c + b * s),
    v: decay * (v * c - (frequency * delta + damping * b) * s),
  }
}

export function LensSurface() {
  return <span className="absolute inset-0 rounded-full opacity-[var(--lift,1)] shadow-[0_5px_9px_-2px_#0003,inset_0_1px_0_#fffe,inset_0_-1px_0_#fff9,inset_0_3px_7px_#0002] desktop:dark:shadow-[0_5px_9px_-2px_#0006,inset_0_1px_1px_#fff2,inset_0_-1px_1px_#fff2] ring-[0.5px] ring-black/15 dark:ring-white/30 desktop:ring-black/40 desktop:dark:ring-black/70 contrast-more:ring-0 contrast-more:shadow-none" />
}

// A lens over a known track only needs the edge, shadow and transmitted
// track colour. No extra WebGL contexts or background sampling per control.
export function ControlLens({ offset, raised, segmented = false, tracking = raised, response, track }: {
  offset: string; raised: boolean; segmented?: boolean
  /** Reconstruct the known track inside the raised desktop lens. */
  track?: 'switch' | 'slider'
  /** The offset already moves every frame, so don't ease it. */
  tracking?: boolean
  /** Damping and frequency of the lift spring, per second. */
  response?: readonly [damping: number, frequency: number]
}) {
  const [damping, frequency] = response ?? []
  const ref = useRef<HTMLSpanElement>(null)
  const motion = useRef({ x: 0, v: 0 })
  useLayoutEffect(() => {
    const node = ref.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, last = performance.now()
    function tick(now: number) {
      const target = Number(raised && !reduced.matches)
      const { x, v } = reduced.matches ? { x: 0, v: 0 } :
        spring(motion.current.x, motion.current.v, target, Math.max(0, now - last) / 1000, damping, frequency)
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
  }, [raised, damping, frequency])
  return (
    <span ref={ref} aria-hidden data-slot="glass-lens" data-pressed={raised || undefined}
      className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full [--lift:0]',
        !tracking && 'transition-[inset-inline-start] duration-200 ease-sheet motion-reduce:transition-none',
        segmented ? 'h-[calc(100%-4px)] w-[calc(100%/var(--count)-4px)] desktop:transform-none! desktop:[&>:not(:first-child)]:hidden' : 'h-6 w-9')}
      style={{ insetInlineStart: offset, transform: segmented
        ? 'scale(calc(1 + var(--lift) * .17),calc(1 + var(--lift) * .55))'
        : 'scale(calc(1 + var(--lift) * var(--lift-x,.6)),calc(1 + var(--lift) * var(--lift-y,.58)))' }}>
      <span className={cn('absolute inset-0 rounded-full bg-white shadow-[0_1px_6px_#0002] opacity-[calc(1-var(--lift)*.94)] contrast-more:opacity-100 [@media(prefers-reduced-transparency:reduce)]:opacity-100',
        segmented ? 'desktop:opacity-100 desktop:shadow-none desktop:rounded-[6px] desktop:bg-(--segment-fill) desktop:dark:bg-(--segment-fill) desktop:-inset-0.5 shadow-sm dark:bg-[rgb(234_234_244/30%)]'
          : 'desktop:shadow-[0_1px_5px_#0001]')} />
      {track && (
        <span data-slot="lens-track" className="absolute inset-0 overflow-hidden rounded-full opacity-(--lift) contrast-more:hidden [@media(prefers-reduced-transparency:reduce)]:hidden">
          {/* The parent scale magnifies this slice. Curve the track edges at the rim. */}
          {track === 'switch' ? (
            <span className="absolute top-1/2 h-6 w-[54px] -translate-y-1/2 rounded-full bg-(--track-color) blur-[1px]"
              style={{ insetInlineStart: `calc(0px - ${offset})` }} />
          ) : (
            <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-[50%] bg-black/10 blur-[0.5px] dark:bg-white/10">
              <span className="absolute inset-y-0 start-0 w-1/2 rounded-s-full bg-primary" />
            </span>
          )}
        </span>
      )}
      <LensSurface />
    </span>
  )
}

// Prevent a synthetic click after a drag, leaving ordinary label, keyboard
// and assistive technology activation to the native input.
export function useLensDrag(disabled: boolean, commit: (fraction: number) => void, segmented = false) {
  const active = useRef<{ id: number; x: number; rtl: boolean; moved: boolean; mouse: boolean } | null>(null)
  const suppress = useRef(false)
  const [position, setPosition] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  function cancel() {
    active.current = null
    setPosition(null)
    setDragging(false)
  }
  // Reset the preview before a disabled render can commit.
  if (disabled && (position !== null || dragging)) {
    setPosition(null)
    setDragging(false)
  }
  useLayoutEffect(() => {
    if (disabled && active.current) {
      suppress.current = true
      active.current = null
    }
  }, [disabled])
  useEffect(() => {
    function blur() {
      if (active.current) suppress.current = true
      cancel()
    }
    window.addEventListener('blur', blur)
    return () => window.removeEventListener('blur', blur)
  }, [])
  function outside(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return event.clientX < box.left || event.clientX >= box.right || event.clientY < box.top || event.clientY >= box.bottom
  }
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
      const mouse = event.pointerType === 'mouse'
      active.current = { id: event.pointerId, x: event.clientX, rtl, moved: false, mouse }
      // Capture on the input so a stationary click still gets native activation.
      if (mouse && event.isTrusted) (event.target as Element).setPointerCapture(event.pointerId)
      setPosition(fraction(event, rtl))
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const drag = active.current
      if (!drag || event.pointerId !== drag.id || disabled) return
      if (segmented && drag.mouse) {
        setPosition(outside(event) ? null : fraction(event, drag.rtl))
        drag.moved = true
        return
      }
      if (!drag.moved && Math.abs(event.clientX - drag.x) < 3) return
      // NSSwitch still treats motion within the starting state as a click.
      // After crossing, a reversal can return the thumb to its original side.
      if (drag.mouse && !drag.moved && (fraction(event, drag.rtl) >= 0.5) === event.currentTarget.querySelector('input')?.checked) return
      if (!drag.moved) setDragging(true)
      drag.moved = true
      if (!drag.mouse && event.isTrusted && !event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      setPosition(fraction(event, drag.rtl))
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const drag = active.current
      if (!drag || drag.id !== event.pointerId) return
      cancel()
      if (drag.mouse && !drag.moved && outside(event)) {
        suppress.current = true
        return
      }
      if (drag.moved && !disabled) {
        suppress.current = true
        if (!segmented || !drag.mouse || !outside(event)) commit(fraction(event, drag.rtl))
      }
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (active.current?.id === event.pointerId) cancel()
    },
    onLostPointerCapture(event: PointerEvent<HTMLElement>) {
      if (active.current?.id === event.pointerId && !event.currentTarget.hasPointerCapture?.(event.pointerId)) cancel()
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

const nativeValue = typeof HTMLInputElement === 'undefined' ? undefined :
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

// Change an input as the browser would, so its own rounding, React and form
// listeners all see the edit.
export function editInput(input: HTMLInputElement, value: number) {
  const before = input.value
  nativeValue?.set?.call(input, String(value))
  if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }))
}

// A quick vertical flick scrolls the page. Any other touch belongs to the
// control until it lifts, as it does inside UIScrollView. Safari lets a page
// refuse scrolling only from the first touchmove, so claim small ones too.
export function useHeldTouch(root: RefObject<HTMLElement | null>, disabled = false) {
  useEffect(() => {
    if (disabled) return
    const node = root.current
    let start = { x: 0, y: 0, t: 0 }, scrolls: boolean | undefined
    function down(event: TouchEvent) {
      const { clientX: x, clientY: y } = event.touches[0]
      start = { x, y, t: event.timeStamp }
      scrolls = undefined
    }
    function move(event: TouchEvent) {
      const { clientX, clientY } = event.touches[0]
      const x = Math.abs(clientX - start.x), y = Math.abs(clientY - start.y)
      if (event.timeStamp - start.t > 150 || Math.max(x, y) >= 3) scrolls ??= event.timeStamp - start.t <= 150 && y > x
      if (!scrolls && event.cancelable) event.preventDefault()
    }
    node?.addEventListener('touchstart', down, { passive: true })
    node?.addEventListener('touchmove', move, { passive: false })
    return () => {
      node?.removeEventListener('touchstart', down)
      node?.removeEventListener('touchmove', move)
    }
  }, [root, disabled])
}
