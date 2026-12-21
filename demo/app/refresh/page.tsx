'use client'

import { useState } from 'react'
import { DemoPage } from '@demo/demo-page'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { PullToRefresh } from '@/components/ui/pull-to-refresh'

export default function RefreshPage() {
  const [count, setCount] = useState(0)
  const [fail, setFail] = useState(false)
  return (
    <DemoPage title="Stops">
      <PullToRefresh className="h-[55dvh]" onRefresh={async () => {
        await new Promise(resolve => setTimeout(resolve, 1200))
        if (fail) throw new Error('Offline')
        setCount(value => value + 1)
      }}>
        <GroupedList>
          {Array.from({ length: 50 }, (_, i) => (
            <GroupedRow key={i} className="flex min-h-13 items-center px-5">Stop {i + 1}</GroupedRow>
          ))}
        </GroupedList>
      </PullToRefresh>
      <p className="mt-3">Completed refreshes: {count}</p>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={fail} onChange={e => setFail(e.target.checked)} />Simulate a network error
      </label>
    </DemoPage>
  )
}
