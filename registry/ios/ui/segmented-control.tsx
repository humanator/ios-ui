'use client'

import { useId, type CSSProperties } from 'react'
import { ControlLens, useControlValue, useLensDrag } from '@/components/glass-lens'
import { useFinePointer, useInactiveWindow } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

type SegmentedControlProps = {
  'aria-label': string
  options: readonly { value: string; label: string; disabled?: boolean }[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  name?: string
  className?: string
}

export function SegmentedControl({ options, value, defaultValue, onValueChange, disabled = false,
  name, className, 'aria-label': label }: SegmentedControlProps) {
  const desktop = useFinePointer()
  const inactive = useInactiveWindow()
  const id = useId()
  const { root, current, update } = useControlValue(value, defaultValue ?? options.find(o => !o.disabled)?.value ?? '', onValueChange)
  const count = options.length
  const index = options.findIndex(option => option.value === current)
  const { position, handlers } = useLensDrag(disabled, fraction => {
    const target = Math.min(count - 1, Math.floor(fraction * count))
    const radio = root.current?.querySelectorAll('input')[target]
    if (radio && !radio.disabled) {
      if (root.current?.contains(document.activeElement)) radio.focus({ preventScroll: true })
      radio.click()
    }
  }, true)
  if (!count) return null
  const preview = position === null ? index : Math.min(count - 1, Math.floor(position * count))
  const raised = position !== null && !options[preview]?.disabled
  const selected = raised && !desktop ? preview : index
  const center = raised && !desktop ? Math.min(count - 1, Math.max(0, position * count - 0.5)) : index
  return (
    <span ref={root} role="radiogroup" aria-label={label} data-slot="segmented-control" {...handlers}
      className={cn('relative inline-flex min-h-11 desktop:min-h-6 desktop:w-fit desktop:max-w-full w-full touch-pan-y select-none [-webkit-touch-callout:none] items-center align-middle', disabled && 'opacity-50', className)}>
      <span className="relative flex min-h-8 desktop:bg-(--mac-button) desktop:dark:bg-(--mac-button) desktop:min-h-6 desktop:rounded-[6px] desktop:grid desktop:grid-flow-col desktop:auto-cols-fr w-full items-stretch rounded-full bg-[rgb(118_118_127/12%)] dark:bg-[rgb(117_117_129/24%)] contrast-more:outline"
        style={{ '--count': count, '--segment-fill': inactive ? 'var(--mac-selection)' : 'var(--primary)' } as CSSProperties}>
        {selected >= 0 && <ControlLens segmented tracking={desktop || raised} raised={raised && !desktop} offset={`calc(${center / count * 100}% + 2px)`} />}
        {options.map((option, i) => (
          <label key={option.value} data-disabled={disabled || option.disabled}
            className={cn('relative flex min-w-0 flex-1 items-center justify-center rounded-full desktop:rounded-[6px] desktop:font-normal desktop:py-0 desktop:px-[12.125px] px-2 py-1 text-[0.8125rem] leading-tight has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              desktop && raised && preview === i && (i === index ? 'brightness-90' : 'bg-black/15 dark:bg-white/15'),
              i === selected ? 'font-semibold' : 'font-medium', i === selected && !inactive ? 'desktop:text-primary-foreground' : 'desktop:text-(--mac-label)', option.disabled && 'opacity-50',
              i > 0 && i !== selected && i - 1 !== selected && 'before:absolute before:start-0 before:h-4 before:w-px before:bg-foreground/15')}>
            <input type="radio" name={name ?? id} value={option.value} checked={index === i}
              disabled={disabled || option.disabled} onChange={() => update(option.value)}
              className="absolute inset-x-0 top-1/2 h-full min-h-11 desktop:min-h-6 w-full -translate-y-1/2 cursor-pointer opacity-0 disabled:cursor-not-allowed" />
            <span className="pointer-events-none truncate">{option.label}</span>
          </label>
        ))}
      </span>
    </span>
  )
}
