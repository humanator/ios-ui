'use client'

import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { DEFAULT_TINT, TINT_KEY, TINTS } from '@demo/tints'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ['data-tint'] })
  return () => observer.disconnect()
}

function choose(name: string) {
  document.documentElement.dataset.tint = name
  try {
    localStorage.setItem(TINT_KEY, name)
  } catch {
    // Storage is blocked: the tint lasts until the page is reloaded.
  }
}

export function TintPicker() {
  const current = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.tint,
    () => DEFAULT_TINT
  )
  const picker = useRef<HTMLFieldSetElement>(null)
  // A tint tapped before the scripts were ready is ticked, but React never heard about it.
  useLayoutEffect(() => {
    const ticked = picker.current!.querySelector<HTMLInputElement>(':checked')?.value
    if (ticked && ticked !== DEFAULT_TINT) choose(ticked)
  }, [])
  return (
    <fieldset ref={picker} className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(4rem,1fr))] desktop:grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-x-2 gap-y-4 rounded-group bg-card p-4">
      <legend className="sr-only">Tint</legend>
      {TINTS.map((t) => (
        <label key={t.name} className="flex flex-col items-center gap-1.5 text-[0.8125rem]/[1.125rem] capitalize">
          <input
            type="radio"
            name="tint"
            value={t.name}
            checked={current === t.name}
            onChange={() => choose(t.name)}
            style={{ backgroundColor: `light-dark(${t.light}, ${t.dark})` }}
            className="size-11 appearance-none rounded-full ring-foreground ring-offset-3 ring-offset-card outline-none checked:ring-2 focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-ring"
          />
          {t.name}
        </label>
      ))}
    </fieldset>
  )
}
