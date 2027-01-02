import { createTabInk } from '@/components/tab-ink'
import { createGlassQuality } from '@/components/glass-quality'
import { createGlassBackdrop, glassMargin } from '@/components/glass-backdrop'
import { createGlassProgram, createGlassUpload } from '@/components/glass-program'

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 size;
uniform vec4 pill, source;
uniform sampler2D backdrop, foreground;
uniform bool hasInk;
uniform float dark, html, lift;
uniform bool reduced;

float capsule(vec2 p, vec2 halfSize, out vec2 normal) {
  float span = max(0.0, halfSize.x - halfSize.y);
  p.x -= clamp(p.x, -span, span);
  float r = length(p);
  normal = p / max(r, 0.001);
  return halfSize.y - r;
}

void main() {
  vec2 p = uv * size;
  vec2 n, pn;
  float d = capsule(p - size * 0.5, size * 0.5, n);
  float dp = capsule(p - pill.xy, pill.zw, pn);
  float rim = 1.0 - smoothstep(0.0, 9.0, d);
  float lip = smoothstep(-1.0, 0.0, dp) * (1.0 - smoothstep(0.0, 5.0, dp));
  vec2 light = vec2(-0.45, -0.89);
  float glint = pow(abs(dot(n, light)), 4.0) * exp(-max(d, 0.0) * 1.5);
  float shine = glint * 0.38 + lip * max(0.0, dot(pn, light)) * (0.10 + lift * 0.28);
  // Model the curved bevel separately from the moving lens. Keep a
  // transparent centre so the browser can composite its live backdrop.
  float shade = 0.0;
  if (!reduced && lift > 0.0) {
    float facing = dot(pn, light);
    float bevel = exp(-abs(dp - 1.0) * 0.85);
    float edge = exp(-abs(d - 1.2) * 1.25);
    shine += lift * edge * (0.055 + 0.19 * pow(max(0.0, dot(n, light)), 6.0));
    shine += lift * bevel * (0.12 + 0.42 * pow(abs(facing), 7.0));
    shade = lift * smoothstep(-8.0, -1.0, dp) * (1.0 - smoothstep(-1.0, 0.0, dp))
          * (0.055 + 0.17 * max(-facing, 0.0));
  }
  shine = min(shine, 0.95);
  color = vec4(vec3(shine), shine + shade * (1.0 - shine));
  float inkLight = 0.0, inkCoverage = 0.0;
  vec2 local = p - source.xy;
  if (all(greaterThanEqual(local, vec2(0))) && all(lessThan(local, source.zw))) {
    vec2 bend = n * (8.0 * rim) + pn * ((2.5 + 4.0 * lift) * lip);
    if (!reduced && lift > 0.0) {
      // A convex lip compresses the texture more sharply near its edge.
      bend += lift * (3.0 * n * rim * rim + 4.0 * pn * lip * lip);
    }
    vec2 coord = (local - bend) / source.zw;
    // A mip level alone preserves hard seams aligned with its texel grid.
    // Filter across neighbouring texels and sharpen the curved rim.
    vec2 texels = vec2(textureSize(backdrop, 0)) / source.zw;
    float lod = log2(max(1.0, min(texels.x, texels.y) * 10.0)) - rim;
    vec2 stepUV = (10.0 - 4.0 * rim) / source.zw;
    vec4 sampleColor = vec4(0.0);
    if (reduced) {
      sampleColor = textureLod(backdrop, coord, lod + 0.5);
    } else {
      for (int y = -1; y <= 1; ++y) {
        for (int x = -1; x <= 1; ++x) {
          float weight = (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25);
          sampleColor += weight * textureLod(backdrop, coord + vec2(x, y) * stepUV, lod);
        }
      }
    }
    vec3 tint = mix(vec3(0.98), vec3(0.294), dark);
    if (html > 0.5) sampleColor.rgb /= max(sampleColor.a, 0.001);
    vec3 material = mix(sampleColor.rgb, tint, mix(0.45, 0.30, dark));
    float coverage = sampleColor.a * smoothstep(0.0, 5.0, min(min(local.x, local.y),
                        min(source.z - local.x, source.w - local.y)));
    // Keep the browser's full-fidelity blur across the centre of HTML.
    float weight = coverage * mix(1.0, max(rim * 0.85, lip * (0.45 + lift * 0.4)), html);
    color += vec4(material, 1.0) * weight * (1.0 - color.a);

    // The CSS selection alone matches the bright end of the native range.
    // Attenuate the live blur on darker backdrops without copying HTML
    // detail into the face. Grey levels measured on iOS 27.3, black to white.
    if (dp > 0.0) {
      float luma = clamp(dot(sampleColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
      inkLight = luma;
      inkCoverage = coverage;
      float bar = mix(mix(130.0, 252.0, luma), mix(30.0, 183.0, luma), dark);
      float canvasBar = 255.0 * mix(mix(luma, 0.98, 0.45), mix(luma, 0.294, 0.30), dark);
      float base = mix(canvasBar, bar, html) * mix(0.93, 0.78, dark);
      float target = mix(mix(99.0, 235.0, luma), mix(10.0, 143.0, luma), dark);
      float shadeAmount = clamp(1.0 - target / base, 0.0, 1.0);
      float inside = smoothstep(0.0, 2.0, dp) * (1.0 - lift);
      color = mix(color, vec4(0.0, 0.0, 0.0, 1.0), coverage * inside * shadeAmount);
    }
  }
  if (hasInk) {
    float selected = smoothstep(-0.5, 0.5, dp);
    // Composite the CSS pill tint underneath the ink in this pass.
    color = mix(color, vec4(0.0, 0.0, 0.0, 1.0), selected * mix(0.07, 0.22, dark));
    vec2 at = p;
    if (lift > 0.0 && dp > 0.0) {
      // Sample inward through the convex face. The curved last few points
      // bend individual strokes while the rest of the bar stays stationary.
      float bevel = 1.0 - smoothstep(0.0, 9.0, dp);
      at -= lift * ((p - pill.xy) * 0.15 + pn * (3.0 * bevel));
    }
    vec2 st = at / size;
    vec4 glyph = textureLod(foreground, vec2(st.x, (st.y + step(0.0, dp)) * 0.5), 0.0);
    if (dp > 0.0 && glyph.a > 0.0 && inkCoverage > 0.0) {
      // Fit the native blue endpoints with a channel-independent curve
      // so custom tints retain their hue family. Work on straight colour.
      vec3 ink = clamp(glyph.rgb / glyph.a, 0.0, 1.0);
      vec3 adapted = dark > 0.5
        ? 1.0 - pow(1.0 - ink, vec3(mix(1.04, 2.1, inkLight))) * mix(0.977, 0.66, inkLight)
        : pow(ink, vec3(mix(1.2, 1.02, inkLight))) * mix(0.78, 0.97, inkLight);
      glyph.rgb = mix(glyph.rgb, adapted * glyph.a, inkCoverage);
    }
    color = glyph + color * (1.0 - glyph.a);
  }
  color *= smoothstep(-0.5, 0.5, d);
}`

export function createTabGlassProgram(gl: WebGL2RenderingContext) {
  return createGlassProgram(gl, fragment)
}

export function mountTabGlass(canvas: HTMLCanvasElement, sourceId?: string) {
  if (typeof matchMedia === 'undefined') return
  const disabled = matchMedia('(hover: hover) and (pointer: fine), (prefers-contrast: more), (prefers-reduced-transparency: reduce)')
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const bar = canvas.parentElement!
  let dispose: (() => void) | undefined

  function start() {
    dispose?.()
    dispose = undefined
    canvas.hidden = true
    if (disabled.matches) return
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
    if (!gl) return
    const program = createTabGlassProgram(gl)
    if (!program) return
    gl.useProgram(program)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    const upload = createGlassUpload(gl)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    upload(null)
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    const size = uniform('size'), pill = uniform('pill'), source = uniform('source'), mode = uniform('dark')
    const lift = uniform('lift')
    const ink = createTabInk(bar, schedule)
    const foreground = gl.createTexture()
    const hasInk = uniform('hasInk')
    gl.uniform1i(uniform('foreground'), 1)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, foreground)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    // The two rows are sampled only at level zero.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0)
    const uploadInk = createGlassUpload(gl)
    uploadInk(null)
    gl.activeTexture(gl.TEXTURE0)
    const sibling = bar.nextElementSibling
    const element = sourceId ? document.getElementById(sourceId) : sibling?.matches('main') ? sibling : null
    const html = uniform('html')
    const reduced = uniform('reduced')
    const monitor = createGlassQuality()
    const input = element instanceof HTMLCanvasElement && element !== canvas ? element : null
    let dirty = true
    let frame = 0
    let probe = 0
    const backdrop = !input && element instanceof HTMLElement && !element.contains(bar) && !bar.contains(element)
      ? createGlassBackdrop(element, invalidate) : null
    gl.uniform1f(html, Number(Boolean(backdrop)))
    if (backdrop) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    let strip: HTMLCanvasElement | null = null
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function invalidate() {
      dirty = true
      schedule()
    }
    function visibilityChanged() {
      monitor.reset()
      if (!document.hidden) invalidate()
    }
    document.addEventListener('visibilitychange', visibilityChanged)
    function draw(now: number) {
      frame = 0
      if (!gl || gl.isContextLost() || document.hidden) return
      // Sparse input events are not evidence of missed rendering deadlines.
      cancelAnimationFrame(probe)
      probe = requestAnimationFrame(() => {
        if (!frame) monitor.reset()
      })
      const quality = monitor.sample(now)
      if (canvas.dataset.quality !== quality) {
        canvas.dataset.quality = quality
        dirty = true
      }
      gl.uniform1i(reduced, Number(quality === 'reduced'))
      const box = bar.getBoundingClientRect()
      if (!box.width || !box.height) return
      const lens = bar.querySelector<HTMLElement>('[data-slot=tab-lens]:not([hidden])')
      // Keep the cached foreground through a drag even if the backdrop
      // drops to CSS blur. At rest the timing fallback uses live HTML.
      const useInk = quality !== 'blur' || !!lens
      const density = Math.min(devicePixelRatio, 3)
      const scale = quality === 'full' ? density : Math.min(density, useInk ? 2 : 1)
      const w = Math.round(box.width * scale), h = Math.round(box.height * scale)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.uniform2f(size, box.width, box.height)
      gl.uniform1f(mode, Number(dark.matches))
      gl.uniform1f(lift, Number(lens?.style.getPropertyValue('--lift') || 0))
      const selection = lens ?? bar.querySelector('[data-slot=tab-selection]')
      const rect = selection?.getBoundingClientRect()
      if (rect) gl.uniform4f(pill, rect.x - box.x + rect.width / 2, rect.y - box.y + rect.height / 2, rect.width / 2, rect.height / 2)
      else gl.uniform4f(pill, -100, -100, 0, 0)
      gl.uniform4f(source, 0, 0, 0, 0)
      if (quality === 'blur') {
        if (canvas.dataset.backdrop !== 'timing') canvas.dataset.backdrop = 'timing'
      } else if (backdrop) {
        if (dirty) {
          const result = backdrop.paint(box)
          strip = result?.canvas ?? null
          const status = strip ? 'html' : 'budget'
          if (canvas.dataset.backdrop !== status) canvas.dataset.backdrop = status
          if (result?.changed) upload(result.canvas)
          dirty = false
        }
        if (strip) gl.uniform4f(source, -glassMargin, -glassMargin, strip.width, strip.height)
      } else if (input && input.width && input.height) {
        if (canvas.dataset.backdrop !== 'canvas') canvas.dataset.backdrop = 'canvas'
        const r = input.getBoundingClientRect()
        if (r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right) {
          if (dirty) {
            try {
              upload(input)
              dirty = false
            } catch {
              // A cross-origin canvas cannot be read. Keep the CSS backdrop.
            }
          }
          if (!dirty) gl.uniform4f(source, r.x - box.x, r.y - box.y, r.width, r.height)
        }
      }
      const drawn = useInk && !!foreground && !!rect && ink.update(box, density, pixels => {
        gl.activeTexture(gl.TEXTURE1)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        try {
          uploadInk(pixels)
        } finally {
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!backdrop)
          gl.activeTexture(gl.TEXTURE0)
        }
      })
      gl.uniform1i(hasInk, Number(drawn))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      canvas.toggleAttribute('data-ink', drawn)
      canvas.hidden = false
      if (selection?.getAnimations().some(a => a.playState === 'running')) schedule()
    }
    const resize = new ResizeObserver(invalidate)
    resize.observe(bar)
    if (input) {
      resize.observe(input)
      input.addEventListener('glasschange', invalidate)
      window.addEventListener('scroll', schedule, true)
    }
    if (backdrop) window.addEventListener('scroll', invalidate, true)
    const changes = new MutationObserver(schedule)
    changes.observe(bar.querySelector('ul')!, { childList: true, subtree: true, attributes: true })
    bar.addEventListener('transitionrun', schedule)
    dark.addEventListener('change', invalidate)
    dark.addEventListener('change', ink.refresh)
    schedule()
    dispose = () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(probe)
      resize.disconnect()
      changes.disconnect()
      input?.removeEventListener('glasschange', invalidate)
      window.removeEventListener('scroll', schedule, true)
      bar.removeEventListener('transitionrun', schedule)
      dark.removeEventListener('change', invalidate)
      dark.removeEventListener('change', ink.refresh)
      ink.dispose()
      canvas.removeAttribute('data-ink')
      gl.deleteTexture(foreground)
      window.removeEventListener('scroll', invalidate, true)
      backdrop?.dispose()
      document.removeEventListener('visibilitychange', visibilityChanged)
      delete canvas.dataset.quality
      delete canvas.dataset.backdrop
      gl.deleteProgram(program)
      gl.deleteTexture(texture)
    }
  }
  function lost(event: Event) {
    event.preventDefault()
    canvas.hidden = true
    dispose?.()
    dispose = undefined
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', start)
  disabled.addEventListener('change', start)
  start()
  return () => {
    dispose?.()
    disabled.removeEventListener('change', start)
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', start)
  }
}
