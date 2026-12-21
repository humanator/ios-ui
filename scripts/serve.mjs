// Serves a folder of static files on this machine, for the tests.
// Usage: node scripts/serve.mjs <dir> <port> [prefix]
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'

const [dir, port, prefix = ''] = process.argv.slice(2)
const root = path.resolve(dir)

const types = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

async function find(url) {
  const pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname)
  if (!pathname.startsWith(`${prefix}/`)) return null
  const file = path.join(root, pathname.slice(prefix.length), pathname.endsWith('/') ? 'index.html' : '')
  if (!file.startsWith(root + path.sep)) return null
  return { body: await readFile(file), type: types[path.extname(file)] ?? 'application/octet-stream' }
}

createServer(async (req, res) => {
  const found = await find(req.url).catch(() => null)
  if (found) res.writeHead(200, { 'content-type': found.type }).end(found.body)
  else res.writeHead(404).end('Not found')
}).listen(Number(port), '127.0.0.1')
