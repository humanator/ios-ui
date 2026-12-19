'use client'

import { useEffect, useRef } from 'react'

// Safari exposes Dynamic Type through system fonts. A 17pt body corresponds
// to this demo's 16px rem. Watch the font itself for changes while suspended.
export function DynamicType() {
  const probe = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const element = probe.current!
    if (!CSS.supports('font', '-apple-system-body') || !matchMedia('(pointer: coarse)').matches) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      const size = parseFloat(getComputedStyle(element).fontSize)
      // Desktop WebKit accepts the keyword but returns its 13px fallback.
      // The smallest iOS body style is 14pt.
      if (size < 14) return
      root.style.setProperty('--body-scale', String(size / 17))
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--body-scale')
    }
  }, [])
  return <span ref={probe} aria-hidden="true" className="dynamic-type-probe" />
}
