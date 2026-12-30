import { spring } from '@/components/glass-lens'

export function rubberBand(x: number, left: number, right: number) {
  const edge = Math.max(left, Math.min(x, right))
  const excess = x - edge
  return edge + excess / (3 + Math.abs(excess) / 14)
}

// Fitted to 170pt pulls over 2s, 600ms and 280ms. Slow tracking keeps
// the lifted outline nearly round at the ends. Faster pulls flatten it.
export function tabDeformation(velocity: number) {
  const speed = Math.abs(velocity) / 520
  return speed * speed / (1 + speed * speed)
}

export function createTabLens(nav: HTMLElement, lens: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Sample the untransformed link boxes once. Only their contents move.
  let items: { content: HTMLElement; center: number; zoom: number }[] = []
  let radius = 0
  function clearZoom() {
    for (const { content } of items) content.style.removeProperty('transform')
    items = []
  }
  let frame = 0, last = 0, origin = 0, anchor = 0, down = 0
  let x = 0, velocity = 0, target = 0, lift = 0, liftVelocity = 0
  let previous = 0, time = 0, speed = 0, stretch = 0
  let tapUntil = 0
  let phase: 'idle' | 'press' | 'drag' | 'settle' = 'idle'

  function hide() {
    cancelAnimationFrame(frame)
    frame = 0
    phase = 'idle'
    clearZoom()
    lens.hidden = true
    lens.style.removeProperty('--lift')
    lift = liftVelocity = velocity = stretch = speed = 0
  }

  function tick(now: number) {
    frame = 0
    const dt = Math.max(0, (now - last) / 1000)
    last = now
    const held = phase !== 'settle'
    const next = tapUntil ? spring(x, velocity, target, dt, 16, 12) : spring(x, velocity, target, dt)
    x = next.x
    velocity = next.v
    // A quick tap stays raised through travel. Split frames that straddle
    // the start of the descent, including delayed frames during navigation.
    const up = held ? dt : Math.min(dt, Math.max(0, dt + (tapUntil - now) / 1000))
    let height = spring(lift, liftVelocity, 1, up)
    if (up < dt) height = tapUntil
      ? spring(height.x, height.v, 0, dt - up, 18, 11)
      : spring(height.x, height.v, 0, dt - up)
    lift = Math.max(0, height.x)
    liftVelocity = height.v
    const load = phase === 'drag' ? tabDeformation(velocity) : 0
    const response = load > stretch ? 36 : 16
    stretch += (load - stretch) * (1 - Math.exp(-dt * response))
    if (!held && now >= tapUntil && lift < 0.002 && Math.abs(x - target) < 0.1 && Math.abs(velocity) < 3) {
      hide()
      return
    }
    const widthScale = 1 + lift * (0.23 + stretch * 0.20)
    lens.style.transform = `translateX(${x - origin}px) translateX(-50%) scale(${widthScale}, ${1 + lift * (1 / 3 - stretch * 0.26)})`
    lens.style.setProperty('--lift', String(Math.min(1, lift)))
    lens.hidden = false
    const reach = radius * widthScale
    for (const { content, center, zoom } of items) {
      const distance = Math.min(1, Math.abs(center - x) / reach)
      const influence = 1 - distance * distance * (3 - 2 * distance)
      const scale = 1 + zoom * influence * lift
      content.style.transform = scale > 1.001 ? `scale(${scale.toFixed(3)})` : ''
    }
    if (Math.abs(x - target) > 0.02 || Math.abs(velocity) > 0.5 ||
        Math.abs(lift - Number(held)) > 0.001 || stretch > 0.001 || !held) {
      frame = requestAnimationFrame(tick)
    }
  }

  function wake() {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function press(clientX: number, center: number) {
    const pill = nav.querySelector('[data-slot=tab-selection]')
    if (!pill || reduced.matches) return
    const rect = pill.getBoundingClientRect()
    if (!rect.width) return
    clearZoom()
    radius = rect.width / 2
    if (!nav.querySelector<HTMLCanvasElement>('[data-slot=tab-glass]')?.hidden) {
      items = Array.from(nav.querySelectorAll<HTMLElement>('[data-slot=tab-content]'), content => {
        const link = content.parentElement!.getBoundingClientRect()
        // Leave room for the enlarged text and neighbouring labels.
        const zoom = Math.max(0, Math.min(0.18, (link.width - 14) / content.offsetWidth - 1, 57 / content.offsetHeight - 1))
        return { content, center: link.left + link.width / 2, zoom }
      })
    }
    origin = lens.parentElement!.getBoundingClientRect().left
    if (phase === 'idle') x = rect.left + rect.width / 2
    const regrab = phase === 'settle' && Math.abs(clientX - x) < rect.width / 2
    anchor = target = regrab ? x : center
    down = previous = clientX
    time = performance.now()
    speed = 0
    tapUntil = !regrab && Math.abs(target - x) > radius ? time + 195 : 0
    phase = 'press'

    cancelAnimationFrame(frame)
    last = performance.now()
    tick(last)
  }

  function move(clientX: number, left: number, right: number) {
    if (phase !== 'press' && phase !== 'drag') return
    const delta = clientX - down
    if (phase === 'press' && Math.abs(delta) < 3) return
    tapUntil = 0
    phase = 'drag'
    const now = performance.now()
    const elapsed = Math.max(4, now - time)
    speed = Math.max(-1800, Math.min(1800, (clientX - previous) * 1000 / elapsed))
    time = now
    previous = clientX
    target = rubberBand(anchor + delta, left, right)
    wake()
  }

  function release(center: number | undefined, cancelled = false) {
    if (phase === 'idle') return
    if (center === undefined || reduced.matches) return hide()
    if (!cancelled && phase === 'drag' && performance.now() - time < 60) {
      velocity = velocity * 0.7 + speed * 0.3
    }
    if (cancelled || center !== target) tapUntil = 0
    phase = 'settle'
    target = center
    wake()
  }

  reduced.addEventListener('change', hide)
  window.addEventListener('resize', hide)
  function dispose() {
    hide()
    reduced.removeEventListener('change', hide)
    window.removeEventListener('resize', hide)
  }
  return { press, move, release, dispose }
}
