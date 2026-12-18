'use client'

import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

const toasts = [
  ['Plain', () => toast('Weather updated')],
  ['Success', () => toast.success('List saved')],
  ['Info', () => toast.info('Check-in opens tomorrow', { description: 'You can choose a seat from 9 am.' })],
  ['Warning', () => toast.warning('Rain is likely on Saturday')],
  ['Error', () => toast.error("The list couldn't be saved")],
  [
    'Loading',
    () =>
      toast.promise(new Promise((resolve) => setTimeout(resolve, 2000)), { loading: 'Checking the weather', success: 'Weather updated' }),
  ],
] as const

export function Toasts() {
  return (
    <div className="flex flex-wrap gap-3">
      {toasts.map(([name, show]) => (
        <Button key={name} variant="secondary" onClick={show}>
          {name}
        </Button>
      ))}
    </div>
  )
}
