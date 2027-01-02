'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Toolbar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div data-slot="toolbar" role="group" aria-label={label}
    className={cn('sticky bottom-[max(8px,env(safe-area-inset-bottom))] z-20 flex items-center gap-2 text-primary desktop:text-sm', className)}>
    {children}
  </div>
}

const group = 'flex min-h-12 items-center gap-1 rounded-full px-3 desktop:min-h-8 [&>button]:min-h-11 [&>button]:min-w-11 desktop:[&>button]:min-h-6 [&>button:active]:opacity-50 [&>button:disabled]:opacity-40'

export function ToolbarGroup({ children }: { children: ReactNode }) {
  return <div className={cn('glass', group)}>{children}</div>
}

// At distance x from the midpoint, soften the nearer capsule's horizontal
// distance before solving the circle for y. At x=0 the inset drops by
// spacing/4, so the bridge closes when the gap reaches half the spacing.
function outline(width: number, r: number, mid: number, gap: number, spacing: number) {
  const center = r + gap / 2
  const join = spacing / 2
  const split = gap >= join
  const tip = gap >= spacing ? gap / 2 : Math.sqrt(join * Math.max(0, gap - join))
  const inner = split ? tip : 0
  const side = (sign: number, y: number, reverse: boolean) => {
    const points = []
    for (let i = 0; i <= 32; i++) {
      // Denser samples at the vertical tangent of a separated cap.
      const x = inner + (center - inner) * (i / 32) ** 2
      const d = center - x - Math.max(0, join - x) ** 2 / (2 * join)
      const h = Math.sqrt(Math.max(0, r * r - d * d))
      points.push(`${(mid + sign * x).toFixed(2)} ${(r + y * h).toFixed(2)}`)
    }
    return 'L' + (reverse ? points.reverse() : points).join(' ')
  }
  const cap = `A${r} ${r} 0 0 1`
  const left = `M${r} ${2 * r} ${cap} ${r} 0` + side(-1, -1, true)
  const right = side(1, -1, false) + `H${width - r} ${cap} ${width - r} ${2 * r}` + side(1, 1, true)
  const bottom = side(-1, 1, false) + 'Z'
  return split ? left + bottom + `M${mid + tip} ${r}` + right + 'Z' : left + right + bottom
}

export function ToolbarPair({ first, second, gapClassName, spacing = 32 }: {
  first: ReactNode
  second: ReactNode
  gapClassName?: string
  spacing?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const pair = ref.current!
    if (!CSS.supports('clip-path', 'path("M0 0H1V1Z")')) return
    const [layer, firstGroup, , secondGroup] = Array.from(pair.children) as HTMLElement[]
    const rim = layer.querySelector('path')!
    const fill = layer.firstElementChild as HTMLElement
    const observer = new ResizeObserver(() => {
      const { width, height } = pair.getBoundingClientRect()
      const [a, b] = [firstGroup, secondGroup].map(el => el.getBoundingClientRect()).sort((a, b) => a.left - b.left)
      const gap = Math.max(0, b.left - a.right)
      const range = Math.min(spacing, height)
      if (!(range > 0) || Math.min(a.width, b.width) < height) {
        layer.hidden = true
        firstGroup.classList.add('glass')
        secondGroup.classList.add('glass')
        return
      }
      const path = outline(width, height / 2, a.width + gap / 2, gap, range)
      fill.style.clipPath = `path("${path}")`
      rim.setAttribute('d', path)
      layer.hidden = false
      firstGroup.classList.remove('glass')
      secondGroup.classList.remove('glass')
    })
    for (const el of [pair, firstGroup, secondGroup]) observer.observe(el)
    return () => observer.disconnect()
  }, [spacing])

  return (
    <div ref={ref} data-slot="toolbar-pair" className="relative isolate flex w-fit shrink-0">
      <div hidden aria-hidden="true" data-glass-ignore="" className="pointer-events-none absolute inset-0 -z-10">
        <div className="glass absolute inset-0 [--glass:rgb(255_255_255/32%)] dark:[--glass:rgb(0_0_0/3%)]" />
        <svg className="absolute inset-0 size-full overflow-visible" fill="none">
          <path stroke="var(--glass-edge)" strokeOpacity=".55" strokeWidth=".5" />
        </svg>
      </div>
      <div className={cn('glass', group)}>{first}</div>
      <div aria-hidden="true" className={cn('w-2', gapClassName)} />
      <div className={cn('glass', group)}>{second}</div>
    </div>
  )
}
