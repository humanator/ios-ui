import { createTabGlassProgram } from '@/components/tab-glass'

export const duration = 6000
export type Sample = { draws: number; hz: number; p95: number; slow: number }

export function summarize(times: number[]): Sample {
  const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b)
  const span = times[times.length - 1] - times[0]
  return {
    draws: times.length,
    hz: span > 0 ? 1000 * gaps.length / span : 0,
    p95: gaps[Math.ceil(gaps.length * 0.95) - 1] ?? 0,
    slow: gaps.filter(ms => ms > 25).length,
  }
}

// Identical shader and fixed input texture in both contexts. No DOM sampling
// or per-frame texture transfers to confound the scheduling comparison.
export function createScene(canvas: HTMLCanvasElement | OffscreenCanvas, dark: boolean) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false }) as WebGL2RenderingContext | null
  if (!gl) throw new Error('WebGL2 unavailable')
  const program = createTabGlassProgram(gl)
  if (!program) throw new Error('Shader unavailable')
  gl.useProgram(program)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  const pixels = new Uint8Array(360 * 4)
  for (let i = 0; i < 360; i++) {
    pixels.set(Math.floor(i / 30) % 2 ? [255, 135, 25, 255] : [8, 119, 241, 255], i * 4)
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 360, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  gl.generateMipmap(gl.TEXTURE_2D)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform2f(uniform('size'), 360, 62)
  gl.uniform4f(uniform('source'), 0, 0, 360, 62)
  gl.uniform1f(uniform('lift'), 1)
  gl.uniform1f(uniform('dark'), Number(dark))
  const pill = uniform('pill')
  return {
    draw(ms: number, position: number | null, frame: number) {
      if (gl.isContextLost()) throw new Error('WebGL context lost')
      const fraction = position ?? (0.5 - 0.5 * Math.cos(ms * Math.PI / 900))
      gl.uniform4f(pill, 51 + 258 * fraction, 31, 51, 29)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      // Four bits identify consecutive submissions in high-speed footage.
      gl.enable(gl.SCISSOR_TEST)
      for (let bit = 0; bit < 4; bit++) {
        const value = (frame >> (3 - bit)) & 1
        gl.scissor(313 + bit * 24, 52, 22, 20)
        gl.clearColor(value, value, value, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.disable(gl.SCISSOR_TEST)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}
