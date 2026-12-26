import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Toolbar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div data-slot="toolbar" role="group" aria-label={label}
    className={cn('sticky bottom-[max(8px,env(safe-area-inset-bottom))] z-20 flex items-center gap-2 text-primary desktop:text-sm', className)}>
    {children}
  </div>
}

export function ToolbarGroup({ children }: { children: ReactNode }) {
  return <div className="glass flex min-h-12 items-center gap-1 rounded-full px-3 desktop:min-h-8 [&>button]:min-h-11 [&>button]:min-w-11 desktop:[&>button]:min-h-6 [&>button:active]:opacity-50 [&>button:disabled]:opacity-40">{children}</div>
}
