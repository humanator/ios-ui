import type { Page } from '@playwright/test'
import { swipe } from './touch'

type Value = string | { light?: string; dark?: string } // a missing mode isn't checked

export type AppleCheck = {
  id: string // "Large button: height"
  source: string // page and layer in Apple's iOS 26 Figma library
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

const controls = { on: 'iphone', path: './' } as const
const openSheet = (page: Page) => page.getByRole('button', { name: 'New trip' }).click()
const openDialog = (page: Page) => page.getByRole('button', { name: 'Open dialog' }).click()
const swipeFirstRow = (page: Page) => swipe(page.getByTestId('packing-list').getByRole('listitem').first(), { dx: -100 })

const sheet = { on: 'iphone', path: './forms/', prepare: openSheet, source: 'Sheets, Inspector' } as const
const dialog = { on: 'iphone', path: './forms/', prepare: openDialog, source: 'Alerts' } as const
const swiped = { on: 'iphone', path: './lists/', prepare: swipeFirstRow, source: 'Lists, Row with Swipe Actions' } as const
const tint = { light: '#0088ff', dark: '#0091ff' }

/** Apple's values, read from its library. Its 590 and 510 weights are 600 and 500 in CSS. */
export const CHECKS: readonly AppleCheck[] = [
  ...measure(
    { name: 'Large button', source: 'Buttons, Large', ...controls, target: '[data-testid=button-lg]' },
    { height: ['height', '50px', { ours: '48px', webForcesIt: false, note: 'The theme has one 48px touch size.' }], 'text size': ['font-size', '17px', { ours: '16px', webForcesIt: false, note: "Text uses the preset's sizes, not Apple's body size." }], 'text weight': ['font-weight', '400', { ours: '500', webForcesIt: false, note: 'Every button label is medium weight.' }] }
  ),
  ...measure(
    { name: 'Small button', source: 'Buttons, Medium', ...controls, target: '[data-testid=button-sm]' },
    { height: ['height', '34px', { ours: '36px', webForcesIt: false, note: 'Between the two Apple sizes, 34 and 50.' }], 'text size': ['font-size', '15px', { ours: '14px', webForcesIt: false, note: "Text uses the preset's sizes, not Apple's subheadline size." }] }
  ),
  ...measure({ name: 'Extra small button', source: 'Buttons, Small', ...controls, target: '[data-testid=button-xs]' }, { height: ['height', '28px', { ours: '20px', webForcesIt: false, note: "The preset's desktop size, also used on a phone." }] }),
  ...measure(
    { name: 'Primary button', source: 'Buttons, Prominent', ...controls, target: '[data-testid=button-default]' },
    { background: ['background-color', tint], text: ['color', '#fff'] }
  ),
  ...measure(
    { name: 'Secondary button', source: 'Buttons, Bordered', ...controls, target: '[data-testid=button-secondary]' },
    { background: ['background-color', { light: 'rgb(118 118 128 / 12%)' }, { ours: { light: 'rgb(120 120 128 / 16%)' }, webForcesIt: false, note: 'A slightly darker grey fill.' }] }
  ),
  ...measure(
    { name: 'Disabled button', source: 'Buttons, Disabled', ...controls, target: '[data-testid=button-disabled]' },
    { opacity: ['opacity', '1', { ours: '0.5', webForcesIt: false, note: 'We fade the whole button. Apple turns it grey.' }] }
  ),
  ...measure(
    { name: 'Destructive button', source: 'Colors, Accents', ...controls, target: '[data-testid=button-destructive]' },
    { text: ['color', { light: '#ff383c', dark: '#ff4245' }, { ours: { light: '#e9152d', dark: '#ff6165' }, webForcesIt: false, note: "Apple's increased-contrast red, chosen for legibility." }] }
  ),
  ...measure(
    { name: 'Checkbox', source: 'Lists, selection circle', ...controls, target: '[data-testid=checkbox]' },
    { width: ['width', '22px', { ours: '16px', webForcesIt: false, note: "A small desktop checkbox. Apple's is a larger circle." }], 'corner radius': ['border-top-left-radius', '100px', { ours: '4px', webForcesIt: false, note: 'A square with rounded corners. Apple uses a circle.' }] }
  ),
  ...measure(
    { name: 'Separator', source: 'Colors, Separators', ...controls, target: '[data-testid=separator]' },
    { colour: ['background-color', { light: 'rgb(0 0 0 / 12%)', dark: 'rgb(255 255 255 / 17%)' }] }
  ),

  ...measure(
    { name: 'Tab bar', source: 'Tab Bars, iPhone, 4 tabs', ...controls, target: '[data-slot=tab-bar]' },
    { height: ['height', '62px'], width: ['width', '360px', { ours: '396px', webForcesIt: false, note: 'Our tabs keep their width. Apple narrows four tabs to leave a margin each side.' }] }
  ),
  ...measure(
    { name: 'Tab', source: 'Tab Bars, iPhone', ...controls, target: '[data-slot=tab-bar] a:not([aria-current])' },
    {
      height: ['height', '54px'],
      'label size': ['font-size', '10px'],
      'label weight': ['font-weight', '600'],
      'label colour': ['color', { light: '#1a1a1a' }, { ours: { light: '#000' }, webForcesIt: false, note: 'Pure black. Apple uses a very dark grey.' }],
    }
  ),
  ...measure(
    { name: 'Selected tab', source: 'Tab Bars, iPhone', ...controls, target: '[data-slot=tab-bar] [aria-current=page]' },
    { label: ['color', tint], background: ['background-color', { light: '#ededed' }] }
  ),
  ...measure(
    { name: 'Tab bar with a mouse', source: 'Tab Bars, iPad', on: 'desktop', path: './', target: '[data-slot=tab-bar]' },
    { height: ['height', '44px'] }
  ),
  ...measure(
    { name: 'Tab with a mouse', source: 'Tab Bars, iPad', on: 'desktop', path: './', target: '[data-slot=tab-bar] a:not([aria-current])' },
    { height: ['height', '36px'], 'label size': ['font-size', '15px'] }
  ),

  ...measure(
    { name: 'Large title', source: 'Toolbars, Large Title', on: 'iphone', path: './lists/', target: 'h1' },
    { 'text size': ['font-size', '34px'], 'line height': ['line-height', '41px'], 'text weight': ['font-weight', '700'] }
  ),
  ...measure(
    { name: 'Subtitle', source: 'Toolbars, Large Title', on: 'iphone', path: './lists/', target: 'h1 + div' },
    { 'text size': ['font-size', '15px'], 'line height': ['line-height', '20px'], 'text weight': ['font-weight', '500'] }
  ),
  ...measure(
    { name: 'Collapsed title', source: 'Toolbars, Title', on: 'iphone', path: './lists/', target: '[data-slot=bar-title]' },
    { 'text size': ['font-size', '17px'], 'line height': ['line-height', '22px'], 'text weight': ['font-weight', '600'] }
  ),

  ...measure({ name: 'Swiped row', ...swiped, target: '[data-swiped] > div' }, { background: ['background-color', { light: '#e5e5ea' }] }),
  ...measure({ name: 'Swipe button', ...swiped, target: '[data-swiped] > button:last-child' }, { 'label size': ['font-size', '15px', { ours: '13px', webForcesIt: false, note: 'Smaller, to suit the smaller circle.' }] }),
  ...measure(
    { name: 'Swipe button circle', ...swiped, target: '[data-swiped] > button:last-child > span' },
    { width: ['width', '50px', { ours: '44px', webForcesIt: false, note: "Smaller than Apple's." }], 'red background': ['background-color', { light: '#ff383c', dark: '#ff4245' }] }
  ),

  ...measure(
    { name: 'Sheet', ...sheet, target: '[role=dialog]' },
    { 'top corner radius': ['border-top-left-radius', '34px'], 'bottom corner radius': ['border-bottom-left-radius', '58px'] }
  ),
  ...measure({ name: 'Sheet', ...sheet, target: ':has(> [role=dialog])' }, { 'gap at the sides': ['padding-left', '6px'] }),
  ...measure(
    { name: 'Sheet grabber', ...sheet, target: '[role=dialog] .bg-grabber' },
    { width: ['width', '36px'], height: ['height', '5px'], colour: ['background-color', { light: '#ccc' }] }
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
    { name: 'Sheet field', ...sheet, source: 'Text Fields', target: '[role=dialog] :has(> [for=trip-name])' },
    { height: ['height', '52px', { ours: '53px', webForcesIt: false, note: 'A row with a divider under it is 1px taller, because the divider adds to its height.' }], 'text size': ['font-size', '17px'] }
  ),
  ...measure(
    { name: 'Sheet field placeholder', ...sheet, source: 'Text Fields', target: '#trip-name', pseudo: '::placeholder' },
    { colour: ['color', { light: 'rgb(60 60 67 / 30%)' }, { ours: { light: 'rgb(60 60 67 / 80%)' }, webForcesIt: false, note: 'Placeholders use the secondary text colour, which is much darker.' }] }
  ),

  ...measure(
    { name: 'Dialog on a phone', ...dialog, target: '[data-slot=dialog-content]' },
    { width: ['width', '300px', { ours: '370px', webForcesIt: false, note: 'Fills the screen, less a margin, on a 402px phone.' }], 'corner radius': ['border-top-left-radius', '34px', { ours: '16px', webForcesIt: false, note: "The preset's desktop dialog shape." }], padding: ['padding-left', '14px', { ours: '20px', webForcesIt: false, note: "The preset's touch padding." }] }
  ),
  ...measure({ name: 'Dialog title', ...dialog, target: '[data-slot=dialog-title]' }, { 'text size': ['font-size', '17px', { ours: '16px', webForcesIt: false, note: "Text uses the preset's sizes, not Apple's headline size." }] }),
  ...measure({ name: 'Dialog description', ...dialog, target: '[data-slot=dialog-description]' }, { 'text size': ['font-size', '17px', { ours: '14px', webForcesIt: false, note: "Text uses the preset's sizes, not Apple's body size." }] }),
  ...measure(
    { name: 'Dialog dimming', ...dialog, target: '[data-slot=dialog-overlay]' },
    { colour: ['background-color', { light: 'rgb(41 41 58 / 23%)' }, { ours: { light: 'oklab(0 0 0 / 80%)' }, webForcesIt: false, note: 'Black at 80%, much darker than Apple.' }] }
  ),

  ...measure(
    { name: 'Secondary text', source: 'Colors, Labels', on: 'iphone', path: './lists/', target: 'h1 + div' },
    { colour: ['color', { light: 'rgb(60 60 67 / 60%)', dark: 'rgb(235 235 245 / 70%)' }, { ours: { light: 'rgb(60 60 67 / 80%)' }, webForcesIt: false, note: 'Stronger in light mode, chosen for legibility.' }] }
  ),
  ...measure(
    { name: 'Warning text', source: 'Colors, Accents', on: 'iphone', path: './theme/', target: '[data-testid=color-warning]' },
    { colour: ['background-color', { light: '#ff8d28', dark: '#ff9230' }, { ours: { light: '#c55300', dark: '#ffa056' }, webForcesIt: false, note: "Apple's increased-contrast orange, chosen for legibility." }] }
  ),
  ...measure(
    { name: 'Control outline', source: 'Colors, Separators', on: 'iphone', path: './forms/', target: '#city' },
    { colour: ['border-top-color', { light: 'rgb(0 0 0 / 12%)', dark: 'rgb(255 255 255 / 17%)' }, { ours: { light: 'lab(55.7952 1.43167 -5.06187)', dark: 'lab(47.6931 1.22502 -4.34002)' }, webForcesIt: false, note: "A solid mid grey, darker than Apple's separators, so controls stand out." }] }
  ),
  ...measure(
    {
      name: 'Default tint',
      source: 'Colors, Accents',
      ...controls,
      prepare: (page) => page.evaluate(() => document.documentElement.removeAttribute('data-tint')),
      target: '[data-testid=button-default]',
    },
    { colour: ['background-color', tint, { ours: { dark: '#0088ff' }, webForcesIt: false, note: "With no tint set, dark mode keeps light mode's blue." }] }
  ),
  ...measure(
    { name: 'Page', source: 'Colors, Backgrounds - Grouped', on: 'iphone', path: './lists/', target: 'body' },
    { background: ['background-color', { dark: '#000' }] }
  ),
  ...measure(
    { name: 'List', source: 'Colors, Backgrounds - Grouped', on: 'iphone', path: './lists/', target: '[data-testid=packing-list]' },
    { background: ['background-color', { dark: '#1c1c1e' }] }
  ),
  ...measure(
    { name: 'List divider', source: 'Lists, Row', on: 'iphone', path: './lists/', target: '[data-slot=grouped-row]:nth-child(2)', pseudo: '::before' },
    { 'gap on the left': ['left', '16px'], 'gap on the right': ['right', '16px'] }
  ),

  ...measure(
    { name: 'Select', source: 'Pop-up Buttons', on: 'iphone', path: './forms/', target: '#transport' },
    { height: ['height', '44px'], outline: ['border-top-width', '0px', { ours: '1px', webForcesIt: false, note: "An outlined box, to match our text field. Apple's has no box." }], 'text colour': ['color', tint, { ours: { light: '#000', dark: '#fff' }, webForcesIt: false, note: 'Ordinary text colour. Apple uses the tint.' }] }
  ),
  ...measure(
    { name: 'Select in a sheet', ...sheet, source: 'Lists, Trailing, Pop-up', target: '#trip-type' },
    {
      'text size': ['font-size', '17px'],
      'text weight': ['font-weight', '400'],
      'text colour': ['color', { light: 'rgb(60 60 67 / 60%)', dark: 'rgb(235 235 245 / 70%)' }, { ours: { light: '#000', dark: '#fff' }, webForcesIt: false, note: 'Ordinary text colour. Apple uses the secondary one.' }],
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

${checks.length} measurements are compared with Apple's iOS 26 Figma library, on a 402px wide iPhone unless the name
says otherwise. ${rows.length} differ:

| What | Apple | Ours | Does the web force it? | Note |
| --- | --- | --- | --- | --- |
${rows.join('\n')}

## What isn't compared

- A list's corner radius, because the library doesn't draw a whole list. Its row height and text size come from the
  app, not the component.
- A select's open menu, because the phone draws it.
- \`card\`, \`collapsible\`, \`badge\`, \`textarea\`, \`label\`, \`field\` and \`sonner\`, which have no page in the library.
- Desktop sizes, apart from the tab bar's.

## What a web page can't copy

- Liquid Glass bends the light behind it. Ours blurs and tints it instead.
- The dark selected tab uses blend modes that react to what's behind the glass. Ours is a plain translucent white.
`
}
