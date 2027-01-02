# ios-ui

Apple-look components for [shadcn/ui](https://ui.shadcn.com), served as a shadcn registry.

**[See every component in the demo](https://humanator.github.io/ios-ui/)**, on a phone or a desktop, in any of
Apple's tints. [Where they differ from Apple's](docs/apple-differences.md) is listed too.

Made for one stack: the `base-mira` style (Base UI), Hugeicons, Tailwind 4, Next 16 and React 19,
with the default aliases (`@/components`, `@/components/ui`, `@/lib`, `@/hooks`, and `@/lib/utils`
for `cn`). The stylesheet must be `app/globals.css`.

## Setup

Add the `@ios` namespace to `components.json`:

```json
{
  "registries": {
    "@ios": "https://raw.githubusercontent.com/humanator/ios-ui/main/public/r/{name}.json"
  }
}
```

Install the theme:

```sh
npx shadcn add @ios/theme --yes
```

This writes the whole theme to `app/ios.css` and adds `@import "./ios.css";` after the other
`@import` lines in `app/globals.css`. Nothing else in `globals.css` is touched.

shadcn may warn that "Existing CSS variables and components will be overwritten". That is harmless
here: only `app/ios.css` is replaced, and the app's tint block in `globals.css` is left alone.
`--yes` skips the confirmation prompt.

Dark mode follows the system setting (`@media (prefers-color-scheme: dark)`), never a `.dark`
class. Mouse and trackpad users get compact [macOS 27 controls](https://www.figma.com/design/sj4BYM2NexgWLFrGfS2SJY/) with 24px regular sizing and a vertical stepper. Touch screens retain iOS controls regardless of viewport width. The theme also adds `desktop:` and `touch:` variants for fine and coarse pointers.

To update the theme later, run `npx shadcn add @ios/theme --overwrite`. It replaces `app/ios.css`
and leaves `globals.css` as it is, so don't edit `ios.css`: change things in `globals.css`.

### Why a file, not `cssVars`

The theme ships as a `registry:file` rather than in the item's `cssVars`, because shadcn 4.23's
`cssVars` can't produce this theme cleanly:

- Any `cssVars` make shadcn add `@custom-variant dark (&:is(.dark *));` to a stylesheet that has no
  `@custom-variant` yet, which would switch dark mode to a `.dark` class.
- It adds a `@theme inline` entry for every variable, such as `--color-glass` and
  `--tap: var(--tap)`.
- It writes light variables into the first `:root` rule in `globals.css`, which would be the app's
  own tint block.

## Setting the tint

The theme reads its accent colour from three variables that the app defines itself:

| Variable | Used for | When unset |
| --- | --- | --- |
| `--tint` | Buttons, links, focus rings (`--primary`) | Desktop `#007bff`, touch `#0088ff` light and `#0091ff` dark |
| `--tint-foreground` | Text and icons on the tint | `#fff` |
| `--tint-text` | The tint as text on light grey, such as the selected touch tab | `--tint` |

Put them in `app/globals.css`, after the `@import` lines, in an ordinary `:root` block, with dark
values in a `prefers-color-scheme` block:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "./ios.css";

/* App tint, read by the theme. */
:root {
  --tint: #34c759;
}

@media (prefers-color-scheme: dark) {
  :root {
    --tint: #30d158;
  }
}
```

That's Apple's green. The other two variables can stay unset: white on the tint, and the tint itself as the
selected tab's text, are what Apple does.

This block is safe from theme updates: re-running `npx shadcn add @ios/theme --overwrite` leaves
`globals.css` byte for byte the same. Any app-only variables can go in the same block. Because it
comes after the theme's import, it can also override any theme variable, such as `--radius`.

If the light `--tint-text` differs from `--tint`, set it again in the dark block (usually to
`var(--tint)`), or dark mode inherits the light value.

## Items

| Item | What it is |
| --- | --- |
| `theme` | Apple's system colours, type and variants, in `app/ios.css` |
| `navigation-stack` | List and detail navigation with interactive swipe back |
| `pull-to-refresh` | Refresh a bounded touch scroller or use a keyboard-accessible button |
| `search-bar` | Search a scrolling list with clear and close actions |
| `action-sheet`, `menu`, `popup-button`, `popover` | Confirmation, nested commands, single choice and anchored content |
| `progress-view`, `empty-state`, `page-control`, `toolbar` | Activity, unavailable content, page scrubbing and grouped actions |
| `date-picker` | Compact native date, time and local date-time fields |
| `button`, `badge`, `card`, `checkbox`, `collapsible`, `dialog`, `input`, `label`, `separator`, `sonner`, `textarea`, `native-select` | The base UI pieces, restyled |
| `switch`, `slider`, `segmented-control` | Native form inputs with a shared glass thumb or selection |
| `stepper` | Decrement and increment buttons that repeat while held |
| `floating-button` | Circular glass action with an accessible name |
| `glass-surface` | Shared refractive edge for buttons, alerts and sheets |
| `glass-lens` | Shared spring, lens lighting and horizontal tracking |
| `field` | Form field layout |
| `grouped-list` | Inset grouped list |
| `form-sheet` | Bottom sheet on touch, dialog with a mouse |
| `swipe-row` | List row with swipe actions |
| `context-menu` | Long-press preview and actions for a row or control. Right-click with a mouse |
| `swipe` | Helper that decides what a horizontal swipe does |
| `use-fine-pointer` | Hook: true when the primary pointer is a mouse |
| `app-header` | Large-title header that collapses on scroll |
| `tab-bar` | Floating tab bar: bottom on touch, top with a mouse |
| `page-shell` | Page content column that leaves room for the tab bar |

Install everything:

```sh
npx shadcn add --yes @ios/theme @ios/button @ios/badge @ios/card @ios/checkbox @ios/collapsible \
  @ios/dialog @ios/field @ios/input @ios/label @ios/separator @ios/sonner @ios/textarea \
  @ios/native-select @ios/pull-to-refresh @ios/search-bar @ios/date-picker @ios/grouped-list @ios/form-sheet @ios/swipe-row @ios/swipe @ios/context-menu \
  @ios/floating-button @ios/glass-surface @ios/glass-lens @ios/switch @ios/slider @ios/stepper @ios/segmented-control \
  @ios/action-sheet @ios/menu @ios/popup-button @ios/popover @ios/progress-view @ios/empty-state @ios/page-control @ios/toolbar \
  @ios/use-fine-pointer @ios/navigation-stack @ios/app-header @ios/tab-bar @ios/page-shell
```

Without `--overwrite`, shadcn skips any component file that already exists, so shadcn's stock
`button.tsx`, `input.tsx` and the like stay as they were. Add `--overwrite` to replace them with the
Apple-look versions.

Or add only what you use: each item installs the ones it depends on.

### Menus and actions

Open Controls → Sample apps or see the [Mail, Files and Photos examples](demo/app/examples/page.tsx).
The examples use local state. Imported photos remain in the current browser tab.

```tsx
"use client"

import { useState } from "react"
import { Menu } from "@/components/ui/menu"
import { PopupButton } from "@/components/ui/popup-button"

export function SortControls() {
  const options = ["Name", "Size"]
  const [sort, setSort] = useState("Name")

  return <>
    <Menu label="Actions" actions={[
      { label: "Sort by", children: options.map(label => ({ label, run: () => setSort(label) })) },
      "separator",
      { label: "Reset", run: () => setSort("Name") },
    ]}>Actions</Menu>
    <PopupButton label="Sort by" options={options} value={sort} onValueChange={setSort} />
  </>
}
```

Menu and ContextMenu share the same action tree. Supply either a leaf's
`run` callback or a submenu's `children`. ActionSheet takes a trigger, title,
optional message and actions. By default it anchors to the trigger, as in the
[iOS 27.3 comparison](reference/measurements/actions/README.md). Pass
`presentation="bottom"` for a separate cancel group. FormSheet accepts
`detents` for half and full height on touch screens.

ProgressView takes a label and a fraction from 0 to 1. Omit the value to
show a spinner. PageControl uses a zero-based page. ToolbarGroup wraps related
actions, and a flexible spacer separates groups. Reserve space above persistent
tabs with the toolbar's `className`.

Use `<ToolbarPair first={<button>Edit</button>} second={<button>Done</button>} />`
inside a Toolbar for two groups that blend as they move together. Set
`gapClassName` on the spacer (default `w-2`). For example, transition its
width between `w-0` and `w-10` with `motion-safe:transition-[width]`.
The connection closes at half the `spacing` prop (default 32 CSS pixels,
capped at the pair height).

SearchBar accepts controlled `scopes` and removable `tokens`. SectionIndex
in grouped-list links each letter to a section ID.

### List and detail navigation

```tsx
import { NavigationStack } from "@/components/navigation-stack"

<NavigationStack id="stops" detail={key => <Stop id={key} />}>
  {push => <button onClick={() => push("pier")}>Pier</button>}
</NavigationStack>
```

Use a client component, a unique stack ID and a stable string key per
detail. The bounded stack keeps the list mounted and gives each detail
a same-document history entry at the current URL. Back, Forward, the
Back button and swipe dismissal share that entry. Detail keys are local
to history and cannot be shared by copying the URL. Keep the stack inside
the persistent page shell. Use normal links for other routes. Set
`data-no-pop` on custom horizontal controls. See Lists → Browse stop details
and the [gesture measurements](reference/README.md#interactive-navigation).

### Pull to refresh

```tsx
import { PullToRefresh } from "@/components/ui/pull-to-refresh"

<PullToRefresh className="h-[55dvh]" onRefresh={reloadStops}>
  <StopList />
</PullToRefresh>
```

Return a promise from `reloadStops`. Reject it to announce failure and
allow another attempt. The Refresh button and touch gesture share one
pending operation. Translate `label`, `pendingLabel`, `doneLabel` and
`errorLabel` as needed. The component owns a bounded scroller. Pulling
at its top commits once the indicator crosses the native threshold.
An upward reversal before that point cancels the gesture. Nested scrollers
and descendants marked `data-no-refresh` keep their own gestures.
See Lists → Pull to refresh and the [measurements](reference/README.md#pull-to-refresh).

### Search

Place `SearchBar` after the title in a window-scrolling list. Keep the
input mounted while filtering so the keyboard and composition stay active.

```tsx
import { SearchBar } from "@/components/ui/search-bar"

// Inside a client component with query and active state
<SearchBar label="Search stops" resultsId="stops"
  onQueryChange={setQuery} onActiveChange={setActive} />
```

Hide the expanded header while active. Use the query to filter the list
with `id="stops"` and announce empty results with `role="status"`.
Clear keeps focus. Return dismisses the keyboard. Escape or Close resets
the filter and restores the previous window scroll position. Translate
`placeholder`, `clearLabel` and `closeLabel` alongside `label`.
Try Lists → Search stops for the full example.

### Date and time

```tsx
import { DatePicker } from "@/components/ui/date-picker"

<label>Date <DatePicker name="date" min="2028-02-01" max="2028-02-29" defaultValue="2028-02-29" /></label>
<label>Time <DatePicker type="time" name="time" defaultValue="17:30" /></label>
<label>Departure <DatePicker type="datetime-local" name="departure" defaultValue="2028-02-29T17:30" /></label>
```

Pass HTML strings to `value`, `defaultValue`, `min` and `max`. Read
`event.currentTarget.value` in `onChange`. Empty fields return an empty string.
The browser supplies localized display, editing, validation and dismissal.
A local date-time has no time zone or offset. When scheduling an instant,
collect the zone separately and resolve repeated or skipped times explicitly.
For cancellable editing, keep a draft until the user saves. Dismissing a
browser picker can retain edits. Only compact entry is supported. See the
[native comparison](reference/README.md#date-and-time).

With a mouse or trackpad the stepper respects `step`, `min` and `max`. Without a
`step` it moves dates by a day, times by an hour and combined fields by a day,
as AppKit does. It repeats while held.
The browser does not expose the selected date segment, so the buttons adjust
the configured unit. Use `step="any"` to omit them. Set `incrementLabel` and
`decrementLabel` to localize their accessible names.

### Desktop lists and alerts

Use `<GroupedList sidebar>` for a transparent sidebar with inset rows.
For a count, place a `Badge` after the row label in a flex row with
`justify-between`. The sidebar option leaves the touch layout unchanged.

Desktop `DialogContent` uses the document’s `apple-touch-icon` when available.
Pass a React element as `desktopIcon` to supply your own icon or `null` to
omit it. `FormSheet` omits the app icon.

### Context menus

Try the Context menus section of `/ios-ui/lists/`. Wrap a row's contents or a control:

```tsx
<GroupedRow>
  <ContextMenu
    label="Actions for Harbour ferry"
    actions={[
      { label: 'Copy', icon: Copy01Icon, run: copy },
      { label: 'Move', icon: Folder01Icon, disabled: true, run: move },
      'separator',
      { label: 'Delete', icon: Delete02Icon, destructive: true, run: remove },
    ]}
  >
    <button type="button" onClick={open}>Harbour ferry</button>
  </ContextMenu>
</GroupedRow>
```

Hold to lift the row and open its menu. Slide to an action without letting go, or let go and tap one.
Scrolling, swiping or moving more than 10px before the hold completes cancels it. With a mouse, right-click.
From a keyboard, press Shift+F10 or the Menu key inside the row, or Enter on the button described below.

`label` names the menu. It also names a visually hidden button next to the children, because VoiceOver and
the keyboard can't hold a row. Make it specific to the row. Put `ContextMenu` outside `SwipeRow` to use both.
The actions shouldn't be the only way to do something important, since nothing on screen shows they exist.

The lifted preview is an inert copy of the children, taken when the hold starts. It doesn't update while the
menu is open. `glassSource` works as it does for [floating buttons](#floating-buttons-sheets-and-alerts).
See the [native measurements](reference/README.md#context-menus) for what matches iOS and what can't.

### Glass controls

Try `/ios-ui/#glass-controls`. Each control installs the shared lens and theme.
The tab bar uses the same spring and highlights. The smaller controls show the
track through CSS, without allocating additional WebGL contexts.

```tsx
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Stepper } from '@/components/ui/stepper'

export function Preferences() {
  return (
    <form>
      <label>Notifications <Switch name="notify" defaultChecked /></label>
      <Slider name="volume" aria-label="Volume" min={0} max={100} step={5} defaultValue={40} />
      <label htmlFor="copies">Copies</label>
      <Stepper id="copies" name="copies" min={1} max={10} defaultValue={1} />
      <SegmentedControl name="period" aria-label="Period" defaultValue="week"
        options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />
    </form>
  )
}
```

For controlled settings, pass `checked` and `onCheckedChange` to Switch, or
`value` and `onValueChange` to Slider, Stepper and SegmentedControl. Use unique values
within each radio group and distinct names across groups. Set `dir="rtl"` on
the enclosing form for right-to-left layouts.

`Slider` takes `ticks` to mark each step. Pass `aria-valuetext` when the number
needs a unit. `Stepper` is one spin button for the keyboard, with Up, Down, Home
and End, plus two buttons for touch and assistive technology. Label it with
`htmlFor` or `aria-label`. Use `decrementLabel` and `incrementLabel` to translate
the buttons, or to tell several steppers apart. A step that would pass `min` or
`max` stops on it, even when the range isn't a whole number of steps.

On desktop the stepper changes on press and repeats after half a second,
then every 100 ms. Drag across the divider to reverse direction or outside
to pause. Desktop segmented controls preview the pressed option and commit
on release inside the group. See the [AppKit probe](reference/macos/README.md#native-interaction-probe).

### Tabs

`TabBar` and `PageShell` take the app's own tabs, so nothing app-specific lives in the registry. The
bar is sized for 2 to 4 tabs. Leave `tabs` out and `PageShell` is just a padded page.

```tsx
import { Home01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import { PageShell } from '@/components/page-shell'
import type { Tab } from '@/components/tab-bar'

const tabs: Tab[] = [
  { href: '/', label: 'Today', icon: Home01Icon },
  { href: '/settings', label: 'Settings', icon: Settings01Icon },
]

export default function Page() {
  return <PageShell tabs={tabs} current="/">...</PageShell>
}
```

Mount the shell once in a shared layout and pass the current path from
`usePathname()`. This keeps the selection pill and canvas mounted while
Next.js swaps pages. Use a route group if login pages should omit the tabs.

#### Floating buttons, sheets and alerts

Try `/ios-ui/glass/` from Forms. Scroll the list, change the background with
the palette, then use the trash and plus buttons to open an alert and a sheet.

```tsx
<main id="stops">{children}</main>
<FloatingButton className="fixed end-5 bottom-8" aria-label="Add stop"
  glassSource="stops" onClick={() => setOpen(true)}>
  <PlusIcon />
</FloatingButton>
```

Import `FloatingButton` from `@/components/ui/floating-button`. Supply an
icon and a descriptive `aria-label`. The native button defaults to
`type="button"` and accepts standard button props, including `disabled`.

`FloatingButton`, `DialogContent` and `FormSheet` sample the first mounted
`main` by default. Pass the ID of a mounted HTML container as `glassSource`
to narrow the source, or pass `false` to keep CSS alone. The same HTML
limitations and `glasschange` event described below apply. Desktop dialogs
retain their opaque styling. Visible surfaces share one WebGL 2 renderer.
Missing WebGL or an unavailable source leaves the CSS material intact.
Increased contrast and reported reduced transparency use solid backgrounds.
Reduce Motion suppresses button enlargement.

#### Tab bar glass

On touch screens a WebGL2 canvas draws highlights around the bar and moving selection.
A touch lifts a separate lens that follows the drag between tab centres and
springs to the nearest link on release. The links stay in place. Cancelling
returns the lens to the previous selection. Reduce Motion disables the lift,
stretch and spring. The lens works with CSS when WebGL is unavailable.
The raised lens magnifies and bends individual strokes of icons and labels.
A cached texture holds regular and selected artwork while the HTML links
keep their accessible names, hit targets and focus rings. Wrapped labels and
unsupported SVGs fall back to stationary HTML. Full shader quality adds
directional highlights and a shadow along the lens edge. `PageShell` automatically uses its main content
as the backdrop. For a standalone `TabBar`, set `glassSource` to the ID of a mounted
content element outside the bar. Scroll the itinerary on the demo's Lists tab to try it.

Browsers do not expose the composited page as a WebGL texture. The renderer reconstructs
a narrow strip of solid backgrounds, rounded cards and text from layout measurements.
The shader bends this strip at the rim and selection pill, leaving the browser's live
blur in the centre. Wrapped text follows browser line breaks. The painter orders
overlapping siblings by stacking level. Media, gradients, pseudo-elements,
transforms and nested stacking contexts can differ from the page. The
renderer skips form values and editable text. Mark a subtree with `data-glass-ignore`
to exclude it or add that attribute to the source to keep only blur and highlights.

Scroll, content changes, font loads and resizing invalidate the strip. For a change
that occurs entirely in CSS, dispatch `new Event('glasschange')` on the source after
the change. Work is limited to one update per animation frame. Matching drawing
inputs skip the texture upload. See [Glass rendering](docs/glass-rendering.md)
for the comparison limits and media exceptions. If traversal exceeds
the node budget, the bar keeps the CSS material and shader highlights for that frame.

For long vertical HTML lists the renderer checks row order once per layout, then
searches for rows within the glass and a 16px margin. More than 600 nodes in the
strip still triggers fallback. The selected tab's glass and ink adapt to
local brightness using the app tint and the
[native selection measurements](reference/README.md#selected-tab-material).

The renderer starts with a 60 Hz target and recognises faster scheduling after eight
consecutive intervals under 11 ms. Intervals above 1.5 times the target add one miss,
and good intervals remove one. Eight accumulated misses reduce sampling and another
eight switch the backdrop to CSS blur. The moving lens can still bend its
cached foreground. Each 90 consecutive good intervals restores one level.
Idle and hidden periods reset the timing sample.

For a canvas-backed map, illustration or pattern, pass its ID to `PageShell` or `TabBar`:

```tsx
<PageShell tabs={tabs} current="/" glassSource="map">
  <canvas id="map" width={800} height={600} />
</PageShell>
```

Use an origin-clean canvas with no border or padding. Mount it with the bar. After
painting or repositioning it, call `canvas.dispatchEvent(new Event('glasschange'))`.
Scroll and resize are handled automatically. The shader samples the overlapping rectangle,
so avoid covering that part of the source with other elements. It assumes an axis-aligned
canvas. For a working example, scroll the stripes on the demo's Theme tab on a phone.

Without WebGL2, with increased contrast, or when the browser reports reduced transparency,
the bar uses its CSS material alone. Reduce Motion keeps the selection change immediate.

#### Reference comparisons

Run `npm run reference:macos` on a Mac to compare desktop WebKit with SwiftUI
and AppKit in light and dark mode. See the [desktop capture guide](reference/macos/README.md)
for coverage, output files and strict comparison checks.

The [comparison playground](https://humanator.github.io/ios-ui/compare/) pairs native
and Safari crops with interactive controls. Switch appearances or scrub the
Forms-to-Lists transition using the arrow keys. See the
[reference procedure](reference/README.md#comparison-playground) for provenance.

#### Glass stress test

Open `/ios-ui/stress/` on a touch device, select a row count and tap **Compare both**.
The test runs the same out-and-back scroll with CSS blur alone (`glassSource={false}`)
and with HTML glass. It alternates which runs first on each comparison. Each pass has
a 750ms warm-up and six seconds of sampling. Repeat several times in the foreground.
The results use animation frame callbacks, so they measure scheduling delays rather
than GPU presentation times. Compare p95 and frames over 25ms as well as average FPS.
The result separates reduced sampling, the visible-node limit and timing fallback.
Open **Device test and export** to record settings and run both orders at all four
sizes. Export the JSON before starting another comparison. See the
[device protocol](reference/README.md#glass-device-runs) for the iPhone baseline.

#### Refresh experiment

Open `/ios-ui/stress/refresh/` on a touch device. Start the six-second test and
drag across either bar to steer both. Both render the tab shader over the same
fixed stripes. One uses main-thread animation frames, the other uses a dedicated
OffscreenCanvas worker targeting 120 draws per second. Only this test starts
the worker. Stop, backgrounding the page and leaving the test all tear it down.
When transfer or worker WebGL2 fails, the main-thread run can still finish.

Export JSON for draw intervals and pointer events. A display can present fewer
frames than the browser submits. Follow the [camera protocol](reference/README.md#refresh-experiment)
to check presentation separately.

### Updating

Run the same `npx shadcn add @ios/<item> --overwrite`, then review the git diff. The tint block above
is never touched.

See the [changelog](CHANGELOG.md) for registry versions. The hosted registry tracks the
latest deployment. A package version alone does not pin shadcn downloads. To stay on a release,
put its `vX.Y.Z` tag in place of `main` in the namespace URL:

```json
{
  "registries": {
    "@ios": "https://raw.githubusercontent.com/humanator/ios-ui/v0.4.0/public/r/{name}.json"
  }
}
```

To update, change the tag. Items refer to each other as `@ios/<name>`, so the whole install follows it.
[Releasing](docs/releasing.md) explains how releases are made, retried and rolled back.

## Development

Needs npm 12 or later. npm 10 crashes while installing, so use `npx -y npm@12` in place of `npm` if that's what
you have.

```sh
npm install
npx playwright install webkit   # once, for the browser tests
npm run demo           # the demo, at http://localhost:3000/ios-ui
npm run build          # shadcn build: registry.json and registry/ to public/r
npm run check          # fails if public/r is out of date; then runs test:unit, typecheck and release:check
npm run release:check  # package, lockfile, changelog and public/r agree (see docs/releasing.md)
npm run test:unit      # vitest
npm run typecheck      # tsc, for the registry, tests and demo
npm run test:e2e       # builds the demo and tests it in Safari's engine, as a phone and a desktop
npm run test:install   # installs every item into a blank app, then builds it
npm test               # check, test:e2e and test:install
```

`public/r` is committed: it's what the namespace URL serves. Apps install from `main`, so a change there is live
at once.

`tests/apple.ts` holds Apple's values and our known differences. When you change one, run `npx vitest run -u` to
update [the list](docs/apple-differences.md).

## Native reference

See the [iOS 27 Figma comparison](docs/ios-27-figma.md) for token values, native overrides and missing components.

The target is iOS 27. Use the [SwiftUI reference and UIKit colour probe](reference/README.md)
to compare the demo in Safari with native controls on the same simulator.
