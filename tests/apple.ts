import type { Page } from '@playwright/test'
import { swipe } from './touch'

type Value = string | { light?: string; dark?: string } // a missing mode isn't checked

export type AppleCheck = {
  id: string // "Large button: height"
  source: string // native reference or Figma page and layer
  on: 'iphone' | 'desktop'
  path: string
  prepare?: (page: Page) => Promise<void> // open a sheet, swipe a row
  target: string // CSS selector
  pseudo?: '::placeholder' | '::before'
  property: string // 'width', 'height' or a CSS property
  apple: Value
  known?: { ours: Value; webForcesIt: boolean; note: string }
}

/** What a check expects to measure: our own value where it's known to differ, otherwise Apple's. */
export function expected({ apple, known }: AppleCheck, mode: 'light' | 'dark') {
  const pick = (value?: Value) => (typeof value === 'object' ? value[mode] : value)
  return pick(known?.ours) ?? pick(apple)
}

/** Several checks on one element. Each value is the property, then Apple's value, then any known difference. */
function measure(
  { name, ...where }: { name: string } & Pick<AppleCheck, 'source' | 'on' | 'path' | 'prepare' | 'target' | 'pseudo'>,
  values: Record<string, [property: string, apple: Value, known?: AppleCheck['known']]>
): AppleCheck[] {
  return Object.entries(values).map(([label, [property, apple, known]]) => ({ id: `${name}: ${label}`, ...where, property, apple, known }))
}

const desktop = { on: 'desktop', path: './compare/mac/', source: 'macOS 27.3, SwiftUI / AppKit' } as const
const forms = { on: 'iphone', path: './forms/' } as const
const controls = { on: 'iphone', path: './' } as const
const openSheet = (page: Page) => page.getByRole('button', { name: 'New trip' }).click()
const openDialog = (page: Page) => page.getByRole('button', { name: 'Open dialog' }).click()
const swipeFirstRow = (page: Page) => swipe(page.getByTestId('packing-list').getByRole('listitem').first(), { dx: -100 })

const sheet = { on: 'iphone', path: './forms/', prepare: openSheet, source: 'Sheets, Inspector' } as const
const dialog = { on: 'iphone', path: './forms/', prepare: openDialog, source: 'iOS 27.2, SwiftUI alert' } as const
const swiped = { on: 'iphone', path: './lists/', prepare: swipeFirstRow, source: 'iOS 27.2, SwiftUI List.swipeActions' } as const
const openMenu = async (page: Page) => {
  await page.getByRole('button', { name: 'Actions for Harbour ferry' }).press('Enter')
  await page.getByRole('menu').waitFor()
}
const menu = { on: 'iphone', path: './lists/', prepare: openMenu, source: 'iOS 27.3, SwiftUI contextMenu' } as const
const separator = { light: 'rgb(60 60 67 / 12%)', dark: 'rgb(84 84 88 / 50%)' }
const tint = { light: '#0088ff', dark: '#0091ff' }

