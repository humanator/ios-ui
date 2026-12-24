'use client'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Stepper } from '@/components/ui/stepper'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { NativeSelect } from '@/components/ui/native-select'
import { SearchBar } from '@/components/ui/search-bar'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/ui/date-picker'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { FloatingButton } from '@/components/ui/floating-button'
import { Card } from '@/components/ui/card'

import { useFinePointer } from '@/hooks/use-fine-pointer'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Field, FieldLabel } from '@/components/ui/field'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { SwipeRow } from '@/components/ui/swipe-row'
import { TabBar } from '@/components/tab-bar'
import { tabs } from '@demo/demo-shell'
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { FormSheet, FormSheetBody } from '@/components/ui/form-sheet'
import { ContextMenu } from '@/components/ui/context-menu'

// Keep in row order with reference/macos/Controls.swift.
export default function MacControls() {
  const desktop = useFinePointer()
  const [overlay, setOverlay] = useState('')
  const close = () => setOverlay('')
  const cases = {
    primary: <Button>Save</Button>,
    secondary: <Button variant="secondary">Cancel</Button>,
    disabled: <Button disabled>Save</Button>,
    checkbox: <Checkbox />,
    checked: <Checkbox defaultChecked />,
    checkedDisabled: <Checkbox defaultChecked disabled />,
    switchOff: <Switch />,
    switchOn: <Switch defaultChecked />,
    switchDisabled: <Switch defaultChecked disabled />,
    slider: <Slider defaultValue={40} />,
    ticks: <Slider max={6} defaultValue={2} ticks />,
    sliderDisabled: <Slider defaultValue={40} disabled />,
    stepper: <Stepper min={0} max={5} defaultValue={2} />,
    minimum: <Stepper min={0} max={5} defaultValue={0} />,
    stepperDisabled: <Stepper min={0} max={5} disabled defaultValue={2} />,
    segments: <SegmentedControl aria-label="View" defaultValue="Week"
      options={['Day', 'Week', 'Month'].map(value => ({ label: value, value }))} />,
    select: <NativeSelect defaultValue="Week"><option>Day</option><option>Week</option><option>Month</option></NativeSelect>,
    search: <SearchBar label="Search" onQueryChange={() => {}} />,
    input: <Input defaultValue="Alex" />,
    placeholder: <Input placeholder="Name" />,
    textarea: <Textarea defaultValue="Notes" />,
    date: <DatePicker defaultValue="2026-06-12" />,
    time: <DatePicker type="time" defaultValue="10:30" />,
    datetime: <DatePicker type="datetime-local" defaultValue="2026-06-12T10:30" />,
    label: <Label>Name</Label>,
    separator: <Separator />,
    disclosure: <Collapsible><CollapsibleTrigger>Details</CollapsibleTrigger><CollapsibleContent>Content</CollapsibleContent></Collapsible>,
    small: <Button size="sm">Save</Button>,
    large: <Button size="lg">Save</Button>,
    mini: <Button size="xs">Save</Button>,
    destructive: <Button variant="destructive">Delete</Button>,
    ghost: <Button variant="ghost">Edit</Button>,
    link: <Button variant="link">Help</Button>,
    floating: <FloatingButton aria-label="Add" glassSource={false}>+</FloatingButton>,
    card: <Card className="w-full text-center">Details</Card>,
    outline: <Button variant="outline">Cancel</Button>,
    field: <Field><FieldLabel>Name</FieldLabel><Input defaultValue="Alex" /></Field>,
    badge: <GroupedList sidebar className="w-full"><GroupedRow className="flex items-center justify-between px-4">Inbox<Badge>4</Badge></GroupedRow></GroupedList>,
    icon: <Button size="icon" aria-label="Add">+</Button>,
    list: <GroupedList className="w-full"><GroupedRow className="px-4">Inbox</GroupedRow><GroupedRow className="px-4">Drafts</GroupedRow></GroupedList>,
    swipe: <GroupedList className="w-full"><GroupedRow><SwipeRow><span className="px-4">Inbox</span></SwipeRow></GroupedRow></GroupedList>,
    tabs: <div className="relative h-20 w-full transform-gpu"><TabBar tabs={tabs.slice(0, 2)} current="/" glassSource={false} /></div>,
  }
  return <><main id="mac-controls" data-ready={desktop || undefined} className="grid w-[720px] grid-cols-3 bg-[#f0f0f0] dark:bg-[#292929]">
    {Object.entries(cases).map(([name, control]) =>
      <div key={name} data-case={name} className="grid h-20 place-items-center overflow-hidden">
        <div className="flex w-[200px] justify-center">{control}</div>
      </div>)}
  </main>
    <Button onClick={() => setOverlay('dialog')}>Alert</Button>
    <Button onClick={() => setOverlay('sheet')}>Sheet</Button>
    <ContextMenu label="Actions" actions={['Copy', 'Paste'].map(label => ({ label, run: close }))}>Actions</ContextMenu>
    <Dialog open={overlay === 'dialog'} onOpenChange={close}>
      <DialogContent showCloseButton={false}>
        <DialogTitle>Save changes?</DialogTitle><DialogDescription>Save this document.</DialogDescription>
        <DialogFooter><Button variant="secondary" onClick={close}>Cancel</Button><Button onClick={close}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <FormSheet open={overlay === 'sheet'} onOpenChange={close}>
      <FormSheetBody title="Edit" submitLabel="Save" onSubmit={close}><Input defaultValue="Alex" /></FormSheetBody>
    </FormSheet>
  </>
}
