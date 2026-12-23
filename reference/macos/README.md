# macOS desktop comparisons

Run from the repository root in a logged-in Mac session with Xcode, the repo
dependencies, Playwright WebKit and Python 3 with Pillow 10 or newer. Use an
empty output directory. The reference briefly opens windows and a menu.

```sh
npm run reference:macos -- /tmp/mac-controls
python3 reference/macos/compare.py /tmp/mac-controls --strict
python3 -B reference/macos/test_compare.py
```

The first command builds the demo and captures SwiftUI and AppKit alongside
the exported registry fixture in desktop WebKit. It never updates the iPhone
baselines. The second command reruns just the comparison and fails on any
difference above tolerance. Use the first command for investigation and the
second to gate an exact match. A successful capture alone says nothing about
fidelity.

## Reading a run

- Open the light and dark controls and overlays PNGs. Each row shows the
  native view, WebKit and the changed pixels in white. The original captures,
  case order, OS, Git revision, WebKit version and window states are alongside
  the reports. In windows.txt the last two columns are key window and active app.
- Controls.swift and the [web fixture](../../demo/app/compare/mac/page.tsx)
  use the same row order, a 240 × 80 point cell and a 200 point content area.
  Both render at 2x. No image is rescaled to match its counterpart. The alert,
  sheet and menu use their own sizes, centered on equal canvases.
- differences.csv counts pixels where any RGB channel differs by more than
  12 out of 255. The denominator includes pixels more than 6 levels from the
  background in either image. These are diagnostic thresholds. A flat fill
  that differs by 13 levels can affect nearly every pixel. The percentage
  does not measure perceptual similarity. Blank controls fail the comparison.
- Use the English (Australia) locale, standard text size and blue accent to
  reproduce the initial run. WebKit uses en-AU. Native controls inherit the
  Mac's locale and settings.

## Coverage and limits

The grid exercises button sizes and styles, checkboxes, switches, sliders,
ticks, steppers, segmented and popup pickers, search, input, placeholder,
text editor, date and time variants, label, divider, disclosure, glass button,
group box, field, list badge, list, resting swipe row and tabs. Additional
windows cover NSAlert, an NSPanel sheet and NSMenu. GroupBox, the glass
button, list badge and tab controller are analogues of app-level patterns.
Their layouts depend on composition. A toast has no direct standard macOS
control equivalent. Pull to refresh is a touch gesture. Neither is scored.

This compares static states. It does not verify animation, tracking, keyboard
navigation or native Safari. NSView.cacheDisplay captures view contents and
can omit composited glass, vibrancy, shadows and window chrome. Transparent
pixels are composited on the fixture background. SwiftUI requests the key
control state, but AppKit controls may still use inactive colors when the app
is in the background. Inspect windows.txt before judging accent colors.
Use foreground Safari and native window captures to approve final changes.
Do not promote these images to reviewed baselines automatically.

## Initial comparison

[Recorded results](initial-comparison.csv) for registry revision `8ce90c2`
on macOS 27.3 (26C62), Xcode 27.3 and Playwright WebKit 27.2 reproduced
across two runs. The native app was inactive. The unchecked light checkbox
and both separators were within tolerance. The other 87 pairs differed.

- Web date and time fields lack the adjacent native up/down buttons.
  The web popup stretches across the container while the native picker
  fits its content.
- The web disclosure uses a trailing chevron in a card. The native disclosure
  has a leading triangle. The large native button has a more rounded border.
- Dark text fields are lighter than the native fields. The web alert uses a
  wider, left-aligned layout. The native alert centers its icon and message.
- Web tabs use the iPad-style floating bar. The native reference uses an
  NSTabViewController with its segmented control on top.
- The switch and segmented picker had inactive native fills. Recheck their
  accent colors in a foreground window before changing the registry.
