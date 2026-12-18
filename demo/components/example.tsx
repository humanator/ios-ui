import type { ReactNode } from 'react'

/** One titled example. `items` names the registry items it shows, separated by spaces. */
export function Example({ title, items, children }: { title: string; items: string; children: ReactNode }) {
  return (
    <section data-items={items} className="mt-8 flex flex-col gap-3 desktop:mt-0">
      <h2 className="text-[1.0625rem]/[1.375rem] font-semibold">{title}</h2>
      {children}
    </section>
  )
}
