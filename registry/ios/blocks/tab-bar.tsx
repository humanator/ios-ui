import Link from 'next/link'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { cn } from '@/lib/utils'

export type Tab = { href: string; label: string; icon: IconSvgElement }

/** Touch width: 106px tabs overlapping by 12px, plus 8px of padding. 3 tabs are 302px, as on iOS. */
export const tabBarWidth = (n: number) => 94 * n + 20

/**
 * Floating tab bar: iPhone-style at the bottom on touch screens, iPad-style (words only) at the top with a mouse.
 * Its size is fixed, as on iOS, so the label's growth with the text size is capped.
 */
export function TabBar({ tabs, current }: { tabs: readonly Tab[]; current: string }) {
  return (
    <nav
      data-slot="tab-bar"
      aria-label="Main"
      style={{ width: tabBarWidth(tabs.length) }}
      className="fixed bottom-[21px] left-1/2 z-40 h-[62px] -translate-x-1/2 rounded-full p-[4px] glass desktop:top-[16px] desktop:bottom-auto desktop:h-[44px] desktop:!w-max"
    >
      <ul className="flex">
        {tabs.map((t) => {
          const active = current === t.href
          return (
            <li key={t.href} className="-mr-[12px] last:mr-0 desktop:mr-0">
              <Link
                href={t.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-[54px] w-[106px] flex-col items-center justify-center gap-[3px] rounded-full pt-[2px] text-[min(0.625rem,13px)]/[1.2] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'desktop:h-[36px] desktop:w-auto desktop:px-[18px] desktop:pt-0 desktop:text-[min(0.9375rem,18px)] desktop:font-medium',
                  active ? 'bg-tab-selected text-tab-text desktop:font-bold' : 'desktop:hover:bg-muted'
                )}
              >
                <HugeiconsIcon icon={t.icon} strokeWidth={active ? 2.25 : 1.75} className="size-[24px] desktop:hidden" />
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
