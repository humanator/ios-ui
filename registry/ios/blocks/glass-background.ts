/* Gradient and position helpers adapted from bilalgursen/liquid-glass
   https://github.com/bilalgursen/liquid-glass/blob/64e8148/src/components/liquid-glass/dom-snapshot.ts

MIT License

Copyright (c) 2026 Bilal Abdullah Gürşen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const isVisibleColor = (color: string) =>
  !!color && color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color) && !/\/\s*0\)$/.test(color)

/** Splits on a separator that is not inside parentheses: "a(1, 2), b" → ["a(1, 2)", "b"]. */
function splitTop(text: string, separator: string) {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '(') depth++
    else if (ch === ')') depth--
    else if (ch === separator && depth === 0) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts.map((part) => part.trim()).filter(Boolean)
}

/** "40%" or "12px" of a span. */
const lengthOf = (token: string, span: number) => (token.endsWith('%') ? (span * parseFloat(token)) / 100 : parseFloat(token) || 0)

/** One axis of a CSS position ("25%", "12px", "right", "calc(100% - 8px)") inside `free` px of room. */
function along(token: string | undefined, free: number) {
  if (!token) return free / 2
  const calc = /^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(token)
  if (calc) return (free * Number(calc[1])) / 100 + (calc[2] === '-' ? -1 : 1) * Number(calc[3])
  if (/^-?[\d.]/.test(token)) return lengthOf(token, free)
  return token === 'left' || token === 'top' ? 0 : token === 'right' || token === 'bottom' ? free : free / 2
}

/** `background-position`, `object-position` and a gradient's `at …` as an offset into the free room. */
function placeOf(position: string, freeX: number, freeY: number): [number, number] {
  let [a, b, c, d] = splitTop(position, ' ')
  // "right 10px bottom 20px": offsets measured from the named edges.
  if (d) return [a === 'right' ? freeX - along(b, freeX) : along(b, freeX), c === 'bottom' ? freeY - along(d, freeY) : along(d, freeY)]
  if (a === 'top' || a === 'bottom' || b === 'left' || b === 'right') [a, b] = [b, a]
  return [along(a, freeX), along(b, freeY)]
}

type Stop = { color: string; at: number | null; px: boolean }
type Gradient =
  | { kind: 'linear'; repeating: boolean; stops: Stop[]; angle: number; corner: string }
  | { kind: 'radial'; repeating: boolean; stops: Stop[]; circle: boolean; extent: string; size: string[]; at: string }
type BackgroundImage = { kind: 'url'; src: string } | Gradient

function parseStops(args: string[], currentColor: string): Stop[] | null {
  const stops: Stop[] = []
  for (const arg of args) {
    const tokens = splitTop(arg, ' ')
    const positions: string[] = []
    while (tokens.length && /^-?[\d.]+(%|px)$/.test(tokens[tokens.length - 1])) positions.unshift(tokens.pop() as string)
    if (!tokens.length) continue // a colour hint (a position alone) is skipped
    const color = tokens.join(' ').replace(/currentcolor/gi, currentColor)
    if (!positions.length) stops.push({ color, at: null, px: false })
    for (const position of positions) stops.push({ color, at: parseFloat(position), px: position.endsWith('px') })
  }
  return stops.length > 1 ? stops : null
}

