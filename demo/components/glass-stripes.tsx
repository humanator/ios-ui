'use client'

import { useEffect, useRef } from 'react'

export function GlassStripes() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    for (let y = 0; y < canvas.height; y += 32) {
      ctx.fillStyle = y % 64 ? '#ff8d28' : '#0088ff'
      ctx.fillRect(0, y, canvas.width, 32)
    }
    canvas.dispatchEvent(new Event('glasschange'))
  }, [])
  return <canvas id="glass-stripes" ref={ref} width={512} height={320} aria-hidden="true" className="-mx-[16px] h-[320px] w-[calc(100%+32px)]" />
}
