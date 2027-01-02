# Changelog

Versions cover the registry and demo together. During 0.x development, minor
releases introduce features or breaking changes and patch releases contain fixes.
Each release uses a matching package version and annotated Git tag.

## Unreleased

- Fixed short menu drags selecting the starting command on iPhone. Long
  menus still scroll vertically when the items exceed the available height.

- Fixed dragging between nested menu commands on touch screens. Sheets with
  two heights now expand before their content scrolls.

- Matched touch menu and pop-up button trigger recovery more closely to iOS 27.3. Reduced Motion skips the blur.

- Fixed a compact title flash when returning to cached pages with AppHeader.
- Fixed Next.js React lint errors in glass-lens and dialog. Disabling a drag
  clears its preview and ignores the pending release.

- Added ToolbarPair for two glass groups that merge and separate as their gap changes.

- Refracted wrapped text using browser line breaks and accounted for sibling
  stacking, text direction, letter spacing and case in glass backdrops.
- Skipped redundant HTML texture uploads and reused unchanged floating rims.

- Added refraction of individual tab icon and label strokes under the moving
  lens. Selected ink adapts to the brightness behind the glass.

- Matched the selected tab's glass to iOS 27.3 brightness samples, restored
  the app tint for its label and icon, and calibrated lens stretch and
  compression against slow and fast drags.

- Reused glass texture storage on same-size updates and added refraction
  over linear and radial gradients, same-origin images, simple inline SVG
  icons and independently rounded corners.

- Added anchored action sheets with an optional bottom presentation, menus
  with submenus, pop-up buttons, popovers and grouped bottom toolbars.
- Added progress indicators, empty states and page controls.
- Added nested context actions, sheet detents, search scopes and tokens, an
  alphabetical list index and velocity-sensitive swipe settling.
- Added Mail, Files and Photos examples and paired native and Safari
  confirmation captures in both appearances.

## 0.5.0

- Improved desktop date and time fields for Australian English, including
  pointer-selected stepper units. Updated alert focus, sheet text selection,
  sidebar material, switch and slider lenses, and context menu highlighting.
- Fixed desktop date and time steppers ignoring a click on another segment while
  the field already had focus, and moving the highlight back to the first segment
  when the field is inside a label.

- Matched desktop press and motion feedback to composited macOS 27.3 frames.
  Switches and sliders raise a clear lens, slider clicks glide into place,
  dialogs and sheets drop in, menus fade out, and disclosures open instantly.
- Fixed desktop buttons that ignored a press in light mode, text buttons that
  drew a box in dark mode, and a focused slider that lost its pressed state.
- Desktop date and time steppers now step on press and repeat while held. Without
  a `step`, times move by an hour and combined fields by a day, as in AppKit.

- Updated desktop stepper repeats, switch motion and segmented picker tracking using a native AppKit interaction probe.

- Refined desktop control sizes, colours, field borders, menus and alerts against macOS 27.3. Desktop tabs use a segmented control and selections dim when the window loses focus.
- Added desktop date and time steppers, a sidebar option for grouped lists and a configurable app icon for alerts.

- Added paired macOS native and desktop WebKit captures with per-control difference reports for both appearances.

- Adapted form controls to macOS 27 sizing and styling on mouse and trackpad devices.

- Matched compact date and time fields and the segmented picker to native iOS 27.3 fills, including the translucent dark selection.

- Updated the Figma reference to iOS 27 and expanded light and dark regression checks for controls and colours.

- Quick taps between tabs keep the lens raised as it travels, then settle
  into the selected tab even when navigation delays the first frame.

- Added an opt-in vibration test to the demo device tools. It records browser
  support and activation results without changing registry controls.

- Added list and detail navigation with interactive back gestures, history,
  focus restoration and support for right-to-left layouts.

- Added pull-to-refresh for scrolling lists, with progress feedback, a Refresh
  button, failure recovery and reduced-motion support.

- Added a search bar with composition-aware filtering, clear and close actions,
  and a searchable list demo with larger text and right-to-left layout.

- Added compact date, time and local date-time fields with native browser
  pickers, form examples and an iOS reference fixture.

- Compare native and Safari captures with live controls and scrub tab motion
  in the demo’s new comparison playground.

- The iOS reference workflow captures paired native and Safari crops, diffs
  and tab motion in both appearances. CI checks baseline approvals and tests
  that visual changes and capture failures produce different results.

- Release checks now reject duplicate Unreleased headings. Both dry runs and
  real releases validate the proposed changelog entry before writing files.

- Added Stepper. Holding a button repeats and speeds up on the cadence measured on iOS 27.3,
  and stops on release, cancellation and unmount.
- Slider touches now drag the thumb from where it was, ignore the rest of the track, stretch
  past the ends and glide on release, as UISlider does. A mouse keeps the browser's behaviour.
  Added optional `ticks`.
- Added a circular FloatingButton and shared refractive edges for touch
  alerts and form sheets. Try all three in the floating buttons demo under Forms.
- Added ContextMenu: hold a row or control to lift it and open its actions,
  with sliding between actions, right-click, keyboard and VoiceOver access.

## 0.4.0

- Added Switch, Slider and SegmentedControl with native inputs, shared glass
  lighting and spring motion. Touch drags suppress accidental text selection.
- Added a raised tab lens that tracks touch between links, stretches with
  motion and settles on release. Reduce Motion keeps discrete selection.
- Kept the resting pill, link targets and committed page independent of the
  visual preview during dragging and interrupted navigation.
- Magnified live tab content inside the raised lens and refined its curved
  refraction, directional lighting and edge shadows.
- Added an opt-in comparison of the main-thread and worker tab shaders with
  input telemetry, visible frame markers and JSON export.

## 0.3.0

- Limited glass sampling to nearby list rows and reduced rendering cost during sustained frame delays.
- Improved selected tab contrast over coloured content in light and dark appearances.
- Added a 16-pass device benchmark with callback cadence, fallback reasons and JSON export.
- Detect Home Screen launches with either the iOS standalone flag or the display-mode query and export both signals.
- Added automatic tab bar edge refraction over HTML in `PageShell`. Standalone
  bars can pass an HTML element ID to `glassSource`. Canvas sources still work.
- Added an itinerary example to Lists and a regression test that isolates
  refraction from the browser's backdrop blur.

## 0.2.1

- Keep the destination highlighted while Next.js loads a tab. The current
  page remains marked for assistive technology until navigation commits.

## 0.2.0

- Added WebGL2 highlights to the touch tab bar and selection pill.
- Added an optional `glassSource` canvas ID to `TabBar` and `PageShell` for
  refraction over canvas content. Existing callers need no changes.
- Added a scrolling stripe example to Theme. The CSS fallback preserves tab
  navigation when WebGL2 is unavailable or transparency needs to be disabled.

## 0.1.0

- Initial registry and demo with iOS 27.2 reference measurements and tests.
