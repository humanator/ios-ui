// Use the browser's line breaks, including breaks inside words. Measuring
// successively longer strings on canvas loses kerning and CSS wrap rules.
export function paintGlassText(c: CanvasRenderingContext2D, node: Text, style: CSSStyleDeclaration,
  range: Range, intersects: (r: DOMRect) => boolean, probe: () => boolean,
  record: (...values: (number | string)[]) => void) {
  range.selectNodeContents(node)
  const fragments = range.getClientRects()
  if (!fragments.length) return
  // A line can have multiple visual runs (e.g. Arabic with Latin numbers).
  // Let Canvas do bidi shaping on the whole logical line.
  const lines: DOMRect[] = []
  for (const r of fragments) {
    if (!r.height) continue
    const prev = lines[lines.length - 1]
    if (prev && prev.top === r.top) {
      const left = Math.min(prev.left, r.left)
      lines[lines.length - 1] = new DOMRect(left, r.top, Math.max(prev.right, r.right) - left, r.height)
    } else lines.push(r)
  }
  const first = lines.findIndex(intersects)
  if (first < 0) return
  const raw = node.data
  // Find the first UTF-16 offset on or below this line. Only search for
  // breaks bordering visible lines, even halfway through a long paragraph.
  function boundary(index: number, start: number) {
    if (index === 0) return 0
    if (index === lines.length) return raw.length
    const y = lines[index].top
    let end = raw.length
    while (start < end) {
      if (!probe()) return raw.length
      const mid = (start + end) >>> 1
      range.setStart(node, mid)
      range.setEnd(node, mid + 1)
      if (range.getBoundingClientRect().top < y) start = mid + 1
      else end = mid
    }
    return start
  }

  const font = style.font || `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  c.font = font
  c.fillStyle = style.color
  c.direction = style.direction === 'rtl' ? 'rtl' : 'ltr'
  c.textAlign = 'left'
  if ('letterSpacing' in c) c.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
  if ('wordSpacing' in c) c.wordSpacing = style.wordSpacing === 'normal' ? '0px' : style.wordSpacing
  const lang = node.parentElement?.closest('[lang]')?.getAttribute('lang') || 'inherit'
  if ('lang' in c) c.lang = lang
  if ('fontKerning' in c) c.fontKerning = style.fontKerning as CanvasFontKerning
  const metrics = c.measureText('Hg')
  const offset = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
  c.textBaseline = Number.isFinite(offset) ? 'alphabetic' : 'middle'
  const preserve = /^(pre|pre-wrap|break-spaces)$/.test(style.whiteSpace)
  const transform = style.textTransform
  let locale: string | undefined
  if (transform !== 'none' && lang !== 'inherit') {
    try { locale = Intl.getCanonicalLocales(lang)[0] } catch { /* Use the default locale for invalid tags. */ }
  }
  record('font', c.font, lang, style.fontKerning, style.color, c.direction, style.letterSpacing, style.wordSpacing, c.globalAlpha)
  let last = lines.length - 1
  while (last > first && !intersects(lines[last])) last--
  let start = boundary(first, 0)
  for (let i = first; i <= last && start < raw.length; i++) {
    const line = lines[i]
    const end = boundary(i + 1, start)
    let text = raw.slice(start, end)
    start = end
    if (!intersects(line) || !line.width) continue
    text = preserve ? text.replace(/[\r\n]/g, '') : text.trim().replace(/[\t\n\r ]+/g, ' ')
    if (!text) continue
    if (transform === 'uppercase') text = text.toLocaleUpperCase(locale)
    else if (transform === 'lowercase') text = text.toLocaleLowerCase(locale)
    else if (transform === 'capitalize') text = text.replace(/(^|\s)(\p{L})/gu, (_, gap, letter) => gap + letter.toLocaleUpperCase(locale))
    const y = line.top + line.height / 2 + (offset || 0)
    record('text', text, line.x, y, line.width)
    c.fillText(text, line.x, y, line.width)
  }
}
