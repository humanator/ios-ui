'use client'

import { useState } from 'react'
import { Cancel01Icon, Delete02Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ContextMenu } from '@/components/ui/context-menu'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { Label } from '@/components/ui/label'
import { SwipeRow } from '@/components/ui/swipe-row'

const items = ['Passport', 'Charger', 'Headphones', 'Umbrella']

const without = (names: string[], name: string) => names.filter((n) => n !== name)

/** Swipe right to pack, left to delete, or hold for both. The checkbox and the remove button do the same. */
export function PackingList() {
  const [packed, setPacked] = useState<string[]>([])
  // Deleted items keep their place in `items`, so Undo puts them back where they were.
  const [deleted, setDeleted] = useState<string[]>([])

  const togglePacked = (name: string) => setPacked((p) => (p.includes(name) ? without(p, name) : [...p, name]))
  const remove = (name: string) => {
    setDeleted((d) => [...d, name])
    // An exiting toast can still receive clicks after this item is deleted again.
    let restored = false
    toast(`${name} deleted`, {
      action: {
        label: 'Undo',
        onClick: () => {
          if (restored) return
          restored = true
          setDeleted((d) => without(d, name))
        },
      },
    })
  }

  return (
    <GroupedList data-testid="packing-list">
      {items
        .filter((name) => !deleted.includes(name))
        .map((name) => {
          const isPacked = packed.includes(name)
          return (
            <GroupedRow key={name}>
              <ContextMenu
                label={`Actions for ${name}`}
                actions={[
                  { label: isPacked ? 'Unpack' : 'Packed', icon: Tick02Icon, run: () => togglePacked(name) },
                  'separator',
                  { label: 'Delete', icon: Delete02Icon, destructive: true, run: () => remove(name) },
                ]}
              >
                <SwipeRow
                  lead={{ label: isPacked ? 'Unpack' : 'Packed', icon: Tick02Icon, tone: 'green', run: () => togglePacked(name) }}
                  trail={{ label: 'Delete', icon: Delete02Icon, tone: 'red', run: () => remove(name) }}
                >
                  <div className="flex min-h-13 items-center gap-2 pr-2 pl-4">
                    <Label className="min-h-13 flex-1 gap-3 text-[1.0625rem] font-normal desktop:text-sm">
                      <Checkbox checked={isPacked} onCheckedChange={() => togglePacked(name)} />
                      {name}
                    </Label>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} onClick={() => remove(name)}>
                      <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                    </Button>
                  </div>
                </SwipeRow>
              </ContextMenu>
            </GroupedRow>
          )
        })}
    </GroupedList>
  )
}
