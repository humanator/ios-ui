'use client'

import { type ComponentPropsWithoutRef } from 'react'
import { ControlLens, useControlValue, useLensDrag } from '@/components/glass-lens'
import { cn } from '@/lib/utils'

type SwitchProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'role' | 'onChange'> & {
  onCheckedChange?: (checked: boolean) => void
}

export function Switch({ checked, defaultChecked = false, disabled = false, className, dir, onCheckedChange, ...props }: SwitchProps) {
  const { root, current, update } = useControlValue(checked, defaultChecked, onCheckedChange)
  const { position, dragging, handlers } = useLensDrag(disabled, fraction => {
    if ((fraction >= 0.5) !== current) root.current?.querySelector('input')?.click()
  })
  const progress = dragging && position !== null ? Math.min(1, Math.max(0, (position * 62 - 19) / 24)) : Number(current)
  return (
    <span ref={root} dir={dir} data-slot="switch" {...handlers}
      className={cn('relative inline-flex h-11 w-[62px] shrink-0 touch-pan-y select-none [-webkit-touch-callout:none] items-center align-middle', disabled && 'opacity-50', className)}>
      <input {...props} type="checkbox" role="switch" disabled={disabled} checked={current}
        onChange={event => update(event.target.checked)}
        className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
      <span aria-hidden className={cn('pointer-events-none relative h-7 w-full rounded-full transition-colors duration-150 motion-reduce:transition-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 contrast-more:outline',
        progress >= 0.5 ? 'bg-[var(--swipe-green)]' : 'bg-[#c5c5c7] dark:bg-[#454548]')}>
        <ControlLens raised={position !== null} offset={`${2 + progress * 24}px`} />
      </span>
    </span>
  )
}
