'use client'

import { useState, type ComponentPropsWithoutRef } from 'react'
import { ControlLens, useControlValue } from '@/components/glass-lens'
import { cn } from '@/lib/utils'

type SliderProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'onChange'> & {
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number | 'any'
  onValueChange?: (value: number) => void
}

export function Slider({ min = 0, max = 100, step = 1, value, defaultValue = (min + max) / 2,
  onValueChange, className, disabled, dir, ...props }: SliderProps) {
  const { root, current, update } = useControlValue(value, defaultValue, onValueChange)
  const [pressed, setPressed] = useState(false)
  const bounded = Math.min(max, Math.max(min, current))
  const snapped = step === 'any' || step <= 0 ? bounded :
    min + Math.min(Math.round((bounded - min) / step), Math.floor((max - min) / step + 1e-9)) * step
  const fraction = max > min ? (snapped - min) / (max - min) : 0
  const offset = `calc(${100 * fraction}% - ${36 * fraction}px)`
  return (
    <span ref={root} dir={dir} data-slot="slider" className={cn('relative inline-flex h-11 w-full items-center align-middle select-none [-webkit-touch-callout:none]', disabled && 'opacity-50', className)}>
      <input {...props} type="range" min={min} max={max} step={step} value={snapped} disabled={disabled}
        onChange={event => update(event.target.valueAsNumber)}
        onPointerDown={event => { if (event.isPrimary && !event.button) setPressed(true) }}
        onPointerUp={() => setPressed(false)} onLostPointerCapture={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)} onBlur={() => setPressed(false)}
        className="peer absolute inset-0 z-10 m-0 select-none size-full cursor-pointer touch-pan-y appearance-none opacity-0 disabled:cursor-not-allowed [&::-webkit-slider-thumb]:h-11 [&::-webkit-slider-thumb]:w-9 [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:w-9" />
      <span aria-hidden className="pointer-events-none h-1.5 w-full rounded-full bg-black/10 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-4 dark:bg-white/10 contrast-more:outline">
        <span className="block h-full rounded-full bg-primary" style={{ width: `calc(${offset} + 18px)` }} />
      </span>
      <ControlLens raised={pressed && !disabled} offset={offset} />
    </span>
  )
}
