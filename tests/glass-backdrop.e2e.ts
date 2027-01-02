import { expect, test } from '@playwright/test'

test('glass uploads reconstructed pixels and reuses storage while scrolling', async ({ page }) => {
  await page.route('**/glass-image.svg', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="blue"/></svg>',
  }))
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    for (const method of ['texImage2D', 'texSubImage2D'] as const) {
      Reflect.set(proto, method, new Proxy(proto[method], {
        apply(target, gl, args) {
          const source = args.at(-1)
          if (source instanceof HTMLCanvasElement && source.width === source.height && source.width > 32) {
            const ctx = source.getContext('2d')
            if (ctx) {
              const pixel = (x: number, y: number) => Array.from(ctx.getImageData(x + 16, y + 16, 1, 1).data)
              document.documentElement.dataset.sample = JSON.stringify([method, pixel(1, 1), pixel(10, 10), pixel(18, 1)])
            }
          }
          return Reflect.apply(target, gl, args)
        },
      }))
    }
  })
  await page.goto('./glass/')
  await expect(page.locator('[data-shape=button]:visible')).toHaveCount(3)
  await page.evaluate(() => {
    const root = document.querySelector('#itinerary')!
    const tiles = Array.from(document.querySelectorAll('[data-shape=button]'), button => {
      const { x, y } = button.getBoundingClientRect()
      const tile = document.createElement('div')
      tile.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:20px;height:20px;border-radius:10px 0 0 0;background:linear-gradient(to right,red 60%,blue 60%)`
      return tile
    })
    root.replaceChildren(...tiles)
  })
  const sample = () => page.evaluate(() => JSON.parse(document.documentElement.dataset.sample ?? 'null'))
  const clear = [0, 0, 0, 0], red = [255, 0, 0, 255], blue = [0, 0, 255, 255], green = [0, 255, 0, 255]
  await expect.poll(sample).toEqual(['texSubImage2D', clear, red, blue])
  const tiles = page.locator('#itinerary > div')
  await tiles.evaluateAll(nodes => nodes.forEach(node => {
    node.setAttribute('style', node.getAttribute('style') + ';border-radius:0;background:radial-gradient(circle,blue 4px,red 5px)')
  }))
  // On macOS CI, WebKit's radial gradient varies by one RGB level.
  // Compare RGB deltas while keeping alpha and the upload method exact.
  await expect.poll(async () => {
    const [method, ...pixels] = (await sample()) ?? []
    return [method, ...pixels.map((pixel: number[], i: number) => {
      const expected = [red, blue, red][i]
      const delta = Math.max(...pixel.slice(0, 3).map((value, j) => Math.abs(value - expected[j])))
      return { withinOneLevel: delta <= 1, alpha: pixel[3] }
    })]
  }).toEqual(['texSubImage2D', ...Array(3).fill({ withinOneLevel: true, alpha: 255 })])
  await tiles.evaluateAll(nodes => nodes.forEach(node => {
    node.innerHTML = '<svg width="20" height="20" viewBox="0 0 10 10"><path fill="lime" d="M0 0H10V10H0Z"/></svg>'
  }))
  await expect.poll(sample).toEqual(['texSubImage2D', green, green, green])
  await page.evaluate(async () => {
    delete document.documentElement.dataset.sample
    window.dispatchEvent(new Event('scroll'))
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
  expect(await sample()).toBeNull()
  await tiles.evaluateAll(nodes => nodes.forEach(node => node.querySelector('path')!.setAttribute('fill', 'red')))
  await expect.poll(sample).toEqual(['texSubImage2D', red, red, red])
  await tiles.evaluateAll(nodes => nodes.forEach(node => {
    node.innerHTML = '<img width="20" height="20" src="/glass-image.svg">'
    node.setAttribute('style', node.getAttribute('style') + ';background:red')
  }))
  await expect.poll(sample).toEqual(['texSubImage2D', blue, blue, blue])
  await tiles.evaluateAll(nodes => nodes.forEach(node => {
    node.innerHTML = ''
    node.setAttribute('style', node.getAttribute('style') + ';background:url(/glass-image.svg) center/cover')
    delete document.documentElement.dataset.sample
  }))
  await expect.poll(sample).toEqual(['texSubImage2D', blue, blue, blue])
  await tiles.evaluateAll(nodes => nodes.forEach(node => {
    node.innerHTML = ''
    node.setAttribute('style', node.getAttribute('style') + ';background:conic-gradient(red,blue)')
  }))
  await expect.poll(sample).toEqual(['texSubImage2D', clear, clear, clear])
})

test('wrapped lines follow browser breaks, language, direction and spacing', async ({ page }) => {
  await page.goto('./glass/')
  await expect(page.locator('[data-shape=button]:visible')).toHaveCount(3)
  const result = await page.evaluate(async () => {
    const root = document.querySelector('#itinerary')!
    const { x, y } = document.querySelector('[data-shape=button]')!.getBoundingClientRect()
    const text = document.createElement('div')
    text.lang = 'tr'
    text.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:52px;direction:rtl;font:600 12px/16px monospace;letter-spacing:1px;text-transform:uppercase`
    text.textContent = 'izmir kitap kalem'
    const draws: { text: string; y: number; dir: string; spacing: string }[] = []
    const proto = CanvasRenderingContext2D.prototype
    const draw = proto.fillText
    proto.fillText = function (value, x, y, width) {
      if (this.canvas.width === this.canvas.height) {
        draws.push({ text: value, y, dir: this.direction, spacing: this.letterSpacing })
      }
      draw.call(this, value, x, y, width)
    }
    root.replaceChildren(text)
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    proto.fillText = draw
    return { draws, spacing: 'letterSpacing' in proto }
  })
  const lines = result.draws.slice(0, 3)
  expect(lines.map(line => line.text)).toEqual(['İZMİR', 'KİTAP', 'KALEM'])
  expect(lines[2].y - lines[0].y).toBeCloseTo(32)
  expect(lines.every(line => line.dir === 'rtl')).toBe(true)
  if (result.spacing) expect(lines.every(line => line.spacing === '1px')).toBe(true)
})

