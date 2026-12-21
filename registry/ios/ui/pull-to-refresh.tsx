'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

// iPhone 17, iOS 27.3. Finger travel and table displacement in points.
const samples = [[0, 0], [60, 60], [90, 70], [160, 105], [190, 119], [230, 138], [270, 152], [280, 156], [340, 183]]

function displacement(dy: number) {
  for (let index = 1; index < samples.length; index++) {
    const [x, y] = samples[index]
    const [previous, offset] = samples[index - 1]
    if (dy <= x) return offset + (dy - previous) * (y - offset) / (x - previous)
  }
  return 183 + 60 * (1 - Math.exp(-(dy - 340) / 150))
}

type Props = {
  children: ReactNode
  onRefresh: () => Promise<void>
  className?: string
  label?: string
  pendingLabel?: string
  doneLabel?: string
  errorLabel?: string
}

export function PullToRefresh({
  children, onRefresh, className, label = 'Refresh', pendingLabel = 'Refreshing',
  doneLabel = 'Updated', errorLabel = 'Refresh failed. Try again.',
}: Props) {
  const viewport = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const [offset, setOffset] = useState(0)
  const [status, setStatus] = useState<'idle' | 'pending' | 'done' | 'error'>('idle')
  const pending = status === 'pending'

  async function refresh() {
    if (busy.current) return
    busy.current = true
    setStatus('pending')
    try {
      await onRefresh()
      setStatus('done')
    } catch {
      setStatus('error')
    } finally {
      busy.current = false
    }
  }

  const action = useRef(refresh)
  useLayoutEffect(() => { action.current = refresh })
  useEffect(() => {
    const node = viewport.current!
    let start: { x: number; y: number } | null = null
    let distance = 0
    let committed = false
    function cancel() {
      start = null
      distance = 0
      committed = false
      setOffset(0)
    }
    function begin(event: TouchEvent) {
      cancel()
      if (busy.current || event.touches.length !== 1 || node.scrollTop > 0) return
      for (let child = event.target as HTMLElement; child && child !== node; child = child.parentElement!) {
        if (child.matches('input,textarea,select,button,[contenteditable=true],[data-no-refresh]')) return
        if (child.scrollHeight > child.clientHeight && /auto|scroll/.test(getComputedStyle(child).overflowY)) return
      }
      const touch = event.touches[0]
      start = { x: touch.clientX, y: touch.clientY }
    }
    function move(event: TouchEvent) {
      if (!start) return
      if (event.touches.length !== 1 || !event.cancelable || (busy.current && !committed)) return cancel()
      const touch = event.touches[0]
      const dy = touch.clientY - start.y
      if (dy <= 0 || (!distance && Math.abs(touch.clientX - start.x) > dy)) return cancel()
      event.preventDefault()
      distance = displacement(dy)
      setOffset(distance)
      // UIKit commits during the drag. Reversing after this point cannot undo it.
      if (!committed && distance >= 155) {
        committed = true
        void action.current()
      }
    }
    node.addEventListener('touchstart', begin, { passive: true })
    node.addEventListener('touchmove', move, { passive: false })
    node.addEventListener('touchcancel', cancel)
    node.addEventListener('touchend', cancel)
    return () => {
      node.removeEventListener('touchstart', begin)
      node.removeEventListener('touchmove', move)
      node.removeEventListener('touchcancel', cancel)
      node.removeEventListener('touchend', cancel)
    }
  }, [])

  const visible = Math.min(8, Math.max(0, Math.ceil((offset - 54) / 10)))
  return (
    <div data-slot="pull-to-refresh">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <span role="status" className="text-sm text-muted-foreground">
          {pending ? pendingLabel : status === 'error' ? errorLabel : status === 'done' ? doneLabel : ''}
        </span>
        <button type="button" className="min-h-11 px-2 text-primary disabled:opacity-50"
          onClick={refresh} disabled={pending}>{label}</button>
      </div>
      <div ref={viewport} aria-busy={pending} className={cn('relative h-96 overflow-y-auto overscroll-y-contain', className)}>
        <svg aria-hidden="true" viewBox="0 0 32 32"
          className={cn('pointer-events-none absolute inset-x-0 top-4 mx-auto size-8 text-muted-foreground',
            pending && 'motion-safe:animate-spin')}>
          {Array.from({ length: 8 }, (_, index) => (
            <rect key={index} x="14" y="1" width="4" height="9" rx="2" fill="currentColor"
              opacity={pending ? (index + 1) / 8 : Number(index < visible)} transform={`rotate(${45 * index} 16 16)`} />
          ))}
        </svg>
        <div className={cn(!offset && 'motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out')}
          style={{ transform: `translateY(${offset || (pending ? 62 : 0)}px)` }}>
          {children}
        </div>
      </div>
    </div>
  )
}
