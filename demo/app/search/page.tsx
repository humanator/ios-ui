'use client'

import { useState } from 'react'
import { AppHeader } from '@/components/app-header'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { SearchBar } from '@/components/ui/search-bar'

const stops = Array.from({ length: 50 }, (_, index) => `Stop ${index + 1}`)

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(false)
  const [rtl, setRtl] = useState(false)
  const [large, setLarge] = useState(false)
  const matches = stops.filter(stop => stop.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  return (
    <div className="contents" dir={rtl ? 'rtl' : 'ltr'}>
      <div className={active ? 'hidden' : 'contents'}><AppHeader title="Stops" /></div>
      <SearchBar label="Search stops" resultsId="stops" onQueryChange={setQuery} onActiveChange={setActive}
        className={large ? '[&_input]:text-2xl' : undefined} />
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={rtl} onChange={e => setRtl(e.target.checked)} />Right to left</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={large} onChange={e => setLarge(e.target.checked)} />Large text</label>
      </div>
      <p role="status" className={matches.length ? 'sr-only' : 'py-8 text-center'}>{matches.length ? `${matches.length} results` : 'No stops found'}</p>
      <GroupedList id="stops" className={large ? 'text-2xl' : 'text-[1.0625rem]'}>
        {matches.map(stop => <GroupedRow key={stop} className="flex min-h-13 items-center px-5">{stop}</GroupedRow>)}
      </GroupedList>
    </div>
  )
}