test('stacking changes refresh the strip while identical frames reuse the texture and each button rim', async ({ page }) => {
  await page.goto('./glass/')
  await expect(page.locator('[data-shape=button]:visible')).toHaveCount(3)
  const frames = await page.evaluate(async () => {
    const proto = WebGL2RenderingContext.prototype
    const sub = proto.texSubImage2D
    let uploads: number[][] = []
    proto.texSubImage2D = new Proxy(sub, {
      apply(target, gl, args) {
        const c = args.at(-1)
        if (c instanceof HTMLCanvasElement && gl.getParameter(gl.ACTIVE_TEXTURE) === gl.TEXTURE0) {
          const pixel = c.getContext('2d')!.getImageData(20, 20, 1, 1).data
          uploads.push([c.width, ...pixel])
        }
        return Reflect.apply(target, gl, args)
      },
    })
    const root = document.querySelector('#itinerary')!
    const main = document.querySelector('main')!
    const tile = document.createElement('div')
    tile.style.cssText = 'position:fixed;inset:0;background:red'
    tile.innerHTML = '<div style="position:absolute;inset:0;z-index:3;background:lime"></div><div style="position:absolute;inset:0;z-index:1;background:blue"></div>'
    const frame = async () => {
      uploads = []
      for (const el of [root, main]) el.dispatchEvent(new Event('glasschange'))
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return uploads
    }
    root.replaceChildren(tile)
    const green = await frame()
    root.setAttribute('data-unrelated', '1')
    const identical = await frame()
    const front = tile.firstElementChild as HTMLElement
    front.style.zIndex = '1'
    const tied = await frame()
    tile.lastElementChild!.remove()
    const removed = await frame()
    proto.texSubImage2D = sub
    return { green, identical, tied, removed }
  })
  const buttons = (samples: number[][]) => samples.filter(([width]) => width < 100).map(sample => sample.slice(1))
  expect(buttons(frames.green)).toEqual(Array(3).fill([0, 255, 0, 255]))
  expect(frames.identical).toEqual([])
  expect(buttons(frames.tied)).toEqual(Array(3).fill([0, 0, 255, 255]))
  expect(buttons(frames.removed)).toEqual(Array(3).fill([0, 255, 0, 255]))
})

test('the tab strip skips unrelated changes and refreshes after text, clipping and budget fallback', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto('./forms/')
  const glass = page.locator('[data-slot=tab-glass]')
  await expect(glass).toHaveAttribute('data-backdrop', 'html')
  const results = await glass.evaluate(async (canvas: HTMLCanvasElement) => {
    const main = document.querySelector('main')!
    const box = canvas.getBoundingClientRect()
    main.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'
    const row = document.createElement('div')
    row.style.cssText = `position:fixed;top:${box.y}px;left:${box.x}px;width:90px;height:40px;overflow:hidden;background:red`
    row.textContent = 'AAA'
    main.replaceChildren(row)
    const proto = WebGL2RenderingContext.prototype
    const sub = proto.texSubImage2D
    let count = 0
    proto.texSubImage2D = new Proxy(sub, {
      apply(target, gl, args) {
        if (gl.canvas === canvas && gl.getParameter(gl.ACTIVE_TEXTURE) === gl.TEXTURE0) count++
        return Reflect.apply(target, gl, args)
      },
    })
    const frame = async () => {
      count = 0
      main.dispatchEvent(new Event('glasschange'))
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return { count, mode: canvas.dataset.backdrop }
    }
    await frame()
    main.setAttribute('data-unrelated', '1')
    const idle = await frame()
    row.textContent = 'BBB'
    const text = await frame()
    row.style.borderRadius = '8px 0 0 0'
    const clip = await frame()
    const dense = document.createElement('div')
    dense.style.cssText = 'position:absolute;inset:0'
    dense.innerHTML = '<i style="position:absolute;inset:0"></i>'.repeat(610)
    row.append(dense)
    const exhausted = await frame()
    dense.remove()
    const recovered = await frame()
    proto.texSubImage2D = sub
    return { idle, text, clip, exhausted, recovered }
  })
  expect(results.idle).toEqual({ count: 0, mode: 'html' })
  expect(results.text.count).toBeGreaterThan(0)
  expect(results.clip.count).toBeGreaterThan(0)
  expect(results.exhausted).toEqual({ count: 0, mode: 'budget' })
  expect(results.recovered).toEqual({ count: 1, mode: 'html' })
})