/** One layer of a computed `background-image`; null for what is not supported (conic gradients, image-set…). */
function parseImage(text: string, currentColor: string): BackgroundImage | null {
  const url = /^url\((['"]?)(.*)\1\)$/.exec(text)
  if (url) return { kind: 'url', src: url[2] }
  const gradient = /^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(text)
  if (!gradient) return null
  const repeating = !!gradient[1]
  const args = splitTop(gradient[3], ',')
  // The first argument is the direction or the shape, unless it is already a colour.
  // "in oklab" (the interpolation space) is dropped: canvas always blends in sRGB.
  const first = args[0] ?? ''
  const head = first.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i, '').trim()
  const spaceOnly = head === '' && first !== ''
  if (gradient[2] === 'linear') {
    let angle = Math.PI
    let corner = ''
    let isDirection = spaceOnly
    if (/^to\s/.test(head)) {
      const v = /top/.test(head) ? 't' : /bottom/.test(head) ? 'b' : ''
      const hz = /left/.test(head) ? 'l' : /right/.test(head) ? 'r' : ''
      if (v && hz) corner = v + hz
      else angle = ({ t: 0, r: Math.PI / 2, b: Math.PI, l: Math.PI * 1.5 } as Record<string, number>)[v || hz] ?? Math.PI
      isDirection = true
    } else if (/^-?[\d.]+(deg|grad|rad|turn)$/.test(head)) {
      const n = parseFloat(head)
      angle = head.endsWith('turn') ? n * Math.PI * 2 : head.endsWith('grad') ? (n * Math.PI) / 200 : head.endsWith('rad') ? n : (n * Math.PI) / 180
      isDirection = true
    }
    const stops = parseStops(isDirection ? args.slice(1) : args, currentColor)
    return stops && { kind: 'linear', repeating, stops, angle, corner }
  }
  const isShape = spaceOnly || /^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(head)
  const [shape = '', at = 'center'] = isShape ? head.split(/\s*\bat\s+/) : []
  const size = shape.match(/-?[\d.]+(px|%)/g) ?? []
  const stops = parseStops(isShape ? args.slice(1) : args, currentColor)
  return (
    stops && {
      kind: 'radial',
      repeating,
      stops,
      circle: /circle/.test(shape) || size.length === 1,
      extent: /(closest|farthest)-(side|corner)/.exec(shape)?.[0] ?? 'farthest-corner',
      size,
      at,
    }
  )
}

const parsed = new Map<string, (BackgroundImage | null)[]>()

function imagesOf(style: CSSStyleDeclaration) {
  const value = style.backgroundImage
  const key = /currentcolor/i.test(value) ? `${value}|${style.color}` : value
  let images = parsed.get(key)
  if (!images) {
    if (parsed.size > 300) parsed.clear()
    images = splitTop(value, ',').map((image) => parseImage(image, style.color))
    parsed.set(key, images)
  }
  return images
}

/** A stop's colour at zero alpha. CSS fades in premultiplied colour, canvas does not, so "transparent" has to keep the hue next to it. */
function clearOf(color: string) {
  const legacy = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(color)
  if (legacy) return `rgba(${legacy[1]}, ${legacy[2]}, ${legacy[3]}, 0)`
  const modern = /^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(color)
  return modern ? `${modern[1]} / 0)` : color
}

/**
 * Resolves stop positions along a gradient line `length` px long. Returns the part of
 * the line the stops span (`from`..`to`, as fractions of it) and each stop inside that
 * part (0..1). `reach`: how far along the line the box extends (repeats cover it).
 */
function rampOf(stops: Stop[], length: number, repeating: boolean, reach = 1) {
  const at = stops.map((stop) => (stop.at === null ? null : stop.px ? stop.at / Math.max(length, 1e-6) : stop.at / 100))
  if (at[0] === null) at[0] = 0
  if (at[at.length - 1] === null) at[at.length - 1] = 1
  for (let i = 1; i < at.length; i++) {
    if (at[i] === null) {
      // Stops without a position are spread evenly between their neighbours.
      let j = i
      while (at[j] === null) j++
      const a = at[i - 1] as number
      const b = Math.max(at[j] as number, a)
      for (let k = i; k < j; k++) at[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1)
    }
    at[i] = Math.max(at[i] as number, at[i - 1] as number)
  }
  let list: [number, string][] = []
  stops.forEach((stop, i) => {
    const p = at[i] as number
    const before = stops[i - 1]
    const after = stops[i + 1]
    // A transparent stop becomes its neighbours' colours at zero alpha (see clearOf).
    const fades = !isVisibleColor(stop.color)
    const fromBefore = fades && !!before && isVisibleColor(before.color)
    const toAfter = fades && !!after && isVisibleColor(after.color)
    if (fromBefore) list.push([p, clearOf(before.color)])
    if (toAfter) list.push([p, clearOf(after.color)])
    if (!fromBefore && !toAfter) list.push([p, stop.color])
  })
  let from = list[0][0]
  let to = list[list.length - 1][0]
  const period = to - from
  if (repeating && period > 1e-4) {
    const first = Math.floor(-from / period)
    const count = Math.ceil((reach - from) / period) - first
    if (count > 200 || count * list.length > 1024 || !Number.isSafeInteger(first) || !Number.isSafeInteger(first + count)) return null
    const one = list
    list = []
    for (let k = first; k < first + count; k++) for (const [p, color] of one) list.push([p + k * period, color])
    from += first * period
    to = from + count * period
  }
  // Stops that all share one position are a hard edge: keep the line a hair long, or canvas paints nothing.
  const span = Math.max(to - from, 0.02 / Math.max(length, 1e-6))
  return { from, to: from + span, stops: list.map(([p, color]): [number, string] => [Math.min(1, Math.max(0, (p - from) / span)), color]) }
}

const addStops = (fill: CanvasGradient, stops: [number, string][]) => {
  for (const [p, color] of stops) {
    fill.addColorStop(p, color)
  }
}

/** Fills (0, 0, w, h) with a CSS gradient. */
function fillGradient(ctx: CanvasRenderingContext2D, gradient: Gradient, w: number, h: number) {
  if (gradient.kind === 'linear') {
    let angle = gradient.angle
    if (gradient.corner) {
      // "to top right": the line that puts the two neighbouring corners on the 50 % mark.
      const base = Math.atan2(h, w)
      angle = ({ tr: base, br: Math.PI - base, bl: Math.PI + base, tl: -base } as Record<string, number>)[gradient.corner] ?? base
    }
    const sin = Math.sin(angle)
    const cos = Math.cos(angle)
    const length = Math.abs(w * sin) + Math.abs(h * cos)
    const ramp = rampOf(gradient.stops, length, gradient.repeating)
    if (!ramp) return false
    // The gradient line runs through the centre of the box.
    const x = (t: number) => w / 2 + sin * length * (t - 0.5)
    const y = (t: number) => h / 2 - cos * length * (t - 0.5)
    const fill = ctx.createLinearGradient(x(ramp.from), y(ramp.from), x(ramp.to), y(ramp.to))
    addStops(fill, ramp.stops)
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, w, h)
    return true
  }
  const [cx, cy] = placeOf(gradient.at, w, h)
  const dx = [Math.abs(cx), Math.abs(w - cx)]
  const dy = [Math.abs(cy), Math.abs(h - cy)]
  const pick = gradient.extent.startsWith('closest') ? Math.min : Math.max
  let rx = pick(...dx)
  let ry = pick(...dy)
  if (gradient.size.length) {
    rx = lengthOf(gradient.size[0], w)
    ry = gradient.size[1] ? lengthOf(gradient.size[1], h) : rx
  } else if (gradient.circle) rx = ry = gradient.extent.endsWith('corner') ? Math.hypot(rx, ry) : pick(rx, ry)
  else if (gradient.extent.endsWith('corner')) {
    rx *= Math.SQRT2
    ry *= Math.SQRT2
  }
  if (rx < 0.01 || ry < 0.01) return false
  const ramp = rampOf(gradient.stops, rx, gradient.repeating, Math.hypot(Math.max(...dx) / rx, Math.max(...dy) / ry))
  if (!ramp) return false
  const inner = Math.max(0, rx * ramp.from)
  const fill = ctx.createRadialGradient(0, 0, inner, 0, 0, Math.max(rx * ramp.to, inner + 1e-3))
  addStops(fill, ramp.stops)
  // An ellipse is a circle squeezed along y.
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(1, ry / rx)
  ctx.fillStyle = fill
  ctx.fillRect(-cx, (-cy * rx) / ry, w, (h * rx) / ry)
  ctx.restore()
  return true
}

export function corners(style: CSSStyleDeclaration, w: number, h: number) {
  const radius = style.borderRadius
  if (radius && !/[ %/]/.test(radius)) return parseFloat(radius) || 0
  return [style.borderTopLeftRadius, style.borderTopRightRadius,
    style.borderBottomRightRadius, style.borderBottomLeftRadius].map(value => {
    const [x, y = x] = value.split(' ')
    return { x: lengthOf(x, w), y: lengthOf(y, h) }
  })
}

function drawImage(c: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number,
  fit: string, position: string) {
  const iw = image.naturalWidth, ih = image.naturalHeight
  if (!iw || !ih) return false
  const ratio = fit === 'cover' ? Math.max(w / iw, h / ih)
    : fit === 'none' ? 1 : Math.min(w / iw, h / ih, fit === 'scale-down' ? 1 : Infinity)
  const width = fit === 'fill' ? w : iw * ratio
  const height = fit === 'fill' ? h : ih * ratio
  const [x, y] = placeOf(position, w - width, h - height)
  c.drawImage(image, x, y, width, height)
  return true
}

// Rasterize only geometry. Never serialize subtrees containing text, external
// references or foreignObject into an image.
export function drawIcon(c: CanvasRenderingContext2D, svg: SVGSVGElement, box: DOMRect, spend: () => boolean, strokeWidth?: number,
  record?: (...values: (string | number)[]) => void) {
  const walker = document.createTreeWalker(svg, NodeFilter.SHOW_ELEMENT)
  let remaining = 64
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!spend() || !(node instanceof Element) || --remaining < 0) return false
    if (node.matches('g,title,desc')) continue
    if (!(node instanceof SVGGeometryElement) || node.closest('[data-glass-ignore]')) return false
    const matrix = node.getScreenCTM()
    if (!matrix) return false
    const style = getComputedStyle(node)
    if (style.visibility !== 'visible' || style.display === 'none') continue
    if (style.fill.includes('url(') || style.stroke.includes('url(')) return false
    const data = node.getAttribute('d') ?? ''
    if (data.length > 8192) return false
    const path = new Path2D(data)
    record?.('svg', node.localName, data, matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f,
      style.opacity, style.fill, style.fillOpacity, style.fillRule, style.stroke, style.strokeOpacity,
      style.strokeWidth, style.strokeLinejoin, style.strokeLinecap)
    const n = (key: string) => {
      const value = Number(node.getAttribute(key))
      record?.(value)
      return value
    }
    if (node instanceof SVGCircleElement) path.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2)
    else if (node instanceof SVGRectElement) path.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'))
    else if (node instanceof SVGLineElement) {
      path.moveTo(n('x1'), n('y1'))
      path.lineTo(n('x2'), n('y2'))
    } else if (node instanceof SVGPolylineElement || node instanceof SVGPolygonElement) {
      if (node.points.length > 512) return false
      record?.(node.points.length)
      for (const point of Array.from(node.points)) {
        record?.(point.x, point.y)
        path.lineTo(point.x, point.y)
      }
      if (node instanceof SVGPolygonElement) path.closePath()
    } else if (!(node instanceof SVGPathElement)) return false
    c.save()
    c.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e - box.x, matrix.f - box.y)
    const alpha = c.globalAlpha * Number(style.opacity)
    if (style.fill !== 'none') {
      c.globalAlpha = alpha * Number(style.fillOpacity)
      c.fillStyle = style.fill
      c.fill(path, style.fillRule as CanvasFillRule)
    }
    if (style.stroke !== 'none') {
      c.globalAlpha = alpha * Number(style.strokeOpacity)
      c.strokeStyle = style.stroke
      c.lineWidth = strokeWidth ?? parseFloat(style.strokeWidth)
      c.lineJoin = style.strokeLinejoin as CanvasLineJoin
      c.lineCap = style.strokeLinecap as CanvasLineCap
      c.stroke(path)
    }
    c.restore()
  }
  return true
}

