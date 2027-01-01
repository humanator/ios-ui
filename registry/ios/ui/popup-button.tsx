'use client'

import { Menu } from '@base-ui/react/menu'
import { MenuPanel, menuRow, menuTriggerMotion } from '@/components/ui/menu'

export function PopupButton({ label, options, value, onValueChange }: {
  label: string
  options: readonly string[]
  value: string
  onValueChange: (value: string) => void
}) {
  return <Menu.Root>
    <Menu.Trigger data-slot="popup-button" aria-label={label + ', ' + value}
      className={menuTriggerMotion + " inline-flex min-h-11 items-center gap-2 text-primary active:opacity-50 desktop:min-h-6 desktop:rounded-lg desktop:bg-card desktop:px-2 desktop:shadow-sm"}>
      {value}<svg aria-hidden width="12" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="m2 6 4-4 4 4M2 10l4 4 4-4" /></svg>
    </Menu.Trigger>
    <MenuPanel>
      <Menu.RadioGroup value={value} onValueChange={onValueChange}>
        {options.map(option => <Menu.RadioItem closeOnClick key={option} value={option} className={menuRow}>
          <span aria-hidden className="w-4">{value === option && '✓'}</span>{option}
        </Menu.RadioItem>)}
      </Menu.RadioGroup>
    </MenuPanel>
  </Menu.Root>
}
