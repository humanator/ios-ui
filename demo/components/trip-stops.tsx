'use client'

import { useState } from 'react'
import { Copy01Icon, Delete02Icon, Folder01Icon, Share03Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ContextMenu, type ContextAction } from '@/components/ui/context-menu'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'

const all = ['Harbour ferry', 'Coastal walk', 'Gallery visit', 'Lunch at the pier']

/** The same rows, controls and actions as the native reference's `-context-menu` screen. */
export function TripStops() {
  const [stops, setStops] = useState(all)
  const [taps, setTaps] = useState(0)
  const [last, setLast] = useState('none')

  const actions = (name: string, remove?: () => void): (ContextAction | 'separator')[] => [
    { label: 'Copy', icon: Copy01Icon, run: () => setLast(`copy ${name}`) },
    { label: 'Share', icon: Share03Icon, run: () => setLast(`share ${name}`) },
    { label: 'Move', icon: Folder01Icon, disabled: true, run: () => setLast(`move ${name}`) },
    'separator',
    {
      label: 'Delete',
      icon: Delete02Icon,
      destructive: true,
      run: () => {
        setLast(`delete ${name}`)
        remove?.()
      },
    },
  ]

  return (
    <div data-testid="trip-stops" className="flex flex-col gap-3">
      <div className="flex justify-between">
        <ContextMenu label="More for trip" actions={actions('trip', () => setStops([]))}>
          <Button variant="secondary" size="sm" onClick={() => setTaps(taps + 1)}>Trip options</Button>
        </ContextMenu>
        <ContextMenu label="More for list" actions={actions('list')}>
          <Button variant="secondary" size="sm" onClick={() => setStops(all)}>Reset</Button>
        </ContextMenu>
      </div>
      <GroupedList>
        {stops.map((stop) => (
          <GroupedRow key={stop}>
            <ContextMenu label={`Actions for ${stop}`} actions={actions(stop, () => setStops((s) => s.filter((n) => n !== stop)))}>
              <button type="button" className="flex min-h-13 w-full items-center px-5 text-left text-[1.0625rem] active:bg-accent desktop:text-sm" onClick={() => setTaps(taps + 1)}>
                {stop}
              </button>
            </ContextMenu>
          </GroupedRow>
        ))}
      </GroupedList>
      <p role="status" className="px-5 text-[0.8125rem] text-muted-foreground">Taps {taps}, last action {last}</p>
    </div>
  )
}
