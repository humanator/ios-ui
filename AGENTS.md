# Project goal

Recreate native iOS controls on the web with the highest fidelity possible.
**Fidelity to what Apple shipped in iOS takes priority over every other
project concern.** Apply this to appearance, interactions and animations.

## How to judge fidelity

- Treat the native control on iOS 27 (currently tested on iOS 27.2) as the source of truth.
  If it differs from Figma, the existing implementation or a test expectation,
  follow the shipped control.
- Use [Apple’s iOS 27 Figma library](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/iOS-and-iPadOS-27--Community-)
  as a secondary reference for measurements, typography, colours, layered fills and states.
  Verify differences against the native controls in `reference/`.
- Compare the web control in Safari with its native counterpart on an iPhone
  or in the iOS Simulator. Check light and dark appearances and how the
  control responds to system settings. When Playwright renders an effect
  differently, use Safari on iOS to judge the result.
- Exercise the whole interaction. Check press feedback, gesture thresholds,
  dragging, cancellation and release. Compare animation timing, easing,
  spring behaviour and how motion responds to interruption.
- If the web platform prevents an exact match, use the closest achievable
  behaviour and document the remaining difference and its cause. Update
  regression tests to reflect verified native behaviour.

## Interaction and rendering checks

- Keep the tab bar mounted across route changes. Test slow navigation, Back
  and interrupted transitions. A stale route must not pull the lens back
  to its starting point while the next page loads.
- During a drag, check nearby labels and headings for accidental selection
  in Safari. Restore normal text selection on release and cancellation.
- For glass changes, read [Glass rendering](docs/glass-rendering.md).
  Check edges over moving stripes, cards and plain content in both appearances.
  Preserve the CSS blur through the bevel and keep text and controls sharp.
- Use a physical iPhone for touch and performance claims. Record the active
  renderer and fallback rate. Animation callbacks and worker draws alone
  cannot establish the display refresh rate.

## Working in the repository

- When agents work in parallel, use isolated worktrees. Check the branch,
  base commit and working tree before editing or resuming interrupted work.
- Edit registry sources and regenerate tracked `public/r` with `npm run build`.
  Commit the generated files with their sources. `npm run check` expects
  a clean `public/r`, including the index. Run `npm run test:install` to
  verify installation, build and reinstallation in a blank app.
  See [Development](README.md#development) for the toolchain and test commands.
- Releases follow [Releasing](docs/releasing.md). Add entries under `Unreleased`
  and let `npm run release -- prepare X.Y.Z` bump versions. Never create, move
  or delete a `v*` tag by hand, and run the release script only with `--dry-run`
  or in a disposable repository unless a maintainer asks for a release.
