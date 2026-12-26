import type { ReactNode } from 'react'

export function EmptyState({ title, icon, description, children }: {
  title: string; icon?: ReactNode; description?: string; children?: ReactNode
}) {
  return <section data-slot="empty-state" className="mx-auto flex max-w-sm flex-col items-center gap-2 px-6 py-12 text-center">
    {icon && <div aria-hidden className="mb-2 text-muted-foreground [&>svg]:size-14">{icon}</div>}
    <h2 className="text-[1.375rem]/tight font-bold desktop:text-lg">{title}</h2>
    {description && <p className="text-[1.0625rem]/snug text-muted-foreground desktop:text-sm">{description}</p>}
    {children}
  </section>
}
