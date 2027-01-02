import { drawIcon } from '@/components/glass-background'

// Both rows use the same untransformed link layout. The lens can cross a
// glyph halfway, exposing its regular and highlighted strokes simultaneously.
export function createTabInk(bar: HTMLElement, invalidate: () => void) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const range = document.createRange()
  let dirty = true
  function refresh() {
    dirty = true
    invalidate()
  }
  const observed = new Set<Element>()
  const resize = new ResizeObserver(refresh)
  const changes = new MutationObserver(records => {
    // Preview moves change the selected link and stroke weight, but both
    // variants are already in the texture. Never repaint for lens motion.
    if (records.some(({ target, type, attributeName }) => {
      if (type !== 'attributes' || !(target instanceof Element)) return true
      if (target.matches('[data-slot=tab-lens],[data-slot=tab-selection]')) return false
      if (attributeName === 'data-highlighted' || attributeName === 'aria-current' || attributeName === 'stroke-width') return false
      return !(attributeName === 'class' && target.matches('a'))
    })) refresh()
  })
  changes.observe(bar.querySelector('ul')!, { subtree: true, attributes: true, childList: true, characterData: true })
  for (let el: HTMLElement | null = bar; el; el = el.parentElement) {
    changes.observe(el, { attributeFilter: ['data-tint', 'style', 'class', 'dir', 'lang'] })
  }
  document.fonts.addEventListener('loadingdone', refresh)

  function paint(c: CanvasRenderingContext2D, box: DOMRect) {
    const items = Array.from(bar.querySelectorAll<HTMLElement>('[data-slot=tab-content]'))
    const selected = items.find(item => item.hasAttribute('data-highlighted'))
    const other = items.find(item => item !== selected)
    for (const item of observed) {
      if (!bar.contains(item)) {
        resize.unobserve(item)
        observed.delete(item)
      }
    }
    if (!selected || !other) return false
    const h = canvas.height / 2
    c.clearRect(0, 0, canvas.width, canvas.height)
    for (const item of items) {
      if (!observed.has(item)) {
        resize.observe(item)
        observed.add(item)
      }
      const icon = item.querySelector('svg')
      const text = item.lastChild
      if (!icon || !(text instanceof Text)) return false
      range.selectNodeContents(text)
      const lines = range.getClientRects()
      if (lines.length !== 1 || !lines[0].width) return false
      const line = lines[0]
      const style = getComputedStyle(item)
      for (let row = 0; row < 2; row++) {
        c.save()
        try {
          c.translate(0, row * h)
          c.scale(canvas.width / box.width, h / box.height)
          if (!drawIcon(c, icon, box, () => true, row ? 2.25 : 1.75)) return false
          c.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
          c.direction = style.direction === 'rtl' ? 'rtl' : 'ltr'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillText(text.data, line.x - box.x + line.width / 2, line.y - box.y + line.height / 2, line.width)
        } finally {
          c.restore()
        }
      }
    }
    c.save()
    c.globalCompositeOperation = 'source-in'
    // Clip each row so source-in cannot erase the other palette.
    for (const [i, item] of [other, selected].entries()) {
      c.save()
      c.beginPath()
      c.rect(0, i * h, canvas.width, h)
      c.clip()
      c.fillStyle = getComputedStyle(item).color
      c.fillRect(0, i * h, canvas.width, h)
      c.restore()
    }
    c.restore()
    return true
  }

  let ready = false
  return {
    refresh,
    update(box: DOMRect, density: number, upload: (canvas: HTMLCanvasElement) => void) {
      if (!ctx) return false
      const width = Math.round(box.width * density), height = Math.round(box.height * density)
      if (canvas.width !== width || canvas.height !== height * 2) {
        canvas.width = width
        canvas.height = height * 2
        dirty = true
      }
      if (dirty) {
        dirty = false
        ready = false
        try {
          if (paint(ctx, box)) {
            upload(canvas)
            ready = true
          }
        } catch {
          // Unsupported icon geometry or canvas access leaves HTML visible.
        }
      }
      return ready
    },
    dispose() {
      resize.disconnect()
      changes.disconnect()
      document.fonts.removeEventListener('loadingdone', refresh)
      canvas.width = canvas.height = 0
    },
  }
}
