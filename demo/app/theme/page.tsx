import Link from 'next/link'
import { GlassStripes } from '@demo/glass-stripes'
import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'
import { FinePointer } from '@demo/fine-pointer'
import { TintPicker } from '@demo/tint-picker'

/** Every colour the theme defines, except the chart and sidebar ones that shadcn expects. */
const colors = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'warning',
  'success',
  'border',
  'input',
  'ring',
  'tab-text',
  'tab-selected',
  'sheet',
  'sheet-card',
  'grabber',
  'overlay',
  'swiped',
  'swipe-green',
  'swipe-red',
  'glass',
  'glass-edge',
]

const sizes = [
  ['Large title', '34px', 'text-[2.125rem]/[2.5625rem] font-bold'],
  ['Body', '17px', 'text-[1.0625rem]/[1.375rem]'],
  ['Subheadline', '15px', 'text-[0.9375rem]/[1.25rem]'],
  ['Footnote', '13px', 'text-[0.8125rem]/[1.125rem]'],
  ['Tab label', '10px', 'text-[0.625rem]/[0.75rem] font-semibold'],
]

export default function ThemePage() {
  return (
    <DemoPage title="Theme" subtitle="Light and dark follow your device">
      <Example title="Tint" items="theme">
        <TintPicker />
      </Example>
      <Example title="Colours" items="theme">
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 rounded-group bg-card p-4 text-[0.8125rem]/[1.125rem]">
          {colors.map((name) => (
            <li key={name} className="flex flex-wrap items-center gap-2">
              <span
                data-testid={`color-${name}`}
                style={{ backgroundColor: `var(--${name})` }}
                className="size-8 shrink-0 rounded-full ring-1 ring-border"
              />
              <span className="[overflow-wrap:normal]">{name}</span>
            </li>
          ))}
        </ul>
      </Example>
      <div className="desktop:hidden">
        <Example title="Tab bar glass" items="tab-bar">
          <p className="text-sm text-muted-foreground">Scroll the stripes behind the tab bar to see the edges bend.</p>
          <GlassStripes />
        </Example>
      </div>
      <Example title="Text sizes" items="theme">
        <ul className="flex flex-col gap-3 rounded-group bg-card p-4">
          {sizes.map(([name, size, className]) => (
            <li key={name} className={className}>
              {name}, {size}
            </li>
          ))}
        </ul>
      </Example>
      <Example title="Pointer" items="use-fine-pointer">
        <p className="rounded-group bg-card p-4">
          Mouse or trackpad: <FinePointer />
        </p>
      </Example>
      <Link href="/compare" className="text-primary underline">Compare native and web controls</Link>
    </DemoPage>
  )
}
