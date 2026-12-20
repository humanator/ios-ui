'use client'

import { startTransition, useEffect, useOptimistic, useRef, useState, type PointerEvent } from 'react'
import { mountTabGlass } from '@/components/tab-glass'
import Link from 'next/link'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { cn } from '@/lib/utils'

export type Tab = { href: string; label: string; icon: IconSvgElement }

/** Preferred touch width: 106px tabs overlapping by 12px, plus 8px of padding. 3 tabs are 302px, as on iOS. */
export const tabBarWidth = (n: number) => 94 * n + 20

/**
 * Floating tab bar: iPhone-style at the bottom on touch screens, iPad-style (words only) at the top with a mouse.
 * Tabs shrink equally to leave 21px on each side. Label growth is capped to fit the fixed height.
 */
export function TabBar({ tabs, current, glassSource }: { tabs: readonly Tab[]; current: string; glassSource?: string | false }) {
  const bar = useRef<HTMLElement>(null)
  const glass = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = glass.current!
    if (glassSource === false) {
      canvas.hidden = true
      return
    }
    return mountTabGlass(canvas, glassSource)
  }, [glassSource])
  const pointer = useRef<number | null>(null)
  const suppressClick = useRef(false)
  const [preview, setPreview] = useState<number | null>(null)
  // Keep the destination highlighted through the link's navigation transition.
  // React restores the committed path if navigation is interrupted.
  const [destination, select] = useOptimistic(current)
  const selected = preview ?? tabs.findIndex((tab) => tab.href === destination)

  useEffect(() => {
    // Safari may start a link drag and cancel the pointer before its first
    // move. Own single-finger touches here and activate on release below.
    const nav = bar.current!
    function begin(event: TouchEvent) {
      if (event.touches.length === 1 && event.cancelable) event.preventDefault()
    }
    nav.addEventListener('touchstart', begin, { passive: false })
    return () => nav.removeEventListener('touchstart', begin)
  }, [])

  // Native tracking follows the nearest tab even when the finger leaves
  // vertically. Read the centres so overlapping targets work in RTL too.
  function nearest(event: PointerEvent<HTMLElement>) {
    const links = Array.from(event.currentTarget.querySelectorAll('a'))
    const distance = links.map((link) => {
      const rect = link.getBoundingClientRect()
      return Math.abs(event.clientX - rect.x - rect.width / 2)
    })
    return distance.indexOf(Math.min(...distance))
  }

  function cancel(event: PointerEvent<HTMLElement>) {
    if (pointer.current !== event.pointerId) return
    pointer.current = null
    setPreview(null)
  }

  return (
    <nav
      ref={bar}
      onPointerDown={(event) => {
        suppressClick.current = false
        if (event.pointerType !== 'touch' || !event.isPrimary || !tabs.length) return
        pointer.current = event.pointerId
        setPreview(nearest(event))
      }}
      onPointerMove={(event) => {
        if (pointer.current === event.pointerId) setPreview(nearest(event))
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onPointerUp={(event) => {
        if (pointer.current !== event.pointerId) return
        const target = event.currentTarget.querySelectorAll('a')[nearest(event)]
        cancel(event)
        if (target) {
          suppressClick.current = true
          target.click()
        }
      }}
      onClickCapture={(event) => {
        if (suppressClick.current && event.detail) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      data-slot="tab-bar"
      aria-label="Main"
      style={{ width: tabBarWidth(tabs.length) }}
      className="touch:touch-none touch:[-webkit-touch-callout:none] select-none fixed bottom-[21px] left-1/2 z-40 h-[62px] touch:max-w-[calc(100%_-_42px)] -translate-x-1/2 rounded-full p-[4px] glass touch:[--glass:rgb(250_250_250/52%)] touch:dark:[--glass:rgb(75_75_75/40%)] desktop:top-[16px] desktop:bottom-auto desktop:h-[44px] desktop:!w-max"
    >
      <canvas ref={glass} hidden aria-hidden="true" data-slot="tab-glass" className="pointer-events-none absolute inset-0 size-full rounded-full desktop:hidden" />
      <ul className="relative flex">
        {selected >= 0 && (
          <li
            aria-hidden
            data-slot="tab-selection"
            className={cn(
              'pointer-events-none absolute top-0 h-[54px] rounded-full bg-[rgb(235_235_240/84%)] dark:bg-black/78 contrast-more:bg-[#e5e5ea] dark:contrast-more:bg-black transition-[inset-inline-start,scale] duration-300 ease-sheet motion-reduce:transition-none desktop:hidden',
              preview !== null && 'scale-110'
            )}
            style={{
              width: `calc((100% - 12px) / ${tabs.length} + 12px)`,
              insetInlineStart: `calc((100% - 12px) * ${selected} / ${tabs.length})`,
            }}
          />
        )}
        {tabs.map((t, index) => {
          const active = current === t.href
          const highlighted = selected === index
          return (
            <li key={t.href} className="relative touch:min-w-0 touch:flex-[1_1_106px] -me-[12px] last:me-0 desktop:me-0">
              <Link
                draggable={false}
                href={t.href}
                onNavigate={() => startTransition(() => select(t.href))}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-[54px] flex-col items-center justify-center gap-[3px] rounded-full pt-[2px] text-[min(0.625rem,13px)]/[1.2] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'desktop:h-[36px] desktop:w-auto desktop:px-[18px] desktop:pt-0 desktop:text-[min(0.9375rem,18px)] desktop:font-medium',
                  highlighted ? 'desktop:bg-tab-selected desktop:text-tab-text touch:tab-ink desktop:font-bold' : 'touch:text-[#1a1a1a] touch:dark:text-foreground desktop:hover:bg-muted'
                )}
              >
                <HugeiconsIcon icon={t.icon} strokeWidth={highlighted ? 2.25 : 1.75} className="size-[24px] desktop:hidden" />
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
