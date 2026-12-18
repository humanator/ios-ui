'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { FieldAction, FieldGroup, FieldRow, FormSheet, FormSheetBody } from '@/components/ui/form-sheet'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

export function TripForm() {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState('None')
  return (
    <div className="flex items-center justify-between gap-3 rounded-group bg-card p-4">
      <p className="min-w-0">
        Last saved: <span data-testid="saved-trip">{saved}</span>
      </p>
      <Button onClick={() => setOpen(true)}>New trip</Button>
      <FormSheet open={open} onOpenChange={setOpen}>
        <TripFields
          onSave={(name) => {
            setSaved(name)
            setOpen(false)
          }}
        />
      </FormSheet>
    </div>
  )
}

/** Its own component, so closing the sheet clears what was typed. */
function TripFields({ onSave }: { onSave: (name: string) => void }) {
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  return (
    <FormSheetBody
      title="New trip"
      description="Only the name is needed."
      submitLabel="Save"
      submitDisabled={!name.trim()}
      onSubmit={() => onSave(name.trim())}
      footer={
        <FieldAction destructive disabled={!notes} onClick={() => setNotes('')}>
          Clear notes
        </FieldAction>
      }
    >
      <FieldGroup>
        <FieldRow label="Name" htmlFor="trip-name">
          <Input id="trip-name" placeholder="Required" value={name} onChange={(e) => setName(e.target.value)} />
        </FieldRow>
        <FieldRow label="Type" htmlFor="trip-type">
          <NativeSelect id="trip-type" defaultValue="Weekend">
            <option>Weekend</option>
            <option>Holiday</option>
            <option>Work</option>
          </NativeSelect>
        </FieldRow>
      </FieldGroup>
      <FieldGroup>
        <FieldRow label="Notes" htmlFor="trip-notes" stacked>
          <Textarea id="trip-notes" placeholder="Anything to remember" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FieldRow>
      </FieldGroup>
    </FormSheetBody>
  )
}