/** Apple's values, read from its library. Its 590 and 510 weights are 600 and 500 in CSS. */
export const CHECKS: readonly AppleCheck[] = [
  ...measure(
    { name: 'Card', source: 'iOS 27.2, GroupBox', ...controls, target: '[data-slot=card]' },
    { fill: ['background-color', { light: '#f2f2f7', dark: '#1c1c1e' }], inset: ['padding-top', '16px'], 'body size': ['font-size', '17px'], gap: ['row-gap', '2px'] }
  ),
  ...measure(
    { name: 'Card heading', source: 'iOS 27.2, GroupBox', ...controls, target: '[data-slot=card-title]' },
    { weight: ['font-weight', '600'], size: ['font-size', '17px'] }
  ),
  ...measure(
    { name: 'List badge', source: 'iOS 27.2, List.badge', ...controls, target: '[data-testid=badge-default]' },
    { size: ['font-size', '17px'], colour: ['color', { light: 'rgb(60 60 67 / 60%)', dark: 'rgb(235 235 245 / 60%)' }], fill: ['background-color', 'transparent'] }
  ),
  ...measure(
    { name: 'Disclosure row', source: 'iOS 27.2, DisclosureGroup', ...controls, target: '[data-slot=collapsible-trigger]' },
    { height: ['height', '52px'], inset: ['padding-left', '20px'], size: ['font-size', '17px'] }
  ),
  ...measure(
    { name: 'Field row', source: 'iOS 27.2, Form with LabeledContent', ...forms, target: '[data-slot=field]:has(> #city)' },
    { height: ['height', '52px'] }
  ),
  ...measure(
    { name: 'Field label', source: 'iOS 27.2, LabeledContent', ...forms, target: '[for=city]' },
    { size: ['font-size', '17px'], weight: ['font-weight', '400'] }
  ),
  ...measure(
    { name: 'Field note', source: 'iOS 27.2, Section footer', ...forms, target: '[data-slot=field-description]' },
    { size: ['font-size', '13px'] }
  ),
  ...measure(
    { name: 'Editor row', source: 'iOS 27.2, TextEditor inside Form', ...forms, target: '[aria-label=Notes]' },
    { height: ['height', '68px'], size: ['font-size', '17px'], 'line height': ['line-height', '22px'] }
  ),
  ...measure(
    { name: 'Status message', source: 'Reference app, glass status overlay', on: 'iphone', path: './lists/',
      prepare: (page) => page.getByRole('button', { name: 'Success' }).click(), target: '[data-sonner-toast]' },
    { height: ['height', '52px'], inset: ['padding-left', '20px'] }
  ),
  ...measure(
    { name: 'Large button', source: 'iOS 27.2, Button, Large', ...controls, target: '[data-testid=button-lg]' },
    { height: ['height', '50px'], 'text size': ['font-size', '17px'], 'text weight': ['font-weight', '400'] }
  ),
  ...measure(
    { name: 'Small button', source: 'iOS 27.2, Button, Medium', ...controls, target: '[data-testid=button-sm]' },
    { height: ['height', '34px'], 'text size': ['font-size', '15px'] }
  ),
  ...measure({ name: 'Extra small button', source: 'iOS 27.2, Button, Small', ...controls, target: '[data-testid=button-xs]' }, { height: ['height', '28px'] }),
  ...measure(
    { name: 'Button lg', source: 'iOS 27 Figma, Buttons 5:108579', ...controls, target: '[data-testid=button-lg]' },
    { 'leading padding': ['padding-inline-start', '20px'], 'trailing padding': ['padding-inline-end', '20px'], 'line height': ['line-height', '22px'] }
  ),
  ...measure(
    { name: 'Button sm', source: 'iOS 27 Figma, Buttons 5:108603', ...controls, target: '[data-testid=button-sm]' },
    { 'leading padding': ['padding-inline-start', '14px'], 'trailing padding': ['padding-inline-end', '14px'], 'line height': ['line-height', '20px'] }
  ),
  ...measure(
    { name: 'Button xs', source: 'iOS 27 Figma, Buttons 5:108627', ...controls, target: '[data-testid=button-xs]' },
    { 'leading padding': ['padding-inline-start', '10px'], 'trailing padding': ['padding-inline-end', '10px'], 'line height': ['line-height', '20px'] }
  ),
  ...measure(
    { name: 'Primary button', source: 'iOS 27.2, Button, Prominent', ...controls, target: '[data-testid=button-default]' },
    { height: ['height', '50px'], background: ['background-color', tint], text: ['color', '#fff'] }
  ),
  ...measure(
    { name: 'Secondary button', source: 'iOS 27.2, Button, Bordered', ...controls, target: '[data-testid=button-secondary]' },
    { background: ['background-color', { light: 'rgb(118 118 128 / 16%)', dark: 'rgb(118 118 128 / 32%)' }] }
  ),
  ...measure(
    { name: 'Disabled button', source: 'iOS 27.2, Button, Disabled', ...controls, target: '[data-testid=button-disabled]' },
    {
      opacity: ['opacity', '1'],
      background: ['background-color', { light: 'rgb(118 118 128 / 16%)', dark: 'rgb(118 118 128 / 32%)' }],
      text: ['color', { light: 'rgb(60 60 67 / 22%)', dark: 'rgb(235 235 245 / 22%)' }],
    }
  ),
  ...measure(
    { name: 'Destructive button', source: 'iOS 27 Figma, Colors, Accents 509:77596', ...controls, target: '[data-testid=button-destructive]' },
    { text: ['color', { light: '#ff383c', dark: '#ff4245' }] }
  ),
  ...measure(
    { name: 'Switch track', source: 'iOS 27.3, SwiftUI Toggle', ...controls, target: '[data-slot=switch] > input + span' },
    { width: ['width', '62px'], height: ['height', '28px'] }
  ),
  ...measure(
    { name: 'Switch thumb', source: 'iOS 27.3, SwiftUI Toggle', ...controls, target: '[data-slot=switch] [data-slot=glass-lens]' },
    { width: ['width', '36px'], height: ['height', '24px'] }
  ),
  ...measure(
    { name: 'Slider track', source: 'iOS 27.3, SwiftUI Slider', ...controls, target: '[data-slot=slider] > input + span' },
    { height: ['height', '6px'] }
  ),
  ...measure(
    { name: 'Stepper', source: 'iOS 27.3, SwiftUI Stepper', ...controls, target: '[data-slot=stepper] > input + span' },
    { width: ['width', '93px'], height: ['height', '32px'], fill: ['background-color', { light: 'rgb(60 60 67 / 9%)', dark: 'rgb(235 235 245 / 8%)' }] }
  ),
  ...measure(
    { name: 'Segmented track', source: 'iOS 27.3, segmented picker', ...controls, target: '[data-slot=segmented-control] > span' },
    { height: ['height', '32px'] }
  ),
  ...measure(
    { name: 'Segmented selection', source: 'iOS 27.3, segmented picker', ...controls, target: '[data-slot=segmented-control] [data-slot=glass-lens]' },
    { height: ['height', '28px'] }
  ),
  // Safari layers fitted to native composites on plain and grouped surfaces. See reference/README.md.
  ...measure(
    { name: 'Segmented track', source: 'iOS 27.3, segmented picker', ...controls, target: '[data-slot=segmented-control] > span' },
    { fill: ['background-color', { light: 'rgb(118 118 127 / 12%)', dark: 'rgb(117 117 129 / 24%)' }] }
  ),
  ...measure(
    { name: 'Segmented selection', source: 'iOS 27.3, segmented picker', ...controls, target: '[data-slot=segmented-control] [data-slot=glass-lens] > span:first-child' },
    { fill: ['background-color', { light: '#fff', dark: 'rgb(234 234 244 / 30%)' }] }
  ),
  ...['date', 'time', 'datetime-local'].flatMap(type => measure(
    { name: `Compact ${type}`, source: 'iOS 27.3, DatePicker', ...forms, target: `[data-slot=date-picker][type=${type}]` },
    { fill: ['background-color', { light: 'rgb(120 120 128 / 12%)', dark: 'rgb(119 119 129 / 24%)' }] }
  )),
  ...measure({ name: 'Compact date', source: 'iOS 27.3, DatePicker', ...forms, target: 'input[name=date]' }, { height: ['height', '34px'] }),
  ...measure({ name: 'Compact time', source: 'iOS 27.3, DatePicker', ...forms, target: 'input[name=time]' }, { height: ['height', '36px'] }),
  ...measure(
    {
      name: 'Enabled switch', source: 'iOS 27 Figma, Toggles 5433:19060 and 5433:20196', ...controls,
      prepare: (page) => page.getByRole('switch', { name: 'Silent mode' }).check(),
      target: '[data-slot=switch] > input:checked + span',
    },
    { fill: ['background-color', { light: '#34c759', dark: '#30d158' }] }
  ),
  ...measure(
    { name: 'Green accent', source: 'iOS 27 Figma, Colors, Accents 509:77596', on: 'iphone', path: './theme/', target: '[data-testid=color-swipe-green]' },
    { fill: ['background-color', { light: '#34c759', dark: '#30d158' }] }
  ),
  ...measure(
    { name: 'Row separator', source: 'iOS 27.2, UIColor.separator', on: 'iphone', path: './lists/', target: '[data-slot=grouped-row]:nth-child(2)', pseudo: '::before' },
    { stroke: ['background-color', separator] }
  ),
  ...measure(
    { name: 'Checkbox', source: 'iOS 27.2, List selection circle', ...controls, target: '[data-testid=checkbox]' },
    {
      width: ['width', '22px'],
      height: ['height', '22px'],
      'corner radius': ['border-top-left-radius', '100px'],
      'outline colour': ['border-top-color', { light: '#c5c5c7', dark: '#5a5a5e' }],
    }
  ),
  ...measure(
    { name: 'Separator', source: 'iOS 27.2, UIColor.separator', ...controls, target: '[data-testid=separator]' },
    { colour: ['background-color', separator] }
  ),

  ...measure(
    { name: 'Tab bar', source: 'Tab Bars, iPhone, 4 tabs', ...controls, target: '[data-slot=tab-bar]' },
    { height: ['height', '62px'], width: ['width', '360px'] }
  ),
  ...measure(
    { name: 'Tab', source: 'Tab Bars, iPhone', ...controls, target: '[data-slot=tab-bar] a:not([aria-current])' },
    {
      height: ['height', '54px'],
      'label size': ['font-size', '10px'],
      'label weight': ['font-weight', '600'],
      'label colour': ['color', { light: '#1a1a1a' }],
    }
  ),
  ...measure(
    { name: 'Selected tab', source: 'Tab Bars, iPhone', ...controls, target: '[data-slot=tab-bar] [aria-current=page]' },
    { label: ['color', tint, {
      ours: { light: 'oklch(from #0088ff min(l, 0.38) min(c, 0.14) h / 1)', dark: 'oklch(from #0091ff max(l, 0.81) min(c, 0.14) h / 1)' },
      webForcesIt: false,
      note: 'Bound selected tint lightness for small text over moving backgrounds.',
    }] }
  ),
  ...measure(
    { name: 'Selection pill', source: 'iOS 27.2, TabView', ...controls, target: '[data-slot=tab-selection]' },
    { height: ['height', '54px'], width: ['width', '97px'] }
  ),
  ...measure(
    { ...desktop, name: 'Mac button', target: '[data-case=primary] button' },
    { height: ['height', '24px'], size: ['font-size', '13px'], background: ['background-color', '#007bff'] }
  ),
  ...measure(
    { ...desktop, name: 'Mac text field', target: '[data-case=input] input' },
    { height: ['height', '24px'], fill: ['background-color', { light: '#fff', dark: '#171717' }] }
  ),
  ...measure(
    { ...desktop, name: 'Mac checkbox', target: '[data-slot=checkbox]' },
    { height: ['height', '16px'], radius: ['border-radius', '5.5px'] }
  ),
  ...measure(
    { ...desktop, name: 'Mac switch', target: '[data-slot=switch]' },
    { width: ['width', '54px'], height: ['height', '24px'] }
  ),
  ...measure(
    { ...desktop, name: 'Mac slider thumb', target: '[data-slot=slider] [data-slot=glass-lens]' },
    { width: ['width', '20px'], height: ['height', '16px'] }
  ),
  ...measure(
    { ...desktop, name: 'Mac stepper', target: '[data-slot=stepper]' },
    { width: ['width', '20px'], height: ['height', '24px'] }
  ),
  ...measure(
    { ...desktop, name: 'Mac segmented picker', target: '[data-slot=segmented-control]' },
    { height: ['height', '24px'] }
  ),
  ...measure(
    { name: 'Tab bar with a mouse', source: 'macOS 27.3, NSTabViewController', on: 'desktop', path: './', target: '[data-slot=tab-bar]' },
    { height: ['height', '24px'] }
  ),
  ...measure(
    { name: 'Tab with a mouse', source: 'macOS 27.3, NSTabViewController', on: 'desktop', path: './', target: '[data-slot=tab-bar] a:not([aria-current])' },
    { height: ['height', '24px'], 'label size': ['font-size', '13px'] }
  ),

  ...measure(
    { name: 'Large title', source: 'Toolbars, Large Title', on: 'iphone', path: './lists/', target: 'h1' },
    { 'text size': ['font-size', '34px'], 'line height': ['line-height', '41px'], 'text weight': ['font-weight', '700'] }
  ),
  ...measure(
    { name: 'Subtitle', source: 'iOS 27.2, navigationSubtitle', on: 'iphone', path: './lists/', target: 'h1 + div' },
    { 'text size': ['font-size', '11px'], 'line height': ['line-height', '13px'], 'text weight': ['font-weight', '500'] }
  ),
  ...measure(
    { name: 'Collapsed title', source: 'iOS 27.2, title with subtitle', on: 'iphone', path: './lists/', target: '[data-slot=bar-title]' },
    { 'text size': ['font-size', '15px'], 'line height': ['line-height', '18px'], 'text weight': ['font-weight', '600'] }
  ),

  ...measure({ name: 'Swiped row', ...swiped, target: '[data-swiped] > div' }, { background: ['background-color', { light: '#e5e5ea' }] }),
  ...measure({ name: 'Swipe button', ...swiped, target: '[data-swiped] > button:last-child' }, { 'label size': ['font-size', '13px'] }),
  ...measure(
    { name: 'Swipe action pill', ...swiped, target: '[data-swiped] > button:last-child' },
    { width: ['width', '87px'], height: ['height', '44px'], 'red background': ['background-color', { light: '#ff383c', dark: '#ff4245' }] }
  ),

  ...measure(
    { name: 'Sheet', ...sheet, target: '[role=dialog]' },
    { 'top corner radius': ['border-top-left-radius', '34px'], 'bottom corner radius': ['border-bottom-left-radius', '58px'] }
  ),
  ...measure({ name: 'Sheet', ...sheet, target: ':has(> [role=dialog])' }, { 'gap at the sides': ['padding-left', '6px'] }),
  ...measure(
    { name: 'Sheet grabber', ...sheet, source: 'iOS 27.2, SwiftUI sheet', target: '[role=dialog] .bg-grabber' },
    { width: ['width', '58px'], height: ['height', '5px'], colour: ['background-color', { light: '#ccc' }] }
  ),
  ...measure(
    { name: 'Sheet button', ...sheet, source: 'Toolbars, Top - Sheet', target: '[role=dialog] [aria-label=Save]' },
    { width: ['width', '44px'], height: ['height', '44px'] }
  ),
  ...measure(
    { name: 'Sheet title', ...sheet, source: 'Toolbars, Top - Sheet', target: '[role=dialog] h2' },
    { 'text size': ['font-size', '17px'], 'text weight': ['font-weight', '600'] }
  ),
  ...measure({ name: 'Sheet dimming', ...sheet, target: '.bg-overlay' }, { colour: ['background-color', { light: 'rgb(0 0 0 / 20%)' }] }),
  ...measure(
    { name: 'Sheet field', ...sheet, source: 'iOS 27.2, SwiftUI Form', target: '[role=dialog] :has(> [for=trip-name])' },
    { height: ['height', '52px'], 'text size': ['font-size', '17px'] }
  ),
  ...measure(
    { name: 'Sheet field placeholder', ...sheet, source: 'iOS 27.2, SwiftUI Form', target: '#trip-name', pseudo: '::placeholder' },
    { colour: ['color', { light: 'rgb(60 60 67 / 30%)', dark: 'rgb(235 235 245 / 30%)' }] }
  ),

  ...measure(
    { name: 'Dialog on a phone', ...dialog, target: '[data-slot=dialog-content]' },
    { width: ['width', '320px'], 'corner radius': ['border-top-left-radius', '34px'], padding: ['padding-left', '16px'] }
  ),
  ...measure({ name: 'Dialog title', ...dialog, target: '[data-slot=dialog-title]' }, { 'text size': ['font-size', '17px'] }),
  ...measure({ name: 'Dialog description', ...dialog, target: '[data-slot=dialog-description]' }, { 'text size': ['font-size', '15px'] }),
  ...measure(
    { name: 'Dialog dimming', ...dialog, target: '[data-slot=dialog-overlay]' },
    { colour: ['background-color', { light: 'rgb(0 0 0 / 20%)' }] }
  ),

  ...measure(
    { name: 'Context menu', ...menu, target: '[data-slot=context-menu-content]' },
    { width: ['width', '250px'], height: ['height', '209px'], 'corner radius': ['border-top-left-radius', '34px'] }
  ),
  ...measure(
    { name: 'Context menu action', ...menu, target: '[data-slot=context-menu-item]' },
    {
      height: ['height', '42px'],
      'text size': ['font-size', '17px'],
      'text weight': ['font-weight', '400'],
      highlight: ['background-color', { light: 'rgb(0 0 0 / 13%)', dark: 'rgb(255 255 255 / 13%)' }],
      'highlight radius': ['border-top-left-radius', '21px'],
    }
  ),
  ...measure(
    { name: 'Disabled context menu action', ...menu, target: '[data-slot=context-menu-item][data-disabled]' },
    { colour: ['color', { light: 'rgb(60 60 67 / 30%)', dark: 'rgb(235 235 245 / 30%)' }] }
  ),
  ...measure(
    { name: 'Destructive context menu action', ...menu, target: '[data-slot=context-menu-item]:last-child' },
    { colour: ['color', { light: '#ff383c', dark: '#ff4245' }] }
  ),
  ...measure(
    { name: 'Lifted list row', ...menu, target: '[data-slot=context-menu-preview] > *' },
    { width: ['width', '370px'], fill: ['background-color', { light: '#fff', dark: '#2c2c2e' }], 'corner radius': ['border-top-left-radius', '26px'] }
  ),
  ...measure(
    { name: 'Context menu dimming', ...menu, target: '[data-slot=context-menu-overlay]' },
    { colour: ['background-color', { light: 'rgb(0 0 0 / 20%)', dark: 'rgb(0 0 0 / 48%)' }] }
  ),

  ...measure(
    { name: 'Secondary text', source: 'iOS 27.2, UIColor.secondaryLabel', on: 'iphone', path: './lists/', target: 'h1 + div' },
    { colour: ['color', { light: 'rgb(60 60 67 / 60%)', dark: 'rgb(235 235 245 / 60%)' }] }
  ),
  ...measure(
    { name: 'Warning text', source: 'iOS 27 Figma, Colors, Accents 509:77596', on: 'iphone', path: './theme/', target: '[data-testid=color-warning]' },
    { colour: ['background-color', { light: '#ff8d28', dark: '#ff9230' }] }
  ),
  ...measure(
    { name: 'Control outline', source: 'iOS 27.2, UIColor.separator', on: 'iphone', path: './forms/', target: '#arrival' },
    { colour: ['border-top-color', separator] }
  ),
  ...measure(
    {
      name: 'Default tint',
      source: 'iOS 27 Figma, Colors, Accents 509:77596',
      ...controls,
      prepare: (page) => page.evaluate(() => document.documentElement.removeAttribute('data-tint')),
      target: '[data-testid=button-default]',
    },
    { colour: ['background-color', tint] }
  ),
  ...measure(
    { name: 'Page', source: 'iOS 27 Figma, Grouped backgrounds 5532:8370', on: 'iphone', path: './lists/', target: 'body' },
    { background: ['background-color', { light: '#f2f2f7', dark: '#000' }] }
  ),
  ...measure(
    { name: 'List', source: 'iOS 27 Figma, Grouped backgrounds 5532:8370', on: 'iphone', path: './lists/', target: '[data-testid=packing-list]' },
    { background: ['background-color', { light: '#fff', dark: '#1c1c1e' }] }
  ),
  ...measure(
    { name: 'List divider', source: 'Lists, Row', on: 'iphone', path: './lists/', target: '[data-slot=grouped-row]:nth-child(2)', pseudo: '::before' },
    { 'gap on the left': ['left', '16px'], 'gap on the right': ['right', '16px'] }
  ),

  ...measure(
    { name: 'Select', source: 'iOS 27.2, SwiftUI menu picker', on: 'iphone', path: './forms/', target: '#transport' },
    { height: ['height', '44px'], outline: ['border-top-width', '0px'], 'text colour': ['color', tint] }
  ),
  ...measure(
    { name: 'Select in a sheet', ...sheet, source: 'iOS 27.2, SwiftUI Form menu picker', target: '#trip-type' },
    {
      'text size': ['font-size', '17px'],
      'text weight': ['font-weight', '400'],
      'text colour': ['color', { light: '#000', dark: '#fff' }],
    }
  ),
]

