'use client'

import { useState } from 'react'
import { ActionSheet } from '@/components/ui/action-sheet'
import { EmptyState } from '@/components/ui/empty-state'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { Menu } from '@/components/ui/menu'
import { PageControl } from '@/components/ui/page-control'
import { Popover } from '@/components/ui/popover'
import { PopupButton } from '@/components/ui/popup-button'
import { ProgressView } from '@/components/ui/progress-view'
import { Toolbar, ToolbarGroup } from '@/components/ui/toolbar'
import { FormSheet, FormSheetBody } from '@/components/ui/form-sheet'

const options = ['Name', 'Date', 'Size']
const row = 'flex min-h-[52px] items-center justify-between px-5 desktop:min-h-7'

/** Match ActionsReference in reference/Reference.swift, including row order. */
export function Actions() {
  const [sort, setSort] = useState('Name')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const remove = { label: 'Delete', destructive: true, run: () => setDeleted(true) }
  return <main className="mx-auto max-w-xl p-4 pb-24 text-[1.0625rem] desktop:text-sm">
    <h1 className="mb-3 text-[34px] font-bold">Files</h1>
    <GroupedList>
      <GroupedRow className={row}>
        <Menu label="Actions" actions={[{ label: 'Sort by', children: options.map(label => ({ label, run: () => setSort(label) })) }, remove]}>
          Actions
        </Menu>
      </GroupedRow>
      <GroupedRow className={row}>Sort by<PopupButton label="Sort by" options={options} value={sort} onValueChange={setSort} /></GroupedRow>
      <GroupedRow className={row}><Popover trigger="Info" title="File details">{sort}</Popover></GroupedRow>
      <GroupedRow className={row}>
        {deleted ? <button onClick={() => setDeleted(false)}>Restore</button> :
          <ActionSheet trigger="Delete" title="Delete photo?" message="This removes the photo from the album." actions={[{ ...remove, label: 'Delete Photo' }]} />}
      </GroupedRow>
      <GroupedRow className="grid min-h-[52px] items-center px-5"><ProgressView label="Progress" value={0.5} /></GroupedRow>
      <GroupedRow className={row}><ProgressView label="Loading" /></GroupedRow>
      <GroupedRow className="px-5 py-4">
        <div className="flex h-[140px] items-end justify-center pb-1 text-white" style={{ backgroundColor: 'rgb(0 136 255 / ' + (page + 1) / 3 + ')' }}>
          <PageControl page={page} count={3} onPageChange={setPage} />
        </div>
      </GroupedRow>
      <GroupedRow>
        <EmptyState title="No Files" description="Add a file to get started." icon={
          <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round">
            <path d="M3 13Q3 9 7 9H20L26 15H49Q53 15 53 19V43Q53 47 49 47H7Q3 47 3 43Z M4 21H52" />
          </svg>
        } />
      </GroupedRow>
    </GroupedList>
    <Toolbar label="Files" className="justify-center text-xl font-semibold text-foreground">
      <ToolbarGroup><button onClick={() => setEditing(true)}>Edit</button></ToolbarGroup>
    </Toolbar>
    <FormSheet open={editing} onOpenChange={setEditing} detents>
      <FormSheetBody title="Files" submitLabel="Done" onSubmit={() => setEditing(false)}>
        {Array.from({ length: 40 }, (_, i) => <p key={i}>Row {i}</p>)}
      </FormSheetBody>
    </FormSheet>
  </main>
}
