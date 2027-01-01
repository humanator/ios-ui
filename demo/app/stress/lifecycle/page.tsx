'use client'

import { Activity, useState } from 'react'
import { AppHeader } from '@/components/app-header'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

export default function LifecyclePage() {
  const [tab, setTab] = useState(0)
  const [disabled, setDisabled] = useState(false)
  return (
    <>
      {['One', 'Two', 'Three'].map((title, index) => (
        <Activity key={title} mode={tab === index ? 'visible' : 'hidden'}>
          <main className="min-h-[200vh] px-4">
            <AppHeader title={title} subtitle={index === 1 ? 'Subtitle' : undefined} />
          </main>
        </Activity>
      ))}
      <div className="fixed inset-x-4 bottom-10 flex flex-wrap gap-4">
        {[0, 1, 2].map(index => <button key={index} onClick={() => setTab(index)}>Tab {index}</button>)}
        <Switch aria-label="Preview" disabled={disabled} />
        <button onClick={() => setDisabled(!disabled)}>Disable</button>
        {[undefined, <span key="custom">Custom icon</span>, null].map((icon, index) => (
          <Dialog key={index}>
            <DialogTrigger>Alert {index}</DialogTrigger>
            <DialogContent desktopIcon={icon}><DialogTitle>Alert</DialogTitle></DialogContent>
          </Dialog>
        ))}
      </div>
    </>
  )
}
