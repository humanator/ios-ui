import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { DynamicType } from '@demo/dynamic-type'
import { DemoShell } from '@demo/demo-shell'
import { Toaster } from '@/components/ui/sonner'
import { applySavedTint, DEFAULT_TINT, tintCss } from '@demo/tints'
import './globals.css'

export const metadata: Metadata = {
  title: 'ios-ui',
  description: 'Apple-look components for shadcn/ui, in every state',
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-tint={DEFAULT_TINT} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: tintCss() }} />
        <script dangerouslySetInnerHTML={{ __html: applySavedTint }} />
      </head>
      <body>
        <DynamicType />
        <DemoShell>{children}</DemoShell>
        <Toaster />
      </body>
    </html>
  )
}
