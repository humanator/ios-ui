# Demo app: design

## Why

ios-ui has nowhere to see its own components. To look at one, or try it on a phone, you have to
install it into an app. The demo shows every component in every state, so a piece can be designed,
checked and tested here before any app uses it.

## Fidelity to iOS comes first

The aim is to match what Apple ships in iOS. Where that conflicts with a contrast target, Apple wins.

Sources, in order:

1. Apple's official iOS Figma library, for colours, sizes, spacing, corner radii, type and states.
2. Apple's Human Interface Guidelines, for anything the library doesn't settle.
3. The iOS simulator, to see how something moves or responds.

Values are read from the library, not estimated from a picture. Where a web page can't do what iOS
does (such as Liquid Glass bending light), the difference is written down.

## Goals

- See every component on a phone and on a desktop, in light and dark, in any of Apple's tints.
- Browser tests that run against the demo, so a change is checked in this repo alone.
- A check that installing from the registry works in a blank app.
- A public page that always shows the current `main`.

## Non-goals

- No new components, and no changes to how existing ones look or behave. If the demo exposes a bug,
  it's reported and fixed separately.
- No in-page light/dark switch. The theme follows the device, and the demo shows what apps get.
- No documentation site. The README stays the reference.

## Rules for this repo

The repo is public and stands alone. Nothing in it (code, sample content, tests, docs, commit
messages, pull requests) names or describes any app that uses it. Sample content is invented and
generic. Two leftovers go as part of this work:

- `scripts/theme-equivalence.sh`, which compares the theme with one app's old stylesheet and can't
  pass any more. The install test below replaces it.
- The README's example tint, which becomes Apple's green.

## Approaches

| | Good | Bad |
| --- | --- | --- |
| **A. Demo in this repo, using the source files directly (chosen)** | Edits show at once. Same setup as a real app. | Doesn't prove installing works, so there's a separate install test. |
| B. Separate app that installs the components | Proves installing works. | A build and reinstall after every edit. |
| C. Storybook | Ready-made component browser. | Another tool to maintain, and its frame gets in the way of a full-screen phone look. |

## The demo

A Next.js app in `demo/`, built from the registry's own pieces. It imports `registry/ios/` through
the existing `@/` aliases. Four tabs, the most the tab bar takes:

| Tab | Shows |
| --- | --- |
| Controls | `button`, `badge`, `checkbox`, `card`, `collapsible`, `separator` |
| Lists | `grouped-list`, `swipe-row` with `swipe`, and `sonner` as the Undo message |
| Forms | `field`, `label`, `input`, `textarea`, `native-select`, `form-sheet`, `dialog` |
| Theme | Tint picker, the theme's colours, text sizes |

`app-header`, `tab-bar` and `page-shell` frame every tab. `use-fine-pointer` shows its current value
on the Theme tab.

Each component appears in the states it supports: every variant and size, disabled, error, and text
long enough to wrap.

### Tint picker

Apple's twelve standard system colours, from the Human Interface Guidelines: red, orange, yellow,
green, mint, teal, cyan, blue, indigo, purple, pink and brown. Blue is the default. The choice
applies to every tab and is remembered on the device.

Each colour sets the theme's tint variables, with Apple's separate light and dark values:

| Variable | Value |
| --- | --- |
| `--tint` | Apple's default value |
| `--tint-foreground` | White, in every colour |
| `--tint-text` | Left unset: in the library the selected tab's icon and label are the tint itself |

These are the library's values, read from its Colors page. They match the Human Interface Guidelines.
The library binds text on a filled button to its fixed white, not to a colour that varies with the
tint. It only draws those buttons in blue and red, so white on the other ten, yellow included,
follows that rule rather than a drawn example.

| Colour | Light | Dark |
| --- | --- | --- |
| Red | `#ff383c` | `#ff4245` |
| Orange | `#ff8d28` | `#ff9230` |
| Yellow | `#ffcc00` | `#ffd600` |
| Green | `#34c759` | `#30d158` |
| Mint | `#00c8b3` | `#00dac3` |
| Teal | `#00c3d0` | `#00d2e0` |
| Cyan | `#00c0e8` | `#3cd3fe` |
| Blue | `#0088ff` | `#0091ff` |
| Indigo | `#6155f5` | `#6d7cff` |
| Purple | `#cb30e0` | `#db34f2` |
| Pink | `#ff2d55` | `#ff375f` |
| Brown | `#ac7f5e` | `#b78a66` |

## Checks

**Browser tests** (Playwright, iPhone and desktop Safari, light and dark):

- Sizes, colours, radii and type match the values read from Apple's library, for each component that
  has an iOS counterpart.
- Contrast is measured and reported, but a low result doesn't fail the run.
- Swipe rows: short swipe, long swipe, Undo, a vertical drag and a swipe from the screen edge.
- Form sheet: a bottom sheet on a phone, a dialog with a mouse. Save and cancel both work.
- Tabs: each opens its page and is marked as current. The bar never covers the end of a page.
- The tint choice changes the page and survives a reload.

**Completeness:** fails if an item in `registry.json` isn't shown in the demo.

**Install test:** installs every item into a blank Next.js app from the built `public/r`, then
type-checks and builds it. It also confirms that a second install changes nothing, that the app's
tint block survives, and that dark mode still follows the device.

## What Apple's library covers

| Our item | Apple's counterpart (library page) |
| --- | --- |
| `button` | Buttons |
| `tab-bar` | Tab Bars, iPhone and iPad |
| `app-header` | Toolbars, Large Title |
| `grouped-list` | Lists, Row |
| `swipe-row` | Lists, Row with Swipe Actions |
| `form-sheet` | Sheets, Inspector, and Toolbars, Top - Sheet |
| `dialog` | Alerts (on touch screens) |
| `input` in a form sheet | Text Fields |
| `checkbox` | Lists, the selection circle. iOS has no square checkbox |
| `separator` | Colors, Separators |
| `native-select` | Pop-up Buttons, but the phone draws the open menu itself |
| `theme` | Colors, Text Styles |

`card`, `collapsible`, `badge`, `textarea`, `label`, `field` and `sonner` have no page of their own
there. They're shown and tested, but not measured against Apple. Desktop sizes aren't either, apart
from the tab bar, which follows the iPad's.

## Comparing with Apple

While building the demo, each component with an iOS counterpart is compared with Apple's library.
The result is a list of differences: ours, Apple's, and whether the web forces it.

Some are already known:

- The theme uses Apple's increased-contrast values for destructive and warning text in both modes,
  and secondary text stronger than Apple's in light mode (80% against 60%). Dark secondary text
  already matches. Control outlines are darker than Apple's separators. All of this was to meet a
  contrast target that no longer comes first.
- The four-tab bar is 396px wide. Apple's is 360px on a 402px screen, because its tabs shrink to
  keep a 21px margin each side. Ours runs slightly off both edges of a 393px phone, and the demo,
  having four tabs, shows it.
- With no tint set, dark mode uses light mode's blue (`#0088ff`, where Apple has `#0091ff`).
- Button heights, the checkbox, swipe button sizes and the touch dialog also differ.

Changing them alters existing components, so the list is reviewed and the fixes are a separate piece
of work. Until then the tests record those differences as known.

## Publishing

GitHub Actions runs every check on each push and pull request. When they pass on `main`, it publishes
the demo as a static site to GitHub Pages at `humanator.github.io/ios-ui`.

The checks don't hold back the registry: apps install straight from `main`, so a bad push there is
live at once. Component changes should go through pull requests.

## Left to the builder

File layout inside `demo/`, the sample content, the order of states on each page, and how the
completeness check finds what's shown.
