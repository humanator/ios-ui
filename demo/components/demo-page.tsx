import type { ReactNode } from 'react'
import { AppHeader } from '@/components/app-header'

export function DemoPage({
  title,
  subtitle,
  action,
  children,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="contents" data-items="theme page-shell tab-bar app-header">
      <AppHeader title={title} subtitle={subtitle} action={action} />
      {children}
    </div>
  )
}
