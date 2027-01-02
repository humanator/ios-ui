import { expect, test, vi } from 'vitest'
import { glassExtent } from '../registry/ios/blocks/glass-backdrop'
import { createGlassUpload } from '../registry/ios/blocks/glass-program'

test('texture storage follows size, failed uploads and presentation cleanup', () => {
  const gl = { texImage2D: vi.fn(), texSubImage2D: vi.fn(), generateMipmap: vi.fn() }
  const upload = createGlassUpload(gl as unknown as WebGL2RenderingContext)
  const canvas = { width: 300, height: 150 } as HTMLCanvasElement
  upload(canvas)
  upload(canvas)
  expect(gl.texImage2D).toHaveBeenCalledTimes(1)
  expect(gl.texSubImage2D).toHaveBeenCalledTimes(1)

  canvas.height++
  gl.texImage2D.mockImplementationOnce(() => { throw new DOMException('Unreadable canvas') })
  expect(() => upload(canvas)).toThrow('Unreadable canvas')
  upload(canvas)
  expect(gl.texImage2D).toHaveBeenCalledTimes(3)
  upload(null)
  upload(canvas)
  expect(gl.texImage2D).toHaveBeenCalledTimes(5)
  expect(gl.generateMipmap).toHaveBeenCalledTimes(5)
})

test('translated sheets keep the same storage across WebKit rounding noise', () => {
  expect([153.99994, 154, 154.00006, 154.25].map(glassExtent)).toEqual([186, 186, 186, 187])
})
