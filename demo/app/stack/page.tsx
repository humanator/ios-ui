'use client'

import { useEffect, useState } from 'react'
import { NavigationStack } from '@/components/navigation-stack'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { PackingList } from '@demo/packing-list'

function Detail({ name, slow }: { name: string; slow: boolean }) {
  const [ready, setReady] = useState(!slow)
  useEffect(() => {
    if (ready) return
    const timer = setTimeout(() => setReady(true), 1200)
    return () => clearTimeout(timer)
  }, [ready])
  return (
    <div className="space-y-4 px-4">
      <h1 className="text-3xl font-bold">{name}</h1>
      {!ready ? <p role="status">Loading itinerary…</p> : <>
        <PackingList />
        <GroupedList>
          {Array.from({ length: 30 }, (_, i) => (
            <GroupedRow key={i} className="flex min-h-13 items-center px-5">Detail {i + 1}</GroupedRow>
          ))}
        </GroupedList>
      </>}
    </div>
  )
}

export default function StackPage() {
  const [rtl, setRtl] = useState(false)
  const [slow, setSlow] = useState(false)
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="-mx-4">
      <NavigationStack id="stops" className="h-[calc(100dvh-120px-env(safe-area-inset-top,0px))] desktop:h-[75dvh]"
        detail={name => <Detail name={name} slow={slow} />}>
        {push => (
          <div className="px-4">
            <h1 className="mt-12 text-3xl font-bold">Stops</h1>
            <div className="flex flex-wrap gap-4">
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={rtl} onChange={e => setRtl(e.target.checked)} />Right to left</label>
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={slow} onChange={e => setSlow(e.target.checked)} />Slow loading</label>
            </div>
            <GroupedList>
              {Array.from({ length: 40 }, (_, i) => (
                <GroupedRow key={i}>
                  <button type="button" className="flex min-h-13 w-full items-center justify-between px-5"
                    onClick={() => push(`Stop ${i + 1}`)}>
                    Stop {i + 1}<span aria-hidden="true" className="text-muted-foreground rtl:rotate-180">›</span>
                  </button>
                </GroupedRow>
              ))}
            </GroupedList>
          </div>
        )}
      </NavigationStack>
    </div>
  )
}
