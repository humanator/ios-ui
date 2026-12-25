'use client'

import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type PointerEvent, type RefObject } from 'react'
import { ControlLens, editInput, useControlValue, useHeldTouch } from '@/components/glass-lens'
import { useFinePointer } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

type SliderProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'onChange'> & {
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number | 'any'
  onValueChange?: (value: number) => void
  /** Mark each step with a dot. Needs a numeric step. */
  ticks?: boolean
}

const THUMB = 36
// The thumb takes touches up to 10px outside its edge and moves after 10px.
const REACH = THUMB / 2 + 10
const SLOP = 10

// Touches move the thumb relative to where they started, as UISlider does. A
// browser's own range centres the thumb on the finger and stops on release.
function useThumbDrag(root: RefObject<HTMLElement | null>, min: number, max: number, disabled: boolean) {
  const [pressed, setPressed] = useState(false)
  const [gliding, setGliding] = useState(false)
  const [pull, setPull] = useState(0)
  const frame = useRef(0)
  const drag = useRef<{
    id: number; x: number; y: number; rtl: boolean; width: number
    origin?: number; from: number; samples: { x: number; t: number }[]
  } | null>(null)
  const input = () => root.current!.querySelector('input')!
  const scale = (width: number) => (max - min) / width
  const clamp = (value: number) => Math.min(max, Math.max(min, value))

  function stop() {
    cancelAnimationFrame(frame.current)
    drag.current = null
    setPressed(false)
    setGliding(false)
    setPull(0)
  }
  useEffect(() => { if (disabled) stop() }, [disabled])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  // Safari blurs a focused range as a mouse presses it, so watch the window.
  useEffect(() => {
    const release = () => setPressed(false)
    window.addEventListener('blur', release)
    return () => window.removeEventListener('blur', release)
  }, [])

  function finish() {
    stop()
    input().dispatchEvent(new Event('change', { bubbles: true }))
  }
  // A release carries on at the finger's speed, slowing by 1% each millisecond.
  // Reduce Motion shortens the glide but keeps it.
  function glide(from: number, speed: number, width: number) {
    const tau = matchMedia('(prefers-reduced-motion: reduce)').matches ? 60 : 100
    const started = performance.now()
    setGliding(true)
    function tick(now: number) {
      const left = speed * tau * Math.exp(-Math.max(0, now - started) / tau)
      const value = from + speed * tau - left
      const done = Math.abs(left) < scale(width) / 2 || value <= min || value >= max
      editInput(input(), clamp(done ? from + speed * tau : value))
      if (done) finish()
      else frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const position = (event: PointerEvent, at: NonNullable<typeof drag.current>) =>
    at.from + (event.clientX - at.origin!) * (at.rtl ? -1 : 1) * scale(at.width)

  return { pressed, setPressed, gliding, pull, stop, handlers: {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // With a mouse the input lies on top and keeps the browser's behaviour.
      if (event.target !== event.currentTarget || !event.isPrimary || event.button || disabled || max <= min) return
      const box = event.currentTarget.getBoundingClientRect()
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
      const from = input().valueAsNumber
      const inset = THUMB / 2 + (from - min) / (max - min) * (box.width - THUMB)
      if (Math.abs(event.clientX - (rtl ? box.right - inset : box.left + inset)) > REACH) return
      stop()
      setPressed(true)
      if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, rtl, width: box.width, from, samples: [] }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const at = drag.current
      if (!at || at.id !== event.pointerId) return
      if (at.origin === undefined) {
        if (Math.hypot(event.clientX - at.x, event.clientY - at.y) < SLOP) return
        at.origin = event.clientX
      }
      at.samples = [...at.samples.filter(sample => event.timeStamp - sample.t <= 100), { x: event.clientX, t: event.timeStamp }]
      const value = position(event, at)
      const past = (value - clamp(value)) / scale(at.width)
      // UIKit's rubber band. It approaches 16px however far the finger goes.
      setPull(Math.sign(past) * 16 * (1 - 1 / (Math.abs(past) * 0.55 / 16 + 1)))
      editInput(input(), clamp(value))
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const at = drag.current
      if (!at || at.id !== event.pointerId) return
      if (at.origin === undefined) return stop()
      const value = clamp(position(event, at))
      const recent = at.samples.filter(sample => event.timeStamp - sample.t <= 100)
      const [first, last] = [recent[0], recent[recent.length - 1]]
      const speed = last && last.t > first.t
        ? (last.x - first.x) / (last.t - first.t) * (at.rtl ? -1 : 1) * scale(at.width) : 0
      stop()
      if (speed) glide(value, speed, at.width)
      else {
        editInput(input(), value)
        finish()
      }
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (drag.current?.id === event.pointerId) stop()
    },
    onLostPointerCapture(event: PointerEvent<HTMLElement>) {
      if (drag.current?.id === event.pointerId) stop()
    },
  } }
}

