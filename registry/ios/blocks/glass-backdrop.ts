import { corners, createBackgroundPainter } from '@/components/glass-background'
import { paintGlassText } from '@/components/glass-text'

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
  // Compare the ordered drawing inputs exactly, without reading pixels
  // back from the canvas. Keep only the last frame, local to this painter.
  const previous: (number | string)[] = []
  let cursor = 0, same = false, reusable = true
  function record(...values: (number | string)[]) {
    // Large paths can contain hundreds of points. Bound retained inputs
    // independently of the DOM budget and still draw the complete frame.
    if (!reusable || cursor + values.length > 32768) {
      reusable = false
      return
    }
    for (const value of values) {
      if (previous[cursor] !== value) same = false
      previous[cursor++] = value
    }
  }
  function fontsChanged() {
    previous.length = 0
    layoutChanged()
  }
  const backgrounds = createBackgroundPainter(invalidate, record)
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
  document.fonts.addEventListener('loadingdone', fontsChanged)
  document.fonts.addEventListener('loadingerror', fontsChanged)

  function paint(box: DOMRect, c: CanvasRenderingContext2D) {
    const margin = glassMargin
    const left = box.left - margin, top = box.top - margin
    const width = glassExtent(box.width), height = glassExtent(box.height)
    cursor = 0
    same = reusable = true
    record(left, top, width, height)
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
    let probes = 512
    function probe() {
      if (--probes >= 0) return true
      budget = -1
      return false
    }
    function visit(el: Element, r = el.getBoundingClientRect(), computed?: CSSStyleDeclaration) {
      if (r.height && !intersects(r)) return
      // Sorted siblings reserve their slot before descending. The root
      // and the ordered-list fast path enter here directly.
      if (!computed && !spend()) return
      const style = computed ?? getComputedStyle(el)
      if (style.display === 'none' || style.visibility !== 'visible' || style.opacity === '0') return
      if (el.matches('script,style,template,input,textarea,select,[contenteditable],[data-glass-ignore]')) return
      if (style.display !== 'contents' && (!r.height || !r.width)) return
      c.save()
      c.globalAlpha *= Number(style.opacity)
      const clip = style.overflow !== 'visible' && !!r.width && !!r.height
      const media = style.backgroundImage !== 'none' || el.matches('img,svg,video,canvas,iframe')
      if (r.width && r.height && (clip || media || style.backgroundColor !== 'rgba(0, 0, 0, 0)')) {
        record(clip ? 'clip' : 'box', r.x, r.y, r.width, r.height, c.globalAlpha, style.backgroundColor,
          style.borderRadius || [style.borderTopLeftRadius, style.borderTopRightRadius,
            style.borderBottomRightRadius, style.borderBottomLeftRadius].join('|'))
        c.beginPath()
        c.roundRect(r.left, r.top, r.width, r.height, corners(style, r.width, r.height))
        if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
          c.fillStyle = style.backgroundColor
          c.fill()
        }
        if (clip) c.clip()
        if (media) {
          c.save()
          c.clip()
          c.translate(r.x, r.y)
          let painted = false
          try {
            painted = !!backgrounds.paint(c, el, style, r, spend)
          } catch {
            // Unsupported canvas colours and malformed assets use live CSS.
          }
          record(painted ? 'painted' : 'clear')
          if (!painted) c.clearRect(0, 0, r.width, r.height)
          c.restore()
          if (!painted || el instanceof SVGSVGElement) {
            if (clip) record('endClip')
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
          if (clip) record('endClip')
          c.restore()
          return
        }
      }
      // Resolve sibling order before painting. Preserve source order for
      // ties, including text interleaved with inline elements.
      const flex = /flex|grid/.test(style.display)
      const children: { layer: number; z: number; order: number; paint: () => void }[] = []
      for (const node of el.childNodes) {
        if (node instanceof Element) {
          const rect = node.getBoundingClientRect()
          if (rect.height && !intersects(rect)) continue
          if (!spend()) break
          const child = getComputedStyle(node)
          const positioned = child.position !== 'static'
          const z = positioned || flex ? Number(child.zIndex) || 0 : 0
          const stacks = positioned || (flex && child.zIndex !== 'auto') || child.opacity !== '1' ||
            child.transform !== 'none' || child.filter !== 'none' || child.isolation === 'isolate' ||
            (child.backdropFilter || 'none') !== 'none'
          const layer = z < 0 ? 0 : z > 0 ? 3 : stacks ? 2 : 1
          children.push({ layer, z, order: flex ? Number(child.order) : 0, paint: () => visit(node, rect, child) })
        } else if (node instanceof Text && node.length < 4096 && node.data.trim()) {
          if (!spend()) break
          children.push({ layer: 1, z: 0, order: 0,
            paint: () => paintGlassText(c, node, style, range, intersects, probe, record) })
        }
      }
      if (children.length > 1) children.sort((a, b) => a.layer - b.layer || a.z - b.z || a.order - b.order)
      for (const child of children) {
        if (budget < 0) break
        child.paint()
      }
      if (clip) record('endClip')
      c.restore()
    }
    visit(root)
    c.restore()
    if (budget < 0) {
      previous.length = 0
      return null
    }
    const changed = !reusable || !same || cursor !== previous.length
    previous.length = reusable ? cursor : 0
    return { canvas, changed }
  }

  return {
    paint: (box: DOMRect) => paint(box, ctx),
    dispose() {
      previous.length = 0
      canvas.width = canvas.height = 0
      backgrounds.dispose()
      root.removeEventListener('load', invalidate, true)
      changes.disconnect()
      resize.disconnect()
      root.removeEventListener('glasschange', layoutChanged)
      document.fonts.removeEventListener('loadingdone', fontsChanged)
      document.fonts.removeEventListener('loadingerror', fontsChanged)
    },
  }
}
