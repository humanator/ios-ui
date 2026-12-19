import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { TabBar, type Tab } from '@/components/tab-bar'

/**
 * A page's content column. With tabs it leaves room for the tab bar: at the bottom on touch screens, at the
 * top with a mouse. Without tabs it has plain padding.
 */
export function PageShell({ tabs, current, glassSource, children }: { tabs?: readonly Tab[]; current?: string; glassSource?: string | false; children: ReactNode }) {
  return (
    <>
      {tabs && <TabBar tabs={tabs} glassSource={glassSource} current={current ?? ''} />}
      <main
        className={cn(
          'mx-auto flex w-full max-w-xl flex-1 flex-col px-4 desktop:gap-6 desktop:pb-16',
          tabs ? 'pb-28 desktop:pt-20' : 'pb-8 desktop:pt-8'
        )}
      >
        {children}
      </main>
    </>
  )
}
