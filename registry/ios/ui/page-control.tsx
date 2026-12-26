'use client'

import { useRef } from 'react'

export function PageControl({ count, page, onPageChange, label = 'Page' }: {
  count: number; page: number; onPageChange: (page: number) => void; label?: string
}) {
  const start = useRef<number | null>(null)
  if (count < 2) return null
  const visible = Math.min(count, 9)
  const first = Math.min(Math.max(0, page - 4), count - visible)
  return <div data-slot="page-control" className="relative mx-auto flex h-11 max-w-full items-center justify-center gap-[9px] rounded-full px-1 has-[:focus-visible]:ring-2 active:bg-current/10"
    style={{ width: visible * 17 + 8 }}>
    {Array.from({ length: visible }, (_, i) => <span key={first + i} aria-hidden
      style={{ scale: (i === 0 && first > 0) || (i === visible - 1 && first + visible < count) ? 0.6 : 1 }}
      className={'aspect-square w-2 rounded-full ' + (page === first + i ? 'bg-current' : 'bg-current/40 contrast-more:bg-current/60')} />)}
    <input type="range" min={0} max={count - 1} value={page} aria-label={label} aria-valuetext={(page + 1) + ' / ' + count}
      className="absolute inset-0 size-full cursor-pointer touch-none opacity-0"
      onPointerDown={() => { start.current = page }}
      onPointerUp={() => { start.current = null }}
      onPointerCancel={() => { if (start.current !== null) onPageChange(start.current); start.current = null }}
      onChange={event => onPageChange(event.target.valueAsNumber)} />
  </div>
}
