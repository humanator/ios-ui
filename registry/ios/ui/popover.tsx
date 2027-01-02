'use client'

import { Popover as P } from '@base-ui/react/popover'
import type { ReactNode } from 'react'
import { GlassSurface } from '@/components/glass-surface'

export function Popover({ trigger, title, children }: { trigger: ReactNode; title: string; children: ReactNode }) {
  return <P.Root>
    <P.Trigger data-slot="popover" className="min-h-11 text-primary active:opacity-50 desktop:min-h-6">{trigger}</P.Trigger>
    <P.Portal>
      <P.Positioner sideOffset={12} collisionPadding={12} className="z-[60]">
        <P.Popup className="relative isolate w-80 max-w-[calc(100vw-24px)] origin-(--transform-origin) rounded-[28px] alert-glass p-4 shadow-lg outline-none desktop:rounded-xl desktop:bg-(--mac-panel) transition-[scale,opacity] duration-300 ease-menu data-starting-style:scale-75 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none">
          <P.Arrow className="size-4 rotate-45 bg-card data-[side=bottom]:-top-2 data-[side=top]:-bottom-2 data-[side=left]:-right-2 data-[side=right]:-left-2" />
          <GlassSurface shape="alert" />
          <div className="relative max-h-[calc(var(--available-height)-2rem)] overflow-auto">
            <P.Title className="mb-2 font-semibold">{title}</P.Title>
            {children}
          </div>
        </P.Popup>
      </P.Positioner>
    </P.Portal>
  </P.Root>
}
