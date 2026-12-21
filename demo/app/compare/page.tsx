'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { stills } from './stills'

const select = 'block mt-1 w-full rounded-xl bg-card px-3 min-h-11 text-foreground'
const note = 'text-sm text-muted-foreground'
const duration = 800

function Motion({ appearance }: { appearance: string }) {
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setTime(t => Math.min(duration, t + 50)), 50)
    return () => clearInterval(timer)
  }, [playing])
  useEffect(() => {
    if (time === duration) setPlaying(false)
  }, [time])

  return (
    <>
      <div className="grid gap-5 min-[840px]:grid-cols-2">
        {['native', 'safari'].map(source => (
          <figure key={source}>
            <figcaption className="mb-3 font-semibold">{source === 'native' ? 'Native' : 'Safari'}</figcaption>
            <div role="img" aria-label={`${source} tab bar at ${time} milliseconds`}
              className="w-[360px] max-w-full aspect-[360/62] bg-no-repeat"
              style={{ backgroundImage: `url(/ios-ui/comparison/${appearance}-${source}.webp)`,
                backgroundSize: '100% auto', backgroundPosition: `center ${time / duration * 100}%` }} />
          </figure>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button className="min-h-11 w-20 rounded-full bg-card text-primary font-medium" onClick={() => {
          if (time === duration) setTime(0)
          setPlaying(!playing)
        }}>{playing ? 'Pause' : time === duration ? 'Replay' : 'Play'}</button>
        <input className="min-w-0 flex-1" type="range" aria-label="Motion time" aria-valuetext={`${time} milliseconds`}
          value={time} step={50} max={duration} onChange={e => { setPlaying(false); setTime(+e.target.value) }} />
        <span className="w-16 text-right tabular-nums">{time} ms</span>
      </div>
      <p className={note}>iPhone 17 Simulator · iOS 27.3 · 50 ms samples from first visible change. The final frame holds after recording ends.</p>
    </>
  )
}

export default function Compare() {
  const [component, setComponent] = useState('tabs')
  const [appearance, setAppearance] = useState('light')
  const [motion, setMotion] = useState(false)
  const [live, setLive] = useState(false)
  const [large, setLarge] = useState(false)
  const city = component === 'city'
  const width = city ? 370 : 360
  const pairedLive = live && !large && !motion
  const preview = (
    <iframe title="Interactive control" className="max-w-full border-0" width={city ? 370 : 402} height={large ? 128 : 104}
          style={{ colorScheme: appearance }} key={`${component}-${large}-${appearance}`}
          src={`/ios-ui/compare/live/?component=${component}${large ? '&large' : ''}`} />
  )

  return (
    <main className="mx-auto max-w-[840px] space-y-7 px-4 py-8">
      <Link href="/theme" className="text-primary">‹ Theme</Link>
      <h1 className="mt-5 text-3xl font-bold tracking-tight">Native and web</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <label>Component<select className={select} value={component} onChange={e => { setComponent(e.target.value); setMotion(false) }}>
          <option value="tabs">Tab bar</option><option value="city">City field</option>
        </select></label>
        <label>State<select className={select} value={motion ? 'motion' : 'still'} onChange={e => setMotion(e.target.value === 'motion')}>
          <option value="still">{city ? 'Empty' : 'Forms selected'}</option>
          {!city && <option value="motion">Forms to Lists</option>}
        </select></label>
        <label>Appearance<select className={select} value={appearance} onChange={e => setAppearance(e.target.value)}>
          <option value="light">Light</option><option value="dark">Dark</option>
        </select></label>
        <label>Text size<select className={select} value={large ? 'large' : 'standard'} onChange={e => setLarge(e.target.value === 'large')}>
          <option value="standard">Default</option><option value="large">125% preview</option>
        </select></label>
      </div>
      <section aria-label="Reference captures" className="space-y-5 border-y border-border py-6">
        {!motion && !large && (
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={live} onChange={e => setLive(e.target.checked)} />
            Compare with live control
          </label>
        )}
        {large ? <p role="status">No paired captures at 125%. Only the live preview is available.</p>
          : motion ? <Motion key={appearance} appearance={appearance} /> : <>
            <div className="grid gap-5 min-[840px]:grid-cols-2">
              {['native', 'safari'].map(source => (
                pairedLive && source === 'safari' ? (
                  <figure key="live">
                    <figcaption className="mb-3 font-semibold">Live web · current browser</figcaption>
                    <div className={city ? '-mt-4' : '-mt-[21px] -mx-4 min-[840px]:-mx-[21px]'}>{preview}</div>
                  </figure>
                ) : <figure key={source}>
                  <figcaption className="mb-3 font-semibold">{source === 'native' ? 'Native' : 'Safari'}</figcaption>
                  <img src={stills[`${appearance}-${source}-${component}`]} width={width} height={city ? 52 : 62}
                    alt={`${appearance} ${city ? 'empty City field' : 'tab bar with Forms selected'}`} />
                </figure>
              ))}
            </div>
            <p className={note}>Reviewed captures · iPhone 17 Simulator · iOS 27.2 · 3× pixels displayed at point size where space permits.</p>
          </>}
      </section>
      <section>
        {!pairedLive && <>
        <h2 className="text-xl font-semibold">Live web control</h2>
        {preview}
        </>}
        <p className={note}>Try {city ? 'typing a city' : 'switching tabs'}. The preview uses your browser’s pointer layout and system preferences. Recordings use standard contrast and motion.</p>
      </section>
      <a className="inline-block text-primary underline" href="https://github.com/humanator/ios-ui/blob/main/reference/README.md#paired-visual-and-motion-checks">Reference procedure</a>
    </main>
  )
}
