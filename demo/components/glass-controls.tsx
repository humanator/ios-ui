'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { SegmentedControl } from '@/components/ui/segmented-control'

export function GlassControls() {
  const [volume, setVolume] = useState(40)
  const [view, setView] = useState('Week')
  return (
    <div className="flex flex-col gap-2 rounded-group bg-card px-5 py-3 text-[1.0625rem]">
      <label className="flex items-center justify-between gap-3">Notifications<Switch name="notifications" defaultChecked /></label>
      <label className="flex items-center justify-between gap-3">Silent mode<Switch name="silent" /></label>
      <label className="flex items-center justify-between gap-3">Disabled<Switch disabled defaultChecked /></label>
      <label className="mt-2">Volume<span className="float-end tabular-nums text-muted-foreground">{volume}%</span>
        <Slider aria-label="Volume" name="volume" value={volume} onValueChange={setVolume} />
      </label>
      <SegmentedControl aria-label="View" name="view" value={view} onValueChange={setView}
        options={['Day', 'Week', 'Month'].map(label => ({ label, value: label }))} />
    </div>
  )
}
