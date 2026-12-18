'use client'

import { useFinePointer } from '@/hooks/use-fine-pointer'

export function FinePointer() {
  return <code data-testid="fine-pointer">{String(useFinePointer())}</code>
}
