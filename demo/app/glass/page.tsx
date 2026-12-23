'use client'

import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, Delete02Icon, PaintBoardIcon } from '@hugeicons/core-free-icons'
import { FloatingButton } from '@/components/ui/floating-button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup, FieldRow, FormSheet, FormSheetBody } from '@/components/ui/form-sheet'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

const backgrounds = ['Cards', 'Stripes', 'Plain'] as const

export default function GlassPage() {
  const [background, setBackground] = useState(0)
  const [stops, setStops] = useState(['Harbour ferry', 'Coastal walk', 'Gallery visit', 'Lunch by the water', 'Market stalls', 'Train home'])
  const [sheet, setSheet] = useState(false)
  const [alert, setAlert] = useState(false)
  const [name, setName] = useState('')
  const striped = background === 1
  return (
    <div className="mx-auto w-full max-w-xl" data-items="glass-surface floating-button">
      <div id="itinerary" className="min-h-screen pb-32">
        <a href="../forms/" className="inline-block py-3 text-sm underline">Back to Forms</a>
        <h1 className="text-[2rem] font-bold tracking-tight">Floating buttons</h1>
        <p className="mb-4 mt-1 text-sm">Scroll under the buttons. Tap the palette to change the background.</p>
        <h2 aria-live="polite" className="mb-2 font-semibold">{backgrounds[background]} · {stops.length} stops</h2>
        <div className="overflow-hidden rounded-group">
          {Array.from({ length: 8 }, (_, day) => (
            <section key={day}>
              <h3 className="bg-card px-4 py-2 text-sm font-semibold">Day {day + 1}</h3>
              {stops.map((stop, i) => (
                <div key={i} className={striped ? 'flex min-h-8 items-center px-4 font-medium text-black' :
                  background === 0 ? 'my-2 rounded-group bg-card px-4 py-5' : 'px-4 py-3'}
                  style={striped ? { backgroundColor: i % 2 ? '#ff932f' : '#189bff' } : undefined}>
                  {stop}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
      <div className="fixed end-[max(20px,calc(50%-268px))] bottom-[calc(106px+env(safe-area-inset-bottom,0px))] flex flex-col gap-3 desktop:bottom-8">
        <FloatingButton glassSource="itinerary" aria-label="Change background" onClick={() => setBackground((background + 1) % backgrounds.length)}>
          <HugeiconsIcon icon={PaintBoardIcon} />
        </FloatingButton>
        <FloatingButton glassSource="itinerary" aria-label="Delete last stop" disabled={!stops.length} onClick={() => setAlert(true)}>
          <HugeiconsIcon icon={Delete02Icon} />
        </FloatingButton>
        <FloatingButton glassSource="itinerary" aria-label="Add stop" onClick={() => { setName(''); setSheet(true) }}>
          <HugeiconsIcon icon={Add01Icon} />
        </FloatingButton>
      </div>
      <Dialog open={alert} onOpenChange={setAlert} disablePointerDismissal>
        <DialogContent glassSource="itinerary" showCloseButton={false}>
          <DialogHeader><DialogTitle>Delete {stops.at(-1)}?</DialogTitle></DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>Keep it</DialogClose>
            <DialogClose render={<Button variant="destructive" />} onClick={() => setStops(stops.slice(0, -1))}>Delete</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <FormSheet open={sheet} onOpenChange={setSheet} glassSource="itinerary">
        <FormSheetBody title="New stop" submitLabel="Save" submitDisabled={!name.trim()}
          onSubmit={() => { setStops([...stops, name.trim()]); setSheet(false) }}>
          <FieldGroup>
            <FieldRow htmlFor="stop-name" label="Name">
              <Input id="stop-name" value={name} onChange={e => setName(e.target.value)} />
            </FieldRow>
          </FieldGroup>
        </FormSheetBody>
      </FormSheet>
    </div>
  )
}