/** The list of known differences, as docs/apple-differences.md. */
export function differencesMarkdown(checks: readonly AppleCheck[]) {
  const show = (value: Value) =>
    typeof value === 'string' ? value : [value.light && `${value.light} (light)`, value.dark && `${value.dark} (dark)`].filter(Boolean).join(', ')
  const rows = checks.flatMap(({ id, apple, known }) =>
    known ? [`| ${id} | ${show(apple)} | ${show(known.ours)} | ${known.webForcesIt ? 'Yes' : 'No'} | ${known.note} |`] : []
  )
  return `# Differences from Apple

Generated from \`tests/apple.ts\` by \`npx vitest run -u\`. Don't edit it.

The target is iOS 27. We check ${checks.length} measurements on a 402px wide iPhone unless noted.
The [native reference](../reference/README.md) takes precedence over [Apple’s iOS 27 Figma library](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/iOS-and-iPadOS-27--Community-).
See [tokens and component coverage](ios-27-figma.md) for kit differences and gaps.

${rows.length ? `${rows.length} ${rows.length === 1 ? 'measurement differs' : 'measurements differ'}.

| What | Apple | Ours | Does the web force it? | Note |
| --- | --- | --- | --- | --- |
${rows.join('\n')}` : 'No known differences in the measured properties.'}

## What isn't compared

- A list's corner radius, because the library doesn't draw a whole list. Its row height and text size come from the
  app, not the component.
- Swipe thresholds interpolate native samples. Interrupted returns sample the visible offset and recent drag velocity. CSS approximates the spring between samples.
- A select's open menu, because the phone draws it.
- Extra badge styles, card accessories and validation messages are web extensions.
- Sonner uses the reference app's glass status overlay. Its timing and stacking are specific to Sonner.
- A context menu's hold times, movement limits and motion. The native reference records them.
- Desktop pixels, gestures and motion are compared separately in the [macOS capture suite](../reference/macos/README.md).

## What a web page can't copy

- Liquid Glass bends the light behind it. Ours blurs and tints it instead.
- The pressed lens of a desktop switch or slider doesn't bend the track beneath it. AppKit's narrows the track and adds coloured fringes.
- A date field doesn't tell the page which segment is selected, so its desktop stepper always moves the day, or the hour for a time.
- A context menu's dimming stops at the page. Safari's own bars stay bright, and there's no haptic tap.
- The selected tab uses a translucent neutral pill and limits tint lightness to keep small text readable over moving colours. The shader bends a reconstruction of nearby HTML at the rim or samples an explicit canvas. Safari supplies the live blur underneath.
`
}
