'use client'

import { useState } from 'react'
import { Toolbar, ToolbarPair } from '@/components/ui/toolbar'

export default function GlassGroups() {
  const [expanded, setExpanded] = useState(false)
  const [background, setBackground] = useState(0)
  return (
    <div className="fixed inset-0 z-50 overflow-auto text-[17px] text-black dark:text-white">
      <div aria-hidden="true" className={`pointer-events-none fixed inset-0 grid gap-3 p-4 transform-gpu ${background === 2 ? 'bg-background' : 'bg-[#008aff]'}`}
        style={{ backgroundImage: background === 1 ? 'repeating-linear-gradient(45deg,#ff932f 0 24px,#189bff 24px 48px)' : undefined }}>
        {Array.from({ length: 7 }, (_, i) => <div key={i} className={background === 2 ? 'rounded-group bg-card' : ''} />)}
      </div>
      <div className="grid min-h-full content-center justify-items-center gap-5 pt-16 pb-28">
        {['w-0', 'w-1', 'w-2', 'w-3', 'w-4', 'w-5', 'w-6', 'w-8', 'w-10'].map(width =>
          <ToolbarPair key={width} gapClassName={width}
            first={<span className="w-[72px] text-center">Edit</span>}
            second={<span className="w-[72px] text-center">Done</span>} />
        )}
        <Toolbar label="Glass controls" className="static text-[17px] text-black dark:text-white">
          <ToolbarPair gapClassName={`motion-safe:transition-[width] motion-safe:duration-300 ${expanded ? 'w-10' : 'w-0'}`}
            first={<button className="w-[72px]" onClick={() => setExpanded(!expanded)}>{expanded ? 'Join' : 'Split'}</button>}
            second={<button className="w-[72px]" onClick={() => setBackground((background + 1) % 3)}>{['Stripes', 'Cards', 'Plain'][background]}</button>} />
        </Toolbar>
      </div>
    </div>
  )
}
