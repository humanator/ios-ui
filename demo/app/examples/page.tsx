'use client'

import { stills } from '../compare/stills'
import { useEffect, useRef, useState } from 'react'
import { Delete02Icon } from '@hugeicons/core-free-icons'
import { DemoPage } from '@demo/demo-page'
import { ActionSheet } from '@/components/ui/action-sheet'
import { ContextMenu } from '@/components/ui/context-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { FormSheet, FormSheetBody } from '@/components/ui/form-sheet'
import { GroupedList, GroupedRow, SectionIndex } from '@/components/ui/grouped-list'
import { Menu } from '@/components/ui/menu'
import { PageControl } from '@/components/ui/page-control'
import { Popover } from '@/components/ui/popover'
import { PopupButton } from '@/components/ui/popup-button'
import { ProgressView } from '@/components/ui/progress-view'
import { SearchBar } from '@/components/ui/search-bar'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { SwipeRow } from '@/components/ui/swipe-row'
import { Toolbar, ToolbarGroup } from '@/components/ui/toolbar'

const apps = ['Mail', 'Files', 'Photos']
export default function Examples() {
  const [app, setApp] = useState('Mail')
  return <DemoPage title={app}>
    <SegmentedControl aria-label="Example" options={apps.map(label => ({ label, value: label }))} value={app} onValueChange={setApp} />
    <div className="mt-4 flex flex-col gap-4">
      <div hidden={app !== 'Mail'}><Mail /></div>
      {app === 'Files' && <Files />}
      {app === 'Photos' && <Photos />}
    </div>
  </DemoPage>
}

const inbox = [
  ['Ari Park', 'Ferry tickets', 'See you at the wharf at nine.'],
  ['Bella Lin', 'Weekend plans', 'The coastal track is open again.'],
  ['Charlie King', 'Studio visit', 'Can we move our meeting to Friday?'],
  ['Jo Taylor', 'Print proofs', 'The first set is ready for review.'],
  ['Sam Moss', 'Coffee tomorrow?', 'I found a new place near the station.'],
]
function Mail() {
  const [messages, setMessages] = useState(inbox)
  const [selection, setSelection] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('All')
  const [sender, setSender] = useState('')
  const shown = messages.filter(([name, subject, text]) => (!sender || name === sender) &&
    (scope === 'Subject' ? subject : [name, subject, text].join(' ')).toLowerCase().includes(query.toLowerCase()))
  function remove(names: string[]) {
    setMessages(messages.filter(([name]) => !names.includes(name)))
    setSelection(selection.filter(name => !names.includes(name)))
  }
  return <div className="space-y-4">
    <SearchBar label="Search mail" onQueryChange={setQuery} scopes={{ options: ['All', 'Subject'], value: scope, onChange: setScope }}
      tokens={sender ? [{ label: sender, remove: () => setSender('') }] : []} />
    {shown.length ? <>
      <SectionIndex sections={shown.map(([name]) => ({ letter: name[0], id: name.split(' ')[0] }))} />
      <GroupedList className="me-6">
        {shown.map(([name, subject, text]) => {
          const selected = selection.includes(name)
          const toggle = () => setSelection(selected ? selection.filter(item => item !== name) : [...selection, name])
          const trash = { label: 'Delete', icon: Delete02Icon, destructive: true, run: () => remove([name]) }
          return <GroupedRow key={name} id={name.split(' ')[0]} className="scroll-mt-52">
            <SwipeRow trail={{ ...trash, tone: 'red' }}>
              <ContextMenu label={name} actions={[{ label: selected ? 'Deselect' : 'Select', run: toggle },
                { label: 'Search', children: [{ label: 'From ' + name, run: () => setSender(name) }] }, 'separator', trash]}>
                <button className="w-full px-4 py-3 text-start aria-pressed:bg-primary/10" aria-pressed={selected} onClick={toggle}>
                  <strong className="block">{selected && '✓ '}{name}</strong>{subject}
                  <span className="block truncate text-sm text-muted-foreground">{text}</span>
                </button>
              </ContextMenu>
            </SwipeRow>
          </GroupedRow>
        })}
      </GroupedList>
    </> : <EmptyState title="No Messages" description="Try a different search or restore the inbox." />}
    <Toolbar label="Messages" className="touch:bottom-24">
      <ToolbarGroup><button disabled={!selection.length} onClick={() => remove(selection)}>Delete ({selection.length})</button></ToolbarGroup>
      <div className="flex-1" />
      <ToolbarGroup><button onClick={() => { setMessages(inbox); setSelection([]); setSender('') }}>Restore</button></ToolbarGroup>
    </Toolbar>
  </div>
}

