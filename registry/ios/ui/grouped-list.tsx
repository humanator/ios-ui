import { cn } from '@/lib/utils'

/** iOS grouped list: rows share one rounded card, with a hairline between them. */
export function GroupedList({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul data-slot="grouped-list" className={cn('flex flex-col overflow-hidden rounded-group bg-card', className)} {...props} />
}

/**
 * One row. `inset` starts the divider level with text that has something in front of it, such as a date:
 * 16px of padding, a column --row-lead wide (min(2.875rem, 58px) if the app doesn't set it), then a 14px gap.
 */
export function GroupedRow({ inset, className, ...props }: React.ComponentProps<'li'> & { inset?: boolean }) {
  return (
    <li
      data-slot="grouped-row"
      className={cn(
        // A swiped row is a pill, so the lines above and below it go.
        'relative has-data-swiped:before:opacity-0 [:has([data-swiped])+&]:before:opacity-0 not-first:before:absolute not-first:before:top-0 not-first:before:right-4 not-first:before:h-px not-first:before:bg-border',
        inset ? 'not-first:before:left-[calc(var(--row-lead,min(2.875rem,58px))+30px)]' : 'not-first:before:left-4',
        className
      )}
      {...props}
    />
  )
}
