'use client'

import { useInactiveWindow } from '@/hooks/use-fine-pointer'
import { cn } from '@/lib/utils'

/** iOS grouped list: rows share one rounded card, with a hairline between them. */
export function GroupedList({ className, sidebar, ...props }: React.ComponentProps<'ul'> & { sidebar?: boolean }) {
  const inactive = useInactiveWindow()
  return (
    <ul data-slot="grouped-list" className={cn(
      'flex flex-col overflow-hidden rounded-group bg-card desktop:rounded-none desktop:text-[0.8125rem]/5',
      sidebar
        ? cn(inactive ? 'desktop:bg-(--mac-panel)' : 'desktop:bg-[light-dark(rgb(0_0_0/5%),rgb(255_255_255/8%))] desktop:backdrop-blur-xl desktop:contrast-more:bg-(--mac-panel) desktop:[@media(prefers-reduced-transparency:reduce)]:bg-[light-dark(#e4e4e4,#3a3a3a)]',
          'desktop:pt-3.5 desktop:pb-[18px] desktop:text-[light-dark(rgb(0_0_0/70%),rgb(255_255_255/90%))]')
        : 'desktop:bg-(--mac-editor) desktop:pt-2.5 desktop:pb-[18px] desktop:has-[>li:only-child]:pb-[22px] desktop:text-(--mac-label)',
      className
    )} {...props} />
  )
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
        'relative desktop:min-h-6 desktop:py-0.5 desktop:not-first:before:-top-px has-data-swiped:before:opacity-0 [:has([data-swiped])+&]:before:opacity-0 not-first:before:absolute not-first:before:top-0 not-first:before:right-4 not-first:before:h-px not-first:before:bg-border',
        inset ? 'not-first:before:left-[calc(var(--row-lead,min(2.875rem,58px))+30px)]' : 'not-first:before:left-4',
        className
      )}
      {...props}
    />
  )
}

/** Pair each letter with the id of its section heading. */
export function SectionIndex({ sections, label = 'Sections' }: { sections: { letter: string; id: string }[]; label?: string }) {
  function seek(event: React.PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const i = Math.floor((event.clientY - rect.top) / rect.height * sections.length)
    const section = sections[Math.max(0, Math.min(i, sections.length - 1))]
    if (section) document.getElementById(section.id)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  return <nav aria-label={label} className="sticky top-1/4 float-end z-20 flex max-h-[60dvh] w-6 touch-none flex-col text-center text-xs font-semibold text-primary select-none"
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      seek(event)
    }}
    onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) seek(event) }}>
    {sections.map(({ letter, id }) => <a className="min-h-0 flex-1" key={id} href={'#' + id}>{letter}</a>)}
  </nav>
}
