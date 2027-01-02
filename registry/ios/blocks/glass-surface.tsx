'use client'

import { useEffect, useRef } from 'react'
import { createGlassProgram, createGlassUpload } from '@/components/glass-program'
import { createGlassBackdrop, glassMargin } from '@/components/glass-backdrop'

type Shape = 'button' | 'sheet' | 'alert'

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 size, radii;
uniform float margin, dark, button;
uniform sampler2D backdrop;
void main() {
  vec2 p = (uv - .5) * size;
  float r = min(p.y < 0. ? radii.x : radii.y, min(size.x, size.y) * .5);
  vec2 q = abs(p) - size * .5 + r;
  vec2 arc = max(q, 0.);
  float distanceIn = r - length(arc) - min(max(q.x, q.y), 0.);
  float depth = mix(10., 8., button);
  if (distanceIn < -.5 || distanceIn > depth) { color = vec4(0.); return; }
  vec2 n = sign(p) * (length(arc) > .001 ? normalize(arc) :
    (q.x > q.y ? vec2(1., 0.) : vec2(0., 1.)));
  float rim = 1. - smoothstep(0., depth, distanceIn);
  vec2 bend = n * rim * (4. + 6. * rim);
  vec2 coord = (uv * size + margin - bend) / (size + 2. * margin);
  // Match the softer 24px presentation blur and the 14px button blur.
  // Let the CSS material show through the bevel on every surface.
  float lod = mix(4.5, 3.8, button);
  vec4 sampleColor = textureLod(backdrop, coord, lod);
  vec3 ink = sampleColor.rgb / max(sampleColor.a, .001);
  vec3 material = mix(ink, vec3(mix(.99, .12, dark)), mix(.42, .31, dark));
  float light = dot(n, vec2(-.45, -.89));
  float shine = (.16 + .37 * pow(abs(light), 5.)) * exp(-abs(distanceIn - .65) * 1.6);
  float weight = sampleColor.a * rim * .13;
  color = vec4(vec3(shine) + material * weight * (1. - shine), shine + weight * (1. - shine))
        * smoothstep(-.5, .5, distanceIn);
}`

// Keep one WebGL context for the visible surfaces, including a group of
// buttons. Each host retains only its composited transparent edge pixels.
function createRenderer() {
  const buffer = document.createElement('canvas')
  const gl = buffer.getContext('webgl2', { antialias: false, depth: false })
  if (!gl) return null
  const program = createGlassProgram(gl, fragment)
  if (!program) return null
  const texture = gl.createTexture()
  gl.useProgram(program)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  const upload = createGlassUpload(gl)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const size = uniform('size'), radii = uniform('radii'), dark = uniform('dark'), button = uniform('button')
  gl.uniform1f(uniform('margin'), glassMargin)
  return {
    users: 0,
    draw(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, box: DOMRect, shape: Shape, night: boolean) {
      if (gl.isContextLost()) return false
      const { width, height } = box
      const scale = shape === 'button' ? Math.min(devicePixelRatio, 2) : 1
      const w = Math.ceil(width * scale), h = Math.ceil(height * scale)
      if (buffer.width < w) buffer.width = w
      if (buffer.height < h) buffer.height = h
      gl.viewport(0, 0, w, h)
      gl.uniform2f(size, width, height)
      gl.uniform2f(radii, shape === 'button' ? width / 2 : 34, shape === 'alert' ? 34 : 58)
      gl.uniform1f(dark, Number(night))
      gl.uniform1f(button, Number(shape === 'button'))
      upload(source)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (ctx.canvas.width !== w) ctx.canvas.width = w
      if (ctx.canvas.height !== h) ctx.canvas.height = h
      ctx.globalCompositeOperation = 'copy'
      ctx.drawImage(buffer, 0, buffer.height - h, w, h, 0, 0, w, h)
      return true
    },
    shrink() {
      buffer.width = buffer.height = 1
      upload(null)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      buffer.width = buffer.height = 0
    },
  }
}
let renderer: ReturnType<typeof createRenderer> = null

export function GlassSurface({ shape, source }: { shape: Shape; source?: string | false }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (source === false) return
    const canvas = ref.current!
    const host = canvas.parentElement!
    const root = source ? document.getElementById(source) : document.querySelector('main')
    if (!root || host.contains(root)) return
    const disabled = matchMedia('(prefers-contrast: more), (prefers-reduced-transparency: reduce)' +
      (shape === 'button' ? '' : ', (hover: hover) and (pointer: fine)'))
    const dark = matchMedia('(prefers-color-scheme: dark)')
    let visible = false
    let stop: (() => void) | undefined
    function update() {
      if (!visible || disabled.matches || document.hidden) {
        stop?.()
        stop = undefined
        return
      }
      if (stop) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const gpu = renderer ??= createRenderer()
      if (!gpu) return
      gpu.users++
      let frame = 0
      function schedule() {
        if (!frame) frame = requestAnimationFrame(draw)
      }
      const backdrop = createGlassBackdrop(root!, schedule)
      // The GPU texture is shared, but this surface owns its last 2D rim.
      let last: { width: number; height: number; night: boolean; density: number } | undefined
      function draw() {
        frame = 0
        const box = host.getBoundingClientRect()
        const moving = host.getAnimations().some(a => a.playState === 'running')
        if (moving) schedule()
        if (!box.width || !box.height || box.width * box.height > 2000000) {
          canvas.hidden = true
          return
        }
        const pixels = backdrop?.paint(box)
        const night = dark.matches, density = devicePixelRatio
        if (!pixels) {
          canvas.hidden = true
          last = undefined
        } else if (pixels.changed || !last || canvas.hidden || last.width !== box.width ||
          last.height !== box.height || last.night !== night || last.density !== density) {
          canvas.hidden = !gpu!.draw(ctx!, pixels.canvas, box, shape, night)
          last = { width: box.width, height: box.height, night, density }
        }
        // A tall alert scrolls internally. Keep its rim at the viewport edge.
        if (shape === 'alert') canvas.style.transform = `translateY(${host.scrollTop}px)`
      }
      const resize = new ResizeObserver(schedule)
      resize.observe(host)
      const changes = new MutationObserver(schedule)
      changes.observe(host, { attributes: true })
      if (shape === 'sheet' && host.parentElement) changes.observe(host.parentElement, { attributes: true })
      window.addEventListener('scroll', schedule, true)
      window.visualViewport?.addEventListener('resize', schedule)
      window.visualViewport?.addEventListener('scroll', schedule)
      host.addEventListener('transitionrun', schedule)
      host.addEventListener('transitionend', schedule)
      dark.addEventListener('change', schedule)
      schedule()
      stop = () => {
        cancelAnimationFrame(frame)
        resize.disconnect()
        changes.disconnect()
        backdrop?.dispose()
        window.removeEventListener('scroll', schedule, true)
        window.visualViewport?.removeEventListener('resize', schedule)
        window.visualViewport?.removeEventListener('scroll', schedule)
        host.removeEventListener('transitionrun', schedule)
        host.removeEventListener('transitionend', schedule)
        dark.removeEventListener('change', schedule)
        canvas.hidden = true
        canvas.width = canvas.height = 0
        if (--gpu.users === 0) {
          gpu.dispose()
          renderer = null
        } else if (shape !== 'button') gpu.shrink()
      }
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting
      update()
    })
    observer.observe(host)
    document.addEventListener('visibilitychange', update)
    disabled.addEventListener('change', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      disabled.removeEventListener('change', update)
      stop?.()
    }
  }, [shape, source])
  return <canvas ref={ref} hidden aria-hidden data-slot="glass-surface" data-shape={shape}
    className="pointer-events-none absolute inset-0 -z-10 size-full rounded-[inherit]" />
}