// NSSlider moves the value to a click at once, and its thumb follows with a
// 72ms time constant. Later moves stay under the pointer as the gap closes.
function useApproach(fraction: number) {
  const [gap, setGap] = useState(0)
  const from = useRef<number | null>(null)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return {
    gap,
    press() { from.current = fraction + gap },
    settle() { from.current = null },
    jump(target: number) {
      if (from.current === null) return
      const start = from.current - target
      from.current = null
      if (!start || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      cancelAnimationFrame(frame.current)
      const began = performance.now()
      setGap(start)
      function tick(now: number) {
        const left = start * Math.exp(-Math.max(0, now - began) / 72)
        const done = Math.abs(left) < 0.001
        setGap(done ? 0 : left)
        if (!done) frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
  }
}

export function Slider({ min = 0, max = 100, step = 1, value, defaultValue = (min + max) / 2,
  onValueChange, className, disabled = false, ticks = false, dir, ...props }: SliderProps) {
  const desktop = useFinePointer()
  const { root, current, update } = useControlValue(value, defaultValue, onValueChange)
  const { pressed, setPressed, gliding, pull, stop, handlers } = useThumbDrag(root, min, max, disabled)
  useHeldTouch(root, disabled)
  const bounded = Math.min(max, Math.max(min, current))
  const steps = step === 'any' || step <= 0 || max <= min ? 0 : Math.floor((max - min) / step + 1e-9)
  const snapped = step === 'any' || step <= 0 ? bounded :
    min + Math.min(Math.round((bounded - min) / step), steps) * step
  const at = (value: number) => max > min ? (value - min) / (max - min) : 0
  const approach = useApproach(at(snapped))
  const fraction = at(snapped) + approach.gap
  const offset = `calc(${100 * fraction}% - ${fraction} * var(--thumb) + ${pull}px)`
  return (
    <span ref={root} dir={dir} data-slot="slider" {...handlers}
      className={cn('relative inline-flex h-11 desktop:h-6 desktop:[&>[data-slot=glass-lens]]:w-(--thumb) desktop:[&>[data-slot=glass-lens]]:h-4 [--thumb:36px] desktop:[--thumb:20px] w-full touch-pan-y items-center align-middle select-none [-webkit-touch-callout:none]', 'desktop:[--lift-x:.28] desktop:[--lift-y:.42]',
        disabled && 'touch:opacity-50', className)}>
      <input {...props} type="range" min={min} max={max} step={step} value={snapped} disabled={disabled}
        onChange={event => {
          approach.jump(at(event.target.valueAsNumber))
          update(event.target.valueAsNumber)
        }}
        onKeyDown={event => { stop(); props.onKeyDown?.(event) }}
        onPointerDown={event => {
          if (!event.isPrimary || event.button) return
          setPressed(true)
          if (event.pointerType === 'mouse') approach.press()
        }}
        onPointerMove={approach.settle}
        onPointerUp={() => { setPressed(false); approach.settle() }} onLostPointerCapture={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        className="peer absolute inset-0 z-10 m-0 select-none size-full cursor-pointer touch-pan-y appearance-none opacity-0 touch:pointer-events-none disabled:cursor-not-allowed [&::-webkit-slider-thumb]:h-11 [&::-webkit-slider-thumb]:w-(--thumb) desktop:[&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:w-(--thumb)" />
      <span aria-hidden className="pointer-events-none h-1.5 w-full rounded-full bg-black/10 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-4 dark:bg-white/10 contrast-more:outline">
        <span className={cn("block h-full rounded-full bg-primary", pressed && !disabled && "desktop:shadow-[inset_0_0_0_100px_light-dark(#0000001a,#ffffff1f)]", disabled && "desktop:bg-[#ddd] desktop:dark:bg-[#484848]")} style={{ width: `calc(${100 * fraction}% - ${fraction} * var(--thumb) + var(--thumb) / 2)` }} />
      </span>
      {ticks && steps > 0 && (
        <span aria-hidden data-slot="slider-ticks" className="pointer-events-none absolute inset-x-[calc(var(--thumb)/2)] top-[calc(50%+6px)] h-[3px]">
          {Array.from({ length: steps + 1 }, (_, i) => (
            <span key={i} className="absolute -ms-[1.5px] size-[3px] desktop:-ms-px desktop:size-0.5 rounded-full bg-[rgb(60_60_67/30%)] dark:bg-[rgb(235_235_245/30%)]"
              style={{ insetInlineStart: `${100 * i * Number(step) / (max - min)}%` }} />
          ))}
        </span>
      )}
      <ControlLens track={desktop ? 'slider' : undefined} raised={pressed && !disabled} tracking={pressed || gliding || approach.gap !== 0} offset={offset}
        response={pressed ? [18.5, 27] : desktop ? undefined : [9.5, 10]} />
    </span>
  )
}
