'use client'

import { useEffect, useState } from 'react'
import { launchContext } from '../launch'

function capabilities() {
  return {
    ...launchContext((navigator as Navigator & { standalone?: boolean }).standalone,
      matchMedia('(display-mode: standalone)').matches),
    browser: navigator.userAgent,
    appearance: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    vibrationAPI: typeof navigator.vibrate === 'function',
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}

function pulse(enabled: boolean, duration: number) {
  if (!enabled) return 'Off'
  if (typeof navigator.vibrate !== 'function') return 'Unavailable'
  if (document.hidden || navigator.userActivation?.isActive === false) return 'No active gesture'
  try {
    return navigator.vibrate(duration) ? 'Request accepted' : 'Request declined'
  } catch {
    return 'Request blocked'
  }
}

type Sample = { action: string; active: boolean | null; result: string; time: string }

export default function Haptics() {
  const [device, setDevice] = useState<ReturnType<typeof capabilities>>()
  const [enabled, setEnabled] = useState(false)
  const [selected, setSelected] = useState('Train')
  const [count, setCount] = useState(0)
  const [samples, setSamples] = useState<Sample[]>([])
  const [notes, setNotes] = useState('')

  useEffect(() => { setDevice(capabilities()) }, [])

  function record(action: string, duration: number) {
    const sample = {
      action, active: navigator.userActivation?.isActive ?? null,
      result: pulse(enabled, duration), time: new Date().toISOString(),
    }
    setDevice(capabilities())
    setSamples(previous => [sample, ...previous].slice(0, 20))
  }

  function download() {
    const data = JSON.stringify({ device: capabilities(), samples, notes }, null, 2)
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'feedback.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  return (
    <main className="mx-auto max-w-lg space-y-6 px-4 py-10">
      <a href="../" className="text-primary">‹ Device tests</a>
      <h1 className="mt-6 text-3xl font-bold">Haptic feedback</h1>
      <p>{device && `${device.context === 'standalone' ? 'Standalone' : 'Browser'} · Vibration API ${device.vibrationAPI ? 'available' : 'unavailable'}`}</p>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />
        Request vibration on this page
      </label>
      <fieldset>
        <legend className="mb-2 font-semibold">Travel by</legend>
        <div className="flex rounded-full bg-secondary p-1">
          {['Train', 'Bus'].map(mode => (
            <button key={mode} aria-pressed={selected === mode} className="min-h-11 flex-1 rounded-full aria-pressed:bg-card"
              onClick={() => {
                if (selected === mode) return
                setSelected(mode)
                record(`Select ${mode}`, 10)
              }}>{mode}</button>
          ))}
        </div>
      </fieldset>
      <button className="min-h-11 w-full rounded-full bg-card font-semibold text-primary" onClick={() => {
        setCount(value => value + 1)
        record('Save trip', 20)
      }}>Save trip</button>
      <p role="status">Saved {count} · {samples[0]?.result ?? 'No requests yet'}</p>
      <p className="text-sm text-muted-foreground">Changing selection requests 10 ms. Saving requests 20 ms. A browser can accept a request without producing a physical pulse.</p>
      <label className="block">Device, OS, settings and what you felt
        <textarea className="mt-2 block w-full rounded-xl bg-card p-3" value={notes} onChange={e => setNotes(e.target.value)} />
      </label>
      <button className="min-h-11 text-primary" onClick={download}>Export last 20 actions</button>
    </main>
  )
}
