'use client'

import { type ComponentPropsWithoutRef } from 'react'
import { ControlLens, useControlValue, useLensDrag } from '@/components/glass-lens'
import { useFinePointer, useInactiveWindow } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

type SwitchProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'role' | 'onChange'> & {
  onCheckedChange?: (checked: boolean) => void
}

export function Switch({ checked, defaultChecked = false, disabled = false, className, dir, onCheckedChange, ...props }: SwitchProps) {
  const inactive = useInactiveWindow()
  const desktop = useFinePointer()
  const { root, current, update } = useControlValue(checked, defaultChecked, onCheckedChange)
  const { position, dragging, handlers } = useLensDrag(disabled, fraction => {
    if ((fraction >= 0.5) !== current) root.current?.querySelector('input')?.click()
  })
  const travel = desktop ? 18 : 24
  const width = desktop ? 54 : 62
  const progress = dragging && position !== null ? Math.min(1, Math.max(0, 0.5 + (position - 0.5) * width / travel)) : Number(current)
  return (
    <span ref={root} dir={dir} data-slot="switch" {...handlers}
      className={cn('relative inline-flex h-11 w-[62px] desktop:w-[54px] desktop:h-6 shrink-0 touch-pan-y select-none [-webkit-touch-callout:none] items-center align-middle', disabled && 'touch:opacity-50', className)}>
      <input {...props} type="checkbox" role="switch" disabled={disabled} checked={current}
        onChange={event => update(event.target.checked)}
        className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
      <span aria-hidden className={cn('pointer-events-none relative h-7 desktop:h-6 desktop:peer-disabled:bg-(--mac-disabled) desktop:[&>[data-slot=glass-lens]]:w-8 desktop:[&>[data-slot=glass-lens]]:h-5 w-full rounded-full transition-colors duration-150 desktop:duration-300 motion-reduce:transition-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 contrast-more:outline',
        desktop && (position !== null
          ? 'motion-safe:[&>[data-slot=glass-lens]]:scale-[1.3] motion-safe:[&>[data-slot=glass-lens]]:transition-[scale] motion-safe:[&>[data-slot=glass-lens]]:duration-200'
          : 'motion-safe:[&>[data-slot=glass-lens]]:transition-[scale,inset-inline-start] motion-safe:[&>[data-slot=glass-lens]]:duration-300'),
        progress >= 0.5 ? 'bg-[var(--swipe-green)] desktop:bg-primary' : 'bg-[#c5c5c7] dark:bg-[#454548] desktop:bg-black/10 desktop:dark:bg-white/10',
        progress >= 0.5 && inactive && 'desktop:bg-[#cecece] desktop:dark:bg-[#474747]')}>
        <ControlLens raised={position !== null && !desktop} tracking={desktop || position !== null} offset={`${2 + progress * travel}px`} />
      </span>
    </span>
  )
}