// Surfaces sharing a source can share the decoded image too. Weak keys let
// the browser reclaim entries when a feed removes its rows.
const images = new WeakMap<Element, HTMLImageElement[]>()

export function createBackgroundPainter(invalidate: () => void, record: (...values: (number | string)[]) => void) {
  const events = new AbortController()
  function load(el: Element, index: number, src: string) {
    // Identical URLs can contain different frames of an animated image.
    // NaN deliberately never compares equal, including on the next paint.
    record(NaN)
    if (!src) return
    const url = new URL(src, document.baseURI)
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return
    const layers = images.get(el) ?? []
    let image = layers[index]
    if (image?.src !== url.href) {
      image = new Image()
      image.crossOrigin = 'anonymous'
      image.src = url.href
      layers[index] = image
      images.set(el, layers)
    }
    if (!image.complete) image.addEventListener('load', invalidate, { once: true, signal: events.signal })
    return image
  }

  function paint(c: CanvasRenderingContext2D, el: Element, style: CSSStyleDeclaration, box: DOMRect, spend: () => boolean) {
    const { width: w, height: h } = box
    if (style.backgroundImage !== 'none') {
      if (style.backgroundImage.length > 8192) return false
      record('background', style.backgroundImage, style.backgroundSize, style.backgroundPosition,
        style.backgroundRepeat, style.color)
      const layers = imagesOf(style)
      if (layers.length > 8) return false
      const sizes = splitTop(style.backgroundSize, ',')
      const positions = splitTop(style.backgroundPosition, ',')
      for (let i = layers.length - 1; i >= 0; i--) {
        const layer = layers[i], size = sizes[i % sizes.length]
        if (!layer) return false
        if (layer.kind === 'url') {
          const image = load(el, i + 1, layer.src)
          if (!image) return false
          const fit = size === '100% 100%' ? 'fill' : size === 'auto' || size === 'auto auto' ? 'none' : size
          if (!['fill', 'cover', 'contain', 'none'].includes(fit)) return false
          if (fit !== 'cover' && fit !== 'fill' && style.backgroundRepeat !== 'no-repeat') return false
          if (!drawImage(c, image, w, h, fit, positions[i % positions.length])) return false
        } else if (!['auto', 'auto auto', '100% 100%', 'cover', 'contain'].includes(size)
          || !fillGradient(c, layer, w, h)) return false
      }
    }
    if (el instanceof HTMLImageElement) {
      const image = load(el, 0, el.currentSrc)
      return image && drawImage(c, image, w, h, style.objectFit, style.objectPosition)
    }
    if (el instanceof SVGSVGElement) return drawIcon(c, el, box, spend, undefined, record)
    return !el.matches('video,canvas,iframe')
  }

  return {
    paint,
    dispose() {
      events.abort()
    },
  }
}
