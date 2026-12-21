import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Haptic feedback',
  appleWebApp: { capable: true, title: 'Feedback test' },
}

export default function FeedbackLayout({ children }: { children: ReactNode }) {
  return children
}
