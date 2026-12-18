'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Page title, with an optional line under it and an action on the right. On a phone the title is large
 * and scrolls away, leaving a small one in a bar that stays at the top with the action. With a mouse and
 * keyboard it's one row. TabBar moves between pages.
 */
export function AppHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null)
  const largeTitle = useRef<HTMLHeadingElement>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    // Scrolled once the large title is fully under the bar.
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), {
      rootMargin: `-${bar.current!.offsetHeight}px 0px 0px`,
    })
    observer.observe(largeTitle.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <header className="contents desktop:flex desktop:min-h-tap desktop:items-center desktop:justify-between desktop:gap-3">
      <div
        ref={bar}
        data-scrolled={scrolled || undefined}
        className={cn(
          'group/bar pointer-events-none sticky top-0 z-30 -mx-4 -mt-[env(safe-area-inset-top,0px)] grid min-h-[calc(env(safe-area-inset-top,0px)+60px)] grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top,0px)+10px)] pb-1.5',
          // Content fades out under the bar.
          'touch:before:absolute touch:before:inset-x-0 touch:before:top-0 touch:before:-bottom-5 touch:before:-z-10 touch:before:bg-linear-to-b touch:before:from-background touch:before:from-65% touch:before:to-transparent touch:before:opacity-0 touch:before:transition-opacity touch:data-scrolled:before:opacity-100',
          'desktop:pointer-events-auto desktop:static desktop:order-last desktop:m-0 desktop:flex desktop:min-h-0 desktop:p-0'
        )}
      >
        <span
          data-slot="bar-title"
          aria-hidden
          className="invisible col-start-2 truncate text-[1.0625rem]/[1.375rem] font-semibold opacity-0 transition-[opacity,visibility] group-data-scrolled/bar:visible group-data-scrolled/bar:opacity-100 motion-reduce:transition-none desktop:hidden"
        >
          {title}
        </span>
        <div className="pointer-events-auto col-start-3 justify-self-end">{action}</div>
      </div>
      <div className="flex flex-col">
        <h1 ref={largeTitle} className="text-[2.125rem]/[2.5625rem] font-bold desktop:text-2xl desktop:font-semibold">
          {title}
        </h1>
        {subtitle && <div className="text-[0.9375rem]/[1.25rem] font-medium text-muted-foreground desktop:text-sm">{subtitle}</div>}
      </div>
    </header>
  )
}
