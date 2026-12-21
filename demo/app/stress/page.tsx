'use client'

import { memo, useEffect, useRef, useState } from 'react'
import { TabBar } from '@/components/tab-bar'
import { launchContext } from './launch'
import { tabs } from '@demo/demo-shell'

const stops = [
  ['Harbour ferry', 'Circular Quay', '#0066bd'],
  ['Coastal walk', 'South Head', '#08775f'],
  ['Gallery visit', 'The Rocks', '#8241ac'],
  ['Lunch by the water', 'Walsh Bay', '#b4480b'],
  ['Market stalls', 'George Street', '#b53351'],
  ['Train home', 'Central Station', '#454bb7'],
]

const Feed = memo(function Feed({ count }: { count: number }) {
  return (
    <ol className="space-y-2 pb-28">
      {Array.from({ length: count }, (_, i) => {
        const [title, place, color] = stops[i % stops.length]
        return (
          <li key={i} style={{ backgroundColor: color }} className="flex min-h-20 items-center gap-4 rounded-[20px] px-4 py-3 text-white">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 text-sm font-semibold tabular-nums">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-white/90">{place}</p>
            </div>
            <span className="text-sm font-medium tabular-nums">{9 + i % 12}:00</span>
          </li>
        )
      })}
    </ol>
  )
})

type Mode = 'CSS blur' | 'HTML glass'
type Result = { fps: number; p95: number; slow: number; cadence: number; budget: number; timing: number; reduced: number }
const modes: Mode[] = ['CSS blur', 'HTML glass']
const counts = [50, 200, 500, 1000]
type Pass = { mode: Mode; rows: number }
const duration = 6000
const warmup = 750

