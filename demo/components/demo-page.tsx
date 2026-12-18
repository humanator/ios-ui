import type { ReactNode } from 'react'
import { LeftToRightListBulletIcon, NoteEditIcon, PaintBoardIcon, SlidersHorizontalIcon } from '@hugeicons/core-free-icons'
import { AppHeader } from '@/components/app-header'
import { PageShell } from '@/components/page-shell'

const tabs = [
  { href: '/', label: 'Controls', icon: SlidersHorizontalIcon },
  { href: '/lists', label: 'Lists', icon: LeftToRightListBulletIcon },
  { href: '/forms', label: 'Forms', icon: NoteEditIcon },
  { href: '/theme', label: 'Theme', icon: PaintBoardIcon },
] as const

/** The frame around every tab. `contents` keeps the header's sticky bar working. */
export function DemoPage({
  title,
  subtitle,
  action,
  current,
  children,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  current: (typeof tabs)[number]['href']
  children: ReactNode
}) {
  return (
    <div className="contents" data-items="theme page-shell tab-bar app-header">
      <PageShell tabs={tabs} current={current}>
        <AppHeader title={title} subtitle={subtitle} action={action} />
        {children}
      </PageShell>
    </div>
  )
}
