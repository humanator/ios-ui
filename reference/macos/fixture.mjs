import path from 'node:path'

export async function serveExport(host) {
  // Serve only the local static export, without starting a dev server.
  await host.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== 'http://localhost' || !url.pathname.startsWith('/ios-ui/')) return route.abort()
    const file = decodeURIComponent(url.pathname.slice(8)) + (url.pathname.endsWith('/') ? 'index.html' : '')
    const root = path.resolve('demo/out')
    const target = path.resolve(root, file)
    if (!target.startsWith(root + path.sep)) return route.abort()
    return route.fulfill({ path: target }).catch(() => route.abort())
  })
}
