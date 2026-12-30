import { corners, createBackgroundPainter } from '@/components/glass-background'

// Include neighbouring pixels for the blur kernel at the edge of the lens.
export const glassMargin = 16

// WebKit reports a translated 154px sheet as 153.99994 to 154.00006px.
// Ignore floating-point noise before rounding real fractional sizes up.
export function glassExtent(size: number) {
  return Math.ceil(size - 0.001) + glassMargin * 2
}

// Reconstruct only the strip behind the glass. No DOM copies, screenshots,
// cross-origin pixels or form values. Transparent pixels keep the CSS blur.
export function createGlassBackdrop(root: HTMLElement, invalidate: () => void) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx?.roundRect) return null
  const backgrounds = createBackgroundPainter(invalidate)
  // Responsive images can select a source after the first paint.
  root.addEventListener('load', invalidate, true)
  const range = document.createRange()
  // Prove the row order once per layout, then binary-search live bounds.
  // Grids, overlapping rows and reordered lists use the generic walker.
  let ordered = new WeakMap<Element, boolean>()
  function layoutChanged() {
    ordered = new WeakMap()
    invalidate()
  }
  const resize = new ResizeObserver(layoutChanged)
  resize.observe(root)
  const changes = new MutationObserver(records => {
    // Rendering a nested floating control must not invalidate its own source.
    if (records.some(({ target }) => !(target instanceof Element && target.matches('[data-slot="glass-surface"]')))) layoutChanged()
  })
  changes.observe(root, { subtree: true, childList: true, characterData: true, attributes: true })
  root.addEventListener('glasschange', layoutChanged)
  document.fonts.addEventListener('loadingdone', layoutChanged)

  function paint(box: DOMRect, c: CanvasRenderingContext2D) {
    const margin = glassMargin
    const left = box.left - margin, top = box.top - margin
    const width = glassExtent(box.width), height = glassExtent(box.height)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    c.clearRect(0, 0, width, height)
    c.save()
    c.translate(-left, -top)
    const intersects = (r: DOMRect) =>
      r.bottom > top && r.top < top + height && r.right > left && r.left < left + width

    // Bound work even in an unvirtualized feed. Fall back to the compositor
    // for the whole frame instead of leaving a partially painted strip.
    let budget = 600
    const spend = () => --budget >= 0
    function visit(el: Element) {
      const r = el.getBoundingClientRect()
      if (r.height && !intersects(r)) return
      if (!spend()) return
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility !== 'visible' || style.opacity === '0') return
      if (el.matches('script,style,template,input,textarea,select,[contenteditable],[data-glass-ignore]')) return
      if (style.display !== 'contents' && (!r.height || !r.width)) return
      c.save()
      c.globalAlpha *= Number(style.opacity)
      if (r.width && r.height) {
        c.beginPath()
        c.roundRect(r.left, r.top, r.width, r.height, corners(style, r.width, r.height))
        if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
          c.fillStyle = style.backgroundColor
          c.fill()
        }
        if (style.overflow !== 'visible') c.clip()
        if (style.backgroundImage !== 'none' || el.matches('img,svg,video,canvas,iframe')) {
          c.save()
          c.clip()
          c.translate(r.x, r.y)
          let painted = false
          try {
            painted = !!backgrounds.paint(c, el, style, r, spend)
          } catch {
            // Unsupported canvas colours and malformed assets use live CSS.
          }
          if (!painted) c.clearRect(0, 0, r.width, r.height)
          c.restore()
          if (!painted || el instanceof SVGSVGElement) {
            c.restore()
            return
          }
        }
      }
      if (el.children.length >= 48 && el.matches('ol,ul')) {
        const rows = el.children
        if (!ordered.has(el)) {
          resize.observe(el)
          let bottom = -Infinity
          ordered.set(el, Array.from(rows).every(row => {
            const bounds = row.getBoundingClientRect()
            if (!bounds.height || bounds.top < bottom) return false
            bottom = bounds.bottom
            return row.tagName === 'LI'
          }))
        }
        if (ordered.get(el)) {
          let lo = 0, hi = rows.length
          while (lo < hi) {
            const mid = (lo + hi) >>> 1
            if (rows[mid].getBoundingClientRect().bottom <= top) lo = mid + 1
            else hi = mid
          }
          for (let i = lo; i < rows.length && budget >= 0; i++) {
            if (rows[i].getBoundingClientRect().top >= top + height) break
            visit(rows[i])
          }
          c.restore()
          return
        }
      }
      for (const node of el.childNodes) {
        if (budget < 0) break
        if (node instanceof Element) visit(node)
        else if (node instanceof Text && node.length < 4096 && node.data.trim()) {
          if (!spend()) break
          range.selectNodeContents(node)
          const lines = range.getClientRects()
          c.fillStyle = style.color
          c.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
          c.textBaseline = 'middle'
          c.textAlign = 'left'
          for (const line of lines) {
            if (!intersects(line)) continue
            if (lines.length === 1) {
              c.fillText(node.data.trim().replace(/\s+/g, ' '), line.x, line.y + line.height / 2, line.width)
            } else {
              // At blur scale a low-opacity line approximates wrapped glyphs.
              c.save()
              c.globalAlpha *= 0.28
              c.fillRect(line.x, line.y + line.height * 0.25, line.width, line.height * 0.5)
              c.restore()
            }
          }
        }
      }
      c.restore()
    }
    visit(root)
    c.restore()
    return budget < 0 ? null : canvas
  }

  return {
    paint: (box: DOMRect) => paint(box, ctx),
    dispose() {
      canvas.width = canvas.height = 0
      backgrounds.dispose()
      root.removeEventListener('load', invalidate, true)
      changes.disconnect()
      resize.disconnect()
      root.removeEventListener('glasschange', layoutChanged)
      document.fonts.removeEventListener('loadingdone', layoutChanged)
    },
  }
}