const documents = [
  { name: 'Ferry tickets.pdf', size: 320 }, { name: 'Itinerary.txt', size: 8 }, { name: 'Harbour map.pdf', size: 640 },
]
function Files() {
  const [files, setFiles] = useState(documents)
  const [sort, setSort] = useState('Name')
  const [file, setFile] = useState<typeof documents[number]>()
  const [editing, setEditing] = useState(false)
  const [tag, setTag] = useState('Travel')
  const options = ['Name', 'Size']
  return <>
    <div className="flex items-center justify-between">
      <PopupButton label="Sort by" options={options} value={sort} onValueChange={setSort} />
      <Popover trigger="Info" title="On My iPhone">{files.length} files · {files.reduce((sum, item) => sum + item.size, 0)} KB</Popover>
      <Menu label="Actions" actions={[
        { label: 'Sort by', children: options.map(label => ({ label, run: () => setSort(label) })) },
        { label: 'Edit folder', run: () => setEditing(true) }, 'separator',
        { label: 'Remove all', destructive: true, disabled: !files.length, run: () => { setFiles([]); setFile(undefined) } },
      ]}>Actions</Menu>
    </div>
    <h2 className="mb-3 font-semibold">{tag}</h2>
    {files.length ? <GroupedList>
      {[...files].sort((a, b) => sort === 'Size' ? b.size - a.size : a.name.localeCompare(b.name)).map(item =>
        <GroupedRow key={item.name}>
          <button className="w-full p-3 text-start aria-pressed:bg-primary/10" aria-pressed={item === file} onClick={() => setFile(item)}>
            {item.name}<span className="block text-sm text-muted-foreground">{item.size} KB</span>
          </button>
        </GroupedRow>)}
    </GroupedList> : <EmptyState title="No Files"><button className="text-primary" onClick={() => setFiles(documents)}>Restore files</button></EmptyState>}
    {file && <article className="rounded-group bg-card p-4">
      <h2 className="font-semibold">{file.name}</h2>
      <p>{file.size} KB · {tag}</p>
      <button className="min-h-11 text-primary" onClick={() => setFile(undefined)}>Close details</button>
    </article>}
    <FormSheet detents open={editing} onOpenChange={setEditing}>
      <FolderEditor name={tag} save={name => { setTag(name); setEditing(false) }} />
    </FormSheet>
  </>
}

function FolderEditor({ name, save }: { name: string; save: (name: string) => void }) {
  const [draft, setDraft] = useState(name)
  return <FormSheetBody title="Edit folder" submitLabel="Save" submitDisabled={!draft.trim()} onSubmit={() => save(draft.trim())}>
    <label className="flex items-center justify-between gap-2 rounded-group bg-card p-3">
      Name
      <input className="min-w-0 text-end" value={draft} onChange={event => setDraft(event.target.value)} />
    </label>
  </FormSheetBody>
}

type Photo = { src: string; title: string }
const album: Photo[] = ['light-native-city', 'dark-native-city', 'light-native-tabs', 'dark-native-tabs']
  .map(key => ({ src: stills[key], title: key.replaceAll('-', ' · ') }))
function Photos() {
  const [photos, setPhotos] = useState(album)
  const [page, setPage] = useState(0)
  const [loaded, setLoaded] = useState('')
  const local = useRef(new Set<string>())
  useEffect(() => {
    const urls = local.current
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [])
  const photo = photos[page]
  if (!photo) return <EmptyState title="No Photos"><button className="text-primary" onClick={() => setPhotos(album)}>Restore album</button></EmptyState>
  return <>
    <label className="relative self-end text-primary focus-within:ring-2">Add photos
      <input type="file" accept="image/*" multiple className="absolute inset-0 size-full opacity-0" onChange={event => {
        const added = Array.from(event.target.files ?? []).map(file => {
          const src = URL.createObjectURL(file)
          local.current.add(src)
          return { src, title: file.name }
        })
        if (added.length) {
          setPage(photos.length)
          setPhotos([...photos, ...added])
        }
        event.target.value = ''
      }} />
    </label>
    <figure className="relative overflow-hidden rounded-group bg-card">
      {loaded !== photo.src && <div className="absolute inset-1/2"><ProgressView label="Loading photo" /></div>}
      <img key={photo.src} className="h-[42dvh] w-full object-contain" src={photo.src} alt={photo.title} onLoad={() => setLoaded(photo.src)} onError={() => setLoaded(photo.src)} />
      <figcaption className="p-2 text-center text-sm capitalize">{photo.title}</figcaption>
    </figure>
    <ProgressView label="Album progress" value={(page + 1) / photos.length} />
    <PageControl count={photos.length} page={page} onPageChange={setPage} />
    <div className="flex justify-between">
      <span>{page + 1} of {photos.length}</span>
      <ActionSheet trigger="Delete" title="Delete photo?" message="This removes the photo from the album."
        actions={[{ label: 'Delete Photo', destructive: true, run: () => {
          if (local.current.delete(photo.src)) URL.revokeObjectURL(photo.src)
          setPhotos(photos.filter(item => item !== photo))
          setPage(Math.max(0, page - 1))
        } }]} />
    </div>
  </>
}
