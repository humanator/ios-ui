'use client'

import { useEffect, useRef, useState } from 'react'
import { createScene, duration, summarize, type Sample } from './scene'
import { launchContext } from '../launch'

type Result = { main: Sample; worker: Sample | null; moves: number; inputHz: number | null }

export default function RefreshPage() {
  const stage = useRef<HTMLDivElement>(null)
  const stop = useRef<(() => void) | null>(null)
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  useEffect(() => () => stop.current?.(), [])

  function start() {
    if (stop.current) return
    const host = stage.current!
    const [main, secondary] = Array.from(host.querySelectorAll('[data-stage]'), container => {
      // A transferred placeholder cannot be reused as a regular canvas.
      const canvas = document.createElement('canvas')
      canvas.width = 720
      canvas.height = 124
      canvas.className = 'block size-full'
      container.replaceChildren(canvas)
      return canvas
    })
    const dark = matchMedia('(prefers-color-scheme: dark)').matches
    setResult(null)
    let scene: ReturnType<typeof createScene>
    try {
      scene = createScene(main, dark)
      scene.draw(0, null, 0)
    } catch {
      setMessage('WebGL2 unavailable. The standard CSS blur remains available in the demo.')
      return
    }
    setRunning(true)
    setMessage('Preparing both renderers…')
    let worker: Worker | null = null
    let frame = 0, timer = 0, begin = 0
    let mainResult: Sample | null = null, workerResult: Sample | null = null
    const draws: number[] = [], moves: number[] = []
    let position: number | null = null
    function capture(event: PointerEvent) {
      if (event.isPrimary && host.hasPointerCapture(event.pointerId) === false && event.isTrusted) {
        host.setPointerCapture(event.pointerId)
      }
    }
    function input(event: PointerEvent) {
      if (!event.isPrimary || !event.buttons) return
      const bounds = main.getBoundingClientRect()
      position = Math.max(0, Math.min(1, ((event.clientX - bounds.left) / bounds.width * 360 - 51) / 258))
      if (performance.now() >= begin && begin) moves.push(performance.now())
      worker?.postMessage({ position })
    }
    function release() {
      position = null
      worker?.postMessage({ position })
    }
    function terminateWorker() {
      if (!worker) return
      worker.onmessage = worker.onerror = null
      worker.terminate()
      worker = null
    }
    function cleanup() {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      terminateWorker()
      scene.dispose()
      document.removeEventListener('visibilitychange', visibility)
      host.removeEventListener('pointerdown', capture)
      host.removeEventListener('pointermove', input)
      host.removeEventListener('pointerup', release)
      host.removeEventListener('pointercancel', release)
      stop.current = null
    }
    function finish(reason: string) {
      cleanup()
      setRunning(false)
      setMessage(reason)
    }
    function visibility() {
      if (document.hidden) finish('Page hidden. Run again in the foreground.')
    }
    function collect() {
      if (!mainResult || (worker && !workerResult)) return
      setResult({ main: mainResult, worker: workerResult, moves: moves.length,
        inputHz: moves.length > 1 ? summarize(moves).hz : null })
      finish(workerResult ? 'Complete' : 'Worker unavailable. Main thread only.')
    }
    function tick() {
      const now = performance.now()
      if (now - begin >= duration) {
        mainResult = summarize(draws)
        collect()
        return
      }
      if (now >= begin) {
        try { scene.draw(now - begin, position, draws.length) }
        catch { finish('WebGL interrupted. Please retry.'); return }
        draws.push(now)
      }
      frame = requestAnimationFrame(tick)
    }
    function run() {
      window.clearTimeout(timer)
      begin = performance.now() + 100
      setMessage(worker ? 'Drag across either bar for six seconds.' : 'Worker unavailable. Running main thread only.')
      worker?.postMessage({ start: performance.timeOrigin + begin })
      frame = requestAnimationFrame(tick)
      timer = window.setTimeout(fallback, duration + 1500)
    }
    function fallback() {
      terminateWorker()
      if (!begin) run()
      else collect()
    }
    stop.current = cleanup
    document.addEventListener('visibilitychange', visibility)
    host.addEventListener('pointerdown', capture)
    host.addEventListener('pointermove', input)
    host.addEventListener('pointerup', release)
    host.addEventListener('pointercancel', release)
    try {
      worker = new Worker(new URL('./draw.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => {
        if (data.ready) run()
        else { workerResult = data.result; collect() }
      }
      worker.onerror = event => { event.preventDefault(); fallback() }
      const canvas = secondary.transferControlToOffscreen()
      worker.postMessage({ canvas, dark }, [canvas])
      timer = window.setTimeout(fallback, 4000)
    } catch { fallback() }
  }

  function download() {
    const data = {
      ...launchContext((navigator as Navigator & { standalone?: boolean }).standalone,
        matchMedia('(display-mode: standalone)').matches),
      date: new Date().toISOString(), browser: navigator.userAgent, duration,
      workerTargetHz: 120, presentedHz: null, ...result,
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = 'glass-refresh.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }

  return (
    <main className="mx-auto max-w-xl px-5 pt-[calc(env(safe-area-inset-top,0px)+18px)] pb-16">
      <a className="text-sm underline" href="../">Glass stress test</a>
      <h1 className="mt-5 text-3xl font-bold">Refresh experiment</h1>
      <p className="mt-2 text-sm">Both bars run the same tab shader over fixed stripes. Drag to steer both lenses or let them sweep automatically.</p>
      <div className="my-5 touch-none select-none" ref={stage}>
        {(['main', 'worker'] as const).map(key => {
          const stats = result?.[key]
          return <section key={key} className="my-4">
            <h2 className="font-semibold">{key === 'main' ? 'Main thread · animation frames' : 'OffscreenCanvas · 120 Hz target'}</h2>
            <div data-stage aria-hidden className="my-2 aspect-[360/62] overflow-hidden rounded-full bg-muted" />
            {stats && <p className="text-sm tabular-nums">{stats.hz.toFixed(1)} draws/s · {stats.p95.toFixed(1)} ms p95 · {stats.slow} over 25 ms</p>}
          </section>
        })}
      </div>
      <button className="min-h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground"
        onClick={() => {
          if (!running) start()
          else { stop.current?.(); setRunning(false); setMessage('Stopped') }
        }}>{running ? 'Stop' : 'Run 6-second test'}</button>
      <p className="mt-3 text-sm" role="status">{message}</p>
      {result && <>
        <p className="text-sm">{result.moves} pointer moves{result.inputHz !== null && ` · ${result.inputHz.toFixed(1)} events/s across the gesture window`}</p>
        <button className="min-h-11 font-semibold underline" onClick={download}>Export JSON</button>
      </>}
      <p className="mt-3 text-sm text-foreground/80">Draw calls do not measure displayed frames. Film both bars at 240 fps with another camera. Count changes in the four centre squares over one second of real time.</p>
    </main>
  )
}
