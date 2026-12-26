'use client'

import { useEffect, useState } from 'react'
import { Actions } from './actions'
import { tabs } from '@demo/demo-shell'
import { TabBar } from '@/components/tab-bar'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

export default function Live() {
  const [selection, setSelection] = useState('/forms')
  const [component, setComponent] = useState('')
  useEffect(() => {
    const options = new URLSearchParams(location.search)
    setComponent(options.get('component') ?? 'city')
    if (options.has('large')) document.documentElement.style.fontSize = '125%'
  }, [])

  if (!component) return null
  if (component === 'actions') return <Actions />
  if (component === 'city') return (
    <FieldGroup inset className="mt-4">
      <Field orientation="responsive">
        <FieldLabel htmlFor="city">City</FieldLabel>
        <Input id="city" placeholder="Where to?" />
      </Field>
    </FieldGroup>
  )

  return (
    <div onClickCapture={event => {
      const target = (event.target as Element).closest('a')
      if (!target) return
      event.preventDefault()
      setSelection(tabs[Array.from(event.currentTarget.querySelectorAll('a')).indexOf(target)].href)
    }}>
      <TabBar tabs={tabs} current={selection} glassSource={false} />
    </div>
  )
}
