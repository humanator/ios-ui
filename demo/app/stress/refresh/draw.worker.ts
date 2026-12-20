import { createScene, duration, summarize } from './scene'

let scene: ReturnType<typeof createScene>
let position: number | null = null
const times: number[] = []

self.onmessage = ({ data }) => {
  if (data.canvas) {
    scene = createScene(data.canvas, data.dark)
    scene.draw(0, null, 0)
    self.postMessage({ ready: true })
  } else if ('position' in data) {
    position = data.position
  } else {
    const start = data.start - performance.timeOrigin
    const period = 1000 / 120
    let slot = 0
    function tick() {
      const now = performance.now()
      if (now - start >= duration) {
        scene.dispose()
        self.postMessage({ result: summarize(times) })
        return
      }
      const current = Math.floor((now - start) * 120 / 1000)
      if (current >= slot) {
        scene.draw(now - start, position, times.length)
        times.push(now)
        // Skip missed deadlines rather than submitting a burst of stale frames.
        slot = current + 1
      }
      setTimeout(tick, Math.max(1, Math.ceil(start + slot * period - performance.now())))
    }
    tick()
  }
}
