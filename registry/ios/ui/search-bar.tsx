'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

type SearchBarProps = {
  scopes?: { options: string[]; value: string; onChange: (scope: string) => void }
  tokens?: { label: string; remove: () => void }[]
  label: string
  placeholder?: string
  clearLabel?: string
  closeLabel?: string
  resultsId?: string
  onQueryChange: (query: string) => void
  onActiveChange?: (active: boolean) => void
  className?: string
}

/** Place after the large title in a window-scrolling list. */
export function SearchBar({
  label, placeholder = 'Search', clearLabel = 'Clear text', closeLabel = 'Close search',
  resultsId, scopes, tokens, onQueryChange, onActiveChange, className,
}: SearchBarProps) {
  const input = useRef<HTMLInputElement>(null)
  const origin = useRef<number | null>(null)
  const composing = useRef(false)
  const committed = useRef('')
  const [active, setActive] = useState(false)
  const [value, setValue] = useState('')

  useLayoutEffect(() => {
    if (origin.current === null) return
    window.scrollTo({ top: active ? 0 : origin.current, behavior: 'instant' })
    if (!active) origin.current = null
  }, [active])

  function commit(query: string) {
    if (committed.current === query) return
    committed.current = query
    onQueryChange(query)
  }

  function reset(close: boolean) {
    composing.current = false
    setValue('')
    commit('')
    if (close) {
      input.current?.blur()
      setActive(false)
      onActiveChange?.(false)
    } else {
      input.current?.focus({ preventScroll: true })
    }
  }

  return (
    <form role="search" aria-label={label} data-slot="search-bar" data-glass-ignore=""
      onSubmit={event => {
        event.preventDefault()
        if (!composing.current) input.current?.blur()
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || composing.current) return
        if (event.key === 'Backspace' && !value && event.target === input.current) tokens?.at(-1)?.remove()
        if (event.key === 'Escape' && active) {
          event.preventDefault()
          reset(true)
        }
      }}
      className={cn(
        'sticky z-30 flex flex-wrap items-center desktop:top-20 desktop:w-full touch:mb-2.5',
        active ? 'touch:top-[env(safe-area-inset-top,0px)]' : 'touch:mt-[5px] touch:top-[calc(env(safe-area-inset-top,0px)+54px)]',
        className
      )}>
      <div className="touch:glass desktop:min-h-6 desktop:gap-1 desktop:ps-1.5 desktop:bg-(--mac-field) desktop:shadow-[0_0_0_1px_var(--mac-field-edge)] flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full ps-3 ring-ring desktop:has-[:focus-visible]:ring-2 touch:dark:[--glass:rgb(30_30_32/92%)]">
        <svg aria-hidden="true" className="size-5 desktop:size-3.5 desktop:text-(--mac-placeholder) shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="8.5" cy="8.5" r="6" /><path d="m13 13 5 5" />
        </svg>
        {!!tokens?.length && <div className="flex max-w-[45%] gap-1 overflow-x-auto">
          {tokens.map(token => <button key={token.label} type="button" onClick={token.remove} aria-label={'Remove ' + token.label}
            className="rounded-lg bg-primary/15 px-2 text-sm whitespace-nowrap text-primary">{token.label} ×</button>)}
        </div>}
        <input ref={input} type="search" enterKeyHint="search" aria-label={label} aria-controls={resultsId}
          placeholder={placeholder} value={value} autoComplete="off"
          className="min-h-11 desktop:min-h-6 desktop:placeholder:text-(--mac-placeholder) desktop:text-[0.8125rem]/4 min-w-0 flex-1 appearance-none bg-transparent text-[1.0625rem] outline-none placeholder:text-muted-foreground caret-primary [&::-webkit-search-cancel-button]:hidden"
          onFocus={() => {
            if (active) return
            origin.current = window.scrollY
            setActive(true)
            onActiveChange?.(true)
          }}
          onCompositionStart={() => { composing.current = true }}
          onCompositionEnd={event => {
            if (!composing.current) return
            composing.current = false
            commit(event.currentTarget.value)
          }}
          onChange={event => {
            setValue(event.target.value)
            if (!composing.current) commit(event.target.value)
          }} />
        {value && <button type="button" aria-label={clearLabel} className="me-1 grid size-11 desktop:size-6 place-items-center rounded-full"
          onMouseDown={event => event.preventDefault()} onClick={() => reset(false)}>
          <svg aria-hidden="true" viewBox="0 0 18 18" className="size-[18px] desktop:size-3.5">
            <circle cx="9" cy="9" r="9" fill="currentColor" />
            <path d="m6 6 6 6m0-6-6 6" stroke="var(--card)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>}
      </div>
      <div className={cn('overflow-clip transition-[width,opacity] duration-200 motion-reduce:transition-none', active ? 'w-[54px] desktop:w-[34px]' : 'w-0 opacity-0')} aria-hidden={!active} inert={!active}>
        <button type="button" aria-label={closeLabel} onClick={() => reset(true)}
          className="glass ms-2.5 grid size-11 desktop:size-6 place-items-center rounded-full focus-visible:outline-offset-[-3px]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 desktop:size-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="m4 4 16 16m0-16L4 20" />
          </svg>
        </button>
      </div>
      {scopes && <div role="group" aria-label={label} className="mt-2 flex w-full rounded-full bg-muted p-0.5">
        {scopes.options.map(option => <button key={option} type="button" aria-pressed={option === scopes.value}
          className="min-h-8 flex-1 rounded-full text-sm aria-pressed:bg-card aria-pressed:shadow-sm" onClick={() => scopes.onChange(option)}>{option}</button>)}
      </div>}
    </form>
  )
}
