'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { LeftToRightListBulletIcon, NoteEditIcon, PaintBoardIcon, SlidersHorizontalIcon } from '@hugeicons/core-free-icons'
import { PageShell } from '@/components/page-shell'

export const tabs = [
  { href: '/', label: 'Controls', icon: SlidersHorizontalIcon },
  { href: '/lists', label: 'Lists', icon: LeftToRightListBulletIcon },
  { href: '/forms', label: 'Forms', icon: NoteEditIcon },
  { href: '/theme', label: 'Theme', icon: PaintBoardIcon },
] as const

// Keep the selection animation alive while Next swaps the page underneath it.
export function DemoShell({ children }: { children: ReactNode }) {
  const current = usePathname().replace(/\/$/, '') || '/'
  if (current === '/compare' || current === '/compare/live' || current === '/compare/mac' || current === '/stress' || current.startsWith('/stress/')) return children
  return (
    <PageShell tabs={tabs} current={current === '/glass' ? '/forms' : current === '/examples' ? '/' : ['/search', '/refresh', '/stack'].includes(current) ? '/lists' : current} glassSource={current === '/theme' ? 'glass-stripes' : undefined}>
      {children}
    </PageShell>
  )
}
