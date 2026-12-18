import path from 'node:path'
import type { NextConfig } from 'next'

const config: NextConfig = {
  output: 'export',
  // Where GitHub Pages serves it. The same in development, so links behave the same.
  basePath: '/ios-ui',
  trailingSlash: true,
  turbopack: { root: path.join(__dirname, '..') },
}

export default config
