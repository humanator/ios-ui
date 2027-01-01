'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Page title, with an optional line under it and an action on the right. On a phone the title is large
 * and scrolls away, leaving a small one in a bar that stays at the top with the action. With a mouse and
 * keyboard it's one row. TabBar moves between pages.
 */
export function AppHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null)
  const largeTitle = useRef<HTMLHeadingElement>(null)
  const compactSubtitle = typeof subtitle === 'string' ? subtitle : null

  useLayoutEffect(() => {
    const toolbar = bar.current!
    const heading = largeTitle.current!
    const expanded = heading.parentElement!
    function update() {
      // Drive both layers from the same scroll position. Reversals and
      // restored scroll positions must not wait for an opacity transition.
      const bounds = heading.getBoundingClientRect()
      // Hidden cached pages have no layout. Keep the last valid title and edge.
      const expandedHeight = expanded.offsetHeight
      if (!bounds.height || !expandedHeight) return
      const overlap = toolbar.getBoundingClientRect().bottom - bounds.top
      // With a subtitle, iOS switches at 72pt (41pt title, 13pt subtitle
      // and 18pt clearance), in both scroll directions.
      const progress = compactSubtitle
        ? Number(overlap >= expandedHeight + 18)
        : Math.min(1, Math.max(0, overlap / bounds.height))
      // Fade the scroll edge as the heading passes underneath. The
      // compact title still switches at the same offset in either direction.
      toolbar.style.setProperty('--edge', String(Math.min(1, Math.max(0, overlap / expandedHeight))))
      toolbar.style.setProperty('--collapse', String(progress))
      expanded.style.setProperty('--collapse', String(progress))
    }
    const resize = new ResizeObserver(update)
    resize.observe(toolbar)
    resize.observe(expanded)
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [compactSubtitle])

  return (
    <header className="contents desktop:flex desktop:min-h-tap desktop:items-center desktop:justify-between desktop:gap-3">
      <div
        ref={bar}
        className={cn(
          'pointer-events-none sticky top-0 z-30 -mx-[16px] -mt-[env(safe-area-inset-top,0px)] grid min-h-[calc(env(safe-area-inset-top,0px)+60px)] grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] items-center gap-2 px-[16px] pt-[calc(env(safe-area-inset-top,0px)+10px)] pb-1.5',
          // Content fades out under the bar.
          'touch:before:absolute touch:before:inset-x-0 touch:before:top-0 touch:before:-bottom-5 touch:before:-z-10 touch:before:bg-linear-to-b touch:before:from-background touch:before:from-65% touch:before:to-transparent touch:before:opacity-[var(--edge,0)] touch:before:backdrop-blur-md touch:before:mask-linear-to-b touch:before:mask-linear-from-65% touch:before:mask-linear-to-100% contrast-more:before:backdrop-blur-none',
          'desktop:pointer-events-auto desktop:static desktop:order-last desktop:m-0 desktop:flex desktop:min-h-0 desktop:p-0'
        )}
      >
        <div
          aria-hidden
          className="col-start-2 min-w-0 max-w-[65vw] text-center opacity-[var(--collapse,0)] desktop:hidden"
        >
          <span
            data-slot="bar-title"
            className={cn('block truncate font-semibold', compactSubtitle ? 'text-[0.9375rem]/[1.125rem]' : 'text-[1.0625rem]/[1.375rem]')}
          >
            {title}
          </span>
          {compactSubtitle && (
            <span className="block truncate text-[0.75rem]/[0.9375rem] text-muted-foreground">{compactSubtitle}</span>
          )}
        </div>
        <div className="pointer-events-auto col-start-3 justify-self-end">{action}</div>
      </div>
      <div className="flex flex-col touch:opacity-[calc(1_-_var(--collapse,0))]">
        <h1 ref={largeTitle} className="text-[2.125rem]/[2.5625rem] font-bold desktop:text-2xl desktop:font-semibold">
          {title}
        </h1>
        {subtitle && <div className="text-[0.6875rem]/[0.8125rem] font-medium text-muted-foreground desktop:text-sm">{subtitle}</div>}
      </div>
    </header>
  )
}
