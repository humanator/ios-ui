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
  await expect.poll(sample).toEqual(['texSubImage2D', red, blue, red])
  await tiles.evaluateAll(nodes => nodes.forEach(node => {
    node.innerHTML = '<svg width="20" height="20" viewBox="0 0 10 10"><path fill="lime" d="M0 0H10V10H0Z"/></svg>'
  }))
  await expect.poll(sample).toEqual(['texSubImage2D', green, green, green])
  await page.evaluate(() => {
    delete document.documentElement.dataset.sample
    window.dispatchEvent(new Event('scroll'))
  })
  await expect.poll(sample).toEqual(['texSubImage2D', green, green, green])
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
