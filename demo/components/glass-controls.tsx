'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Stepper } from '@/components/ui/stepper'

export function GlassControls() {
  const [volume, setVolume] = useState(40)
  const [temperature, setTemperature] = useState(20)
  const [copies, setCopies] = useState(2)
  const [bags, setBags] = useState(2)
  const [view, setView] = useState('Week')
  return (
    <div className="flex flex-col gap-2 rounded-group bg-card px-5 py-3 text-[1.0625rem]">
      <label className="flex items-center justify-between gap-3">Notifications<Switch name="notifications" defaultChecked /></label>
      <label className="flex items-center justify-between gap-3">Silent mode<Switch name="silent" /></label>
      <label className="flex items-center justify-between gap-3">Disabled<Switch disabled defaultChecked /></label>
      <label className="mt-2">Volume<span className="float-end tabular-nums text-muted-foreground">{volume}%</span>
        <Slider aria-label="Volume" aria-valuetext={`${volume}%`} name="volume" value={volume} onValueChange={setVolume} />
      </label>
      <label>Temperature<span className="float-end tabular-nums text-muted-foreground">{temperature}°</span>
        <Slider aria-label="Temperature" aria-valuetext={`${temperature} degrees`} name="temperature" min={16} max={28} step={2} ticks
          value={temperature} onValueChange={setTemperature} />
      </label>
      <label>Disabled slider<Slider aria-label="Disabled slider" disabled defaultValue={40} /></label>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="copies">Copies: <span className="tabular-nums">{copies}</span></label>
        <Stepper id="copies" decrementLabel="Copies, Decrement" incrementLabel="Copies, Increment" name="copies" max={1000} value={copies} onValueChange={setCopies} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="bags">Bags: <span className="tabular-nums">{bags}</span></label>
        <Stepper id="bags" decrementLabel="Bags, Decrement" incrementLabel="Bags, Increment" name="bags" max={5} value={bags} onValueChange={setBags} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="disabled-stepper">Disabled stepper</label>
        <Stepper id="disabled-stepper" disabled defaultValue={2} />
      </div>
      <SegmentedControl aria-label="View" name="view" value={view} onValueChange={setView}
        options={['Day', 'Week', 'Month'].map(label => ({ label, value: label }))} />
    </div>
  )
}
