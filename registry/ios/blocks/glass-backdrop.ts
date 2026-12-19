// Include neighbouring pixels for the blur kernel at the edge of the lens.
export const glassMargin = 16

// Reconstruct only the strip behind the glass. No DOM copies, screenshots,
// cross-origin pixels or form values. Transparent pixels keep the CSS blur.
export function createGlassBackdrop(root: HTMLElement, invalidate: () => void) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx?.roundRect) return null
  const range = document.createRange()
  const resize = new ResizeObserver(invalidate)
  resize.observe(root)
  const changes = new MutationObserver(invalidate)
  changes.observe(root, { subtree: true, childList: true, characterData: true, attributes: true })
  root.addEventListener('glasschange', invalidate)
  document.fonts.addEventListener('loadingdone', invalidate)

  function paint(box: DOMRect, c: CanvasRenderingContext2D) {
    const margin = glassMargin
    const left = box.left - margin, top = box.top - margin
    const width = Math.ceil(box.width) + margin * 2, height = Math.ceil(box.height) + margin * 2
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
    function visit(el: Element) {
      if (--budget < 0) return
      const r = el.getBoundingClientRect()
      if (r.height && !intersects(r)) return
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility !== 'visible' || style.opacity === '0') return
      if (el.matches('script,style,template,svg,input,textarea,select,[contenteditable],[data-glass-ignore]')) return
      if (style.display !== 'contents' && (!r.height || !r.width)) return
      c.save()
      c.globalAlpha *= Number(style.opacity)
      if (r.width && r.height) {
        c.beginPath()
        c.roundRect(r.left, r.top, r.width, r.height, parseFloat(style.borderTopLeftRadius) || 0)
        if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
          c.fillStyle = style.backgroundColor
          c.fill()
        }
        if (style.overflow !== 'visible') c.clip()
        // Leave media and patterned backgrounds to the real backdrop.
        if (style.backgroundImage !== 'none' || el.matches('img,video,canvas,iframe')) {
          c.clip()
          c.clearRect(r.left, r.top, r.width, r.height)
          c.restore()
          return
        }
      }
      for (const node of el.childNodes) {
        if (budget < 0) break
        if (node instanceof Element) visit(node)
        else if (node instanceof Text && node.length < 4096 && node.data.trim()) {
          if (--budget < 0) break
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
      changes.disconnect()
      resize.disconnect()
      root.removeEventListener('glasschange', invalidate)
      document.fonts.removeEventListener('loadingdone', invalidate)
    },
  }
}