export default function StressPage() {
  const feed = useRef<HTMLDivElement>(null)
  const [count, setCount] = useState(200)
  const [run, setRun] = useState<Pass[]>([])
  const [report, setReport] = useState<(Pass & Result)[]>([])
  const [notes, setNotes] = useState('')
  const [quality, setQuality] = useState('')
  const [results, setResults] = useState<Partial<Record<Mode, Result>>>({})
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [reverse, setReverse] = useState(false)
  const pass = run[0]
  const active = pass?.mode
  const rows = pass?.rows ?? count
  const running = run.length > 0
  const glassResult = results['HTML glass']
  const summary = glassResult && [
    `Glass callbacks · ${glassResult.cadence.toFixed(1)} Hz warm-up`,
    `${glassResult.reduced.toFixed(1)}% reduced`,
    `${glassResult.budget.toFixed(1)}% node limit`,
    `${glassResult.timing.toFixed(1)}% timing fallback`,
  ].join(' · ')

  function exportResults() {
    const data = {
      date: new Date().toISOString(), notes,
      ...launchContext(
        (navigator as Navigator & { standalone?: boolean }).standalone,
        matchMedia('(display-mode: standalone)').matches,
      ),
      browser: navigator.userAgent, viewport: [innerWidth, innerHeight], pixelRatio: devicePixelRatio,
      warmup, duration, passes: report,
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'glass-results.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  useEffect(() => {
    if (!pass) return
    const { mode, rows } = pass
    const scroller = feed.current!
    const glass = document.querySelector<HTMLCanvasElement>('[data-slot=tab-glass]')!
    const samples: number[] = []
    const baseline: number[] = []
    let frame = 0, last = 0, start = 0, nextUpdate = 0, previous = 0
    let budget = 0, timing = 0, reduced = 0
    const distance = Math.min(4200, scroller.scrollHeight - scroller.clientHeight)
    scroller.scrollTop = 0
    function stop(reason: string) {
      setMessage(reason)
      setRun([])
    }
    function visibility() {
      if (document.hidden) stop('Paused by the browser. Start a fresh run.')
    }
    function tick(now: number) {
      if (!start) start = now
      const elapsed = now - start - warmup
      if (elapsed < 0) {
        if (previous && elapsed > -warmup + 150) baseline.push(now - previous)
        previous = now
      } else {
        if (mode === 'HTML glass' && (glass.hidden || !glass.dataset.backdrop)) {
          stop('HTML glass is unavailable. Use a touch device with WebGL2 and standard contrast and transparency.')
          return
        }
        if (last) {
          samples.push(now - last)
          if (mode === 'HTML glass') {
            if (glass.dataset.backdrop === 'budget') budget++
            else if (glass.dataset.backdrop === 'timing') timing++
            else if (glass.dataset.quality === 'reduced') reduced++
          }
        }
        last = now
        // Same distance and velocity at every density, independent of frame rate.
        scroller.scrollTop = distance * (1 - Math.cos(Math.min(1, elapsed / duration) * Math.PI * 2)) / 2
        if (elapsed >= nextUpdate) {
          setProgress(Math.min(100, Math.floor(elapsed / duration * 100)))
          setQuality(mode === 'CSS blur' ? 'CSS only' :
            glass.dataset.backdrop === 'budget' ? 'Node limit' :
            glass.dataset.backdrop === 'timing' ? 'Timing fallback' :
            glass.dataset.quality === 'reduced' ? 'Reduced sampling' : 'Full quality')
          nextUpdate = elapsed + 200
        }
        if (elapsed >= duration) {
          if (!samples.length || !baseline.length) return stop('No frames recorded. Please retry.')
          samples.sort((a, b) => a - b)
          const result = {
            fps: 1000 * samples.length / samples.reduce((sum, n) => sum + n, 0),
            p95: samples[Math.ceil(samples.length * 0.95) - 1],
            slow: samples.filter(ms => ms > 25).length,
            cadence: 1000 * baseline.length / baseline.reduce((sum, n) => sum + n, 0),
            budget: 100 * budget / samples.length,
            timing: 100 * timing / samples.length,
            reduced: 100 * reduced / samples.length,
          }
          setResults(previous => run[1] && run[1].rows !== rows ? {} : { ...previous, [mode]: result })
          setReport(previous => [...previous, { mode, rows, ...result }])
          setCount(rows)
          setQuality('')
          setProgress(0)
          setRun(previous => previous.slice(1))
          return
        }
      }
      frame = requestAnimationFrame(tick)
    }
    document.addEventListener('visibilitychange', visibility)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [pass, run])

  function toggle(all = false) {
    setMessage('')
    setProgress(0)
    if (running) {
      setRun([])
      return
    }
    if (document.querySelector<HTMLCanvasElement>('[data-slot=tab-glass]')?.hidden) {
      setMessage('Use a touch device with WebGL2 and standard contrast and transparency to compare both modes.')
      return
    }
    setResults({})
    setReport([])
    setQuality('')
    const order = reverse ? [...modes].reverse() : modes
    setRun((all ? counts : [count]).flatMap(rows =>
      (all ? [...order, ...order.slice().reverse()] : order).map(mode => ({ mode, rows }))
    ))
    setReverse(!reverse)
  }

  return (
    <>
      <TabBar tabs={tabs} current="/lists" glassSource={active === 'CSS blur' ? false : 'stress-feed'} />
      <main className="mx-auto flex h-dvh w-full max-w-xl flex-col px-4 pt-[calc(env(safe-area-inset-top,0px)+12px)] desktop:pt-20">
        <section className="max-h-[65dvh] shrink-0 overflow-auto pb-3">
          <h1 className="text-[1.75rem] font-bold tracking-tight">Glass stress test</h1>
          <p className="mt-1 text-sm text-foreground/80">Two 6-second scrolls. Lower frame times are better.</p>
          <div role="group" aria-label="List size" className="my-3 flex rounded-xl bg-muted p-1">
            {counts.map(n => (
              <button key={n} aria-pressed={rows === n} disabled={running}
                className="min-h-10 flex-1 rounded-[9px] text-sm font-medium tabular-nums aria-pressed:bg-card aria-pressed:shadow-sm"
                onClick={() => { setCount(n); setReport([]); setResults({}); setMessage(''); feed.current!.scrollTop = 0 }}>
                {n} rows
              </button>
            ))}
          </div>
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="text-xs text-foreground/80">
              <tr><th className="text-left">Renderer</th><th>FPS</th><th>p95 ms</th><th>&gt;25 ms</th></tr>
            </thead>
            <tbody>{modes.map(mode => {
              const result = results[mode]
              return (
                <tr key={mode} className="h-9 border-b border-border">
                  <th className="text-left font-medium">{mode === 'HTML glass' && result && result.budget + result.timing >= 100 ? 'Fallback' : mode}</th>
                  <td>{result?.fps.toFixed(1) ?? '—'}</td>
                  <td>{result?.p95.toFixed(1) ?? '—'}</td>
                  <td>{result?.slow ?? '—'}</td>
                </tr>
              )
            })}</tbody>
          </table>
          <button onClick={() => toggle()} className="mt-3 min-h-12 w-full rounded-full bg-primary px-4 font-semibold text-primary-foreground">
            {running ? `Stop · ${active} ${progress}%` : 'Compare both'}
          </button>
          <div role="status" className="mt-2 min-h-8 text-xs text-foreground/80">
            {message || (running ? `${quality || 'Warming up'} · ${run.length} passes remaining. Keep this page visible.` :
              summary ||
              'p95 is the time 95% of frames stayed under. The last column counts slow frames.')}
          </div>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer py-2 font-medium">Device test and export</summary>
            <p>Both orders at all four sizes take about 2 minutes. Callback cadence does not measure display refresh.</p>
            <label className="mt-2 block">Device, OS, Low Power Mode and Limit Frame Rate
              <input className="mt-1 w-full rounded-lg bg-card p-2 text-base" value={notes} disabled={running}
                placeholder="14 Pro, iOS 27.2, both off" onChange={e => setNotes(e.target.value)} />
            </label>
            <button disabled={running} className="mr-4 py-3 font-semibold underline" onClick={() => toggle(true)}>Run all 16 passes</button>
            <button disabled={!report.length || running} className="py-3 font-semibold underline disabled:opacity-50" onClick={exportResults}>Export JSON</button>
            <a className="block py-3 underline" href="./refresh/">Compare main-thread and worker draws</a>
            <a className="block py-3 underline" href="./haptics/">Test optional haptic feedback</a>
          </details>
        </section>
        <div id="stress-feed" ref={feed} aria-label="Test itinerary" role="region" tabIndex={0}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]" inert={running}>
          <Feed count={rows} />
        </div>
      </main>
    </>
  )
}
