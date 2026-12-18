# Demo app: design

## Why

ios-ui has nowhere to see its own components. To look at one, or try it on a phone, you have to
install it into an app. The demo shows every component in every state, so a piece can be designed,
checked and tested here before any app uses it.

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

Each colour sets the theme's three variables, with Apple's separate light and dark values:

| Variable | Value |
| --- | --- |
| `--tint` | Apple's default value |
| `--tint-foreground` | White where it reaches 3:1 on the tint (red, blue, indigo, purple, pink, brown). Black on the rest. |
| `--tint-text` | Apple's increased-contrast value |

| Colour | Light | Dark | Increased contrast, light | Increased contrast, dark |
| --- | --- | --- | --- | --- |
| Red | `#ff383c` | `#ff4245` | `#e9152d` | `#ff6165` |
| Orange | `#ff8d28` | `#ff9230` | `#c55300` | `#ffa056` |
| Yellow | `#ffcc00` | `#ffd600` | `#a16a00` | `#fedf43` |
| Green | `#34c759` | `#30d158` | `#008932` | `#4ad968` |
| Mint | `#00c8b3` | `#00dac3` | `#008575` | `#54dfcb` |
| Teal | `#00c3d0` | `#00d2e0` | `#008198` | `#3bddec` |
| Cyan | `#00c0e8` | `#3cd3fe` | `#007eae` | `#6dd9ff` |
| Blue | `#0088ff` | `#0091ff` | `#1e6ef4` | `#5cb8ff` |
| Indigo | `#6155f5` | `#6d7cff` | `#564ade` | `#a7aaff` |
| Purple | `#cb30e0` | `#db34f2` | `#b02fc2` | `#ea8dff` |
| Pink | `#ff2d55` | `#ff375f` | `#e7124d` | `#ff8ac4` |
| Brown | `#ac7f5e` | `#b78a66` | `#956d51` | `#dba679` |

## Checks

**Browser tests** (Playwright, iPhone and desktop Safari, light and dark):

- Text that isn't in the tint reaches 4.5:1 on every tab.
- For all twelve tints, text on a tint fill and the selected tab's label reach 3:1. Apple's own
  values don't reach 4.5:1 there.
- Swipe rows: short swipe, long swipe, Undo, a vertical drag and a swipe from the screen edge.
- Form sheet: a bottom sheet on a phone, a dialog with a mouse. Save and cancel both work.
- Tabs: each opens its page and is marked as current. The bar never covers the end of a page.
- The tint choice changes the page and survives a reload.

**Completeness:** fails if an item in `registry.json` isn't shown in the demo.

**Install test:** installs every item into a blank Next.js app from the built `public/r`, then
type-checks and builds it. It also confirms that a second install changes nothing, that the app's
tint block survives, and that dark mode still follows the device.

## Known limit

Link buttons (`button` and `badge`) and form-sheet actions use `--tint` itself as their text colour.
With the lighter colours that's hard to read: yellow on white is 1.5:1. The demo will show it and
the contrast test will list those places as exceptions. The likely fix is to use `--tint-text` there,
as the tab bar does. That changes existing components, so it's a separate decision.

## Publishing

GitHub Actions runs every check on each push and pull request. When they pass on `main`, it publishes
the demo as a static site to GitHub Pages at `humanator.github.io/ios-ui`.

The checks don't hold back the registry: apps install straight from `main`, so a bad push there is
live at once. Component changes should go through pull requests.

## Left to the builder

File layout inside `demo/`, the sample content, the order of states on each page, and how the
completeness check finds what's shown.
