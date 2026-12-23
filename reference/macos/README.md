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

When the native grid reports an inactive app and a non-key window, the
runner also writes `inactive/`. The main report keeps WebKit focused for
comparison with earlier runs. The second moves focus outside the fixture
frame for the grid, alert and sheet. Menus dismiss on blur, so the menu
stays focused in both reports. Run the same strict command with
`/tmp/mac-controls/inactive` to check this second report.

The native runner exports the application icon separately for each
appearance. The browser loads it as the document’s Apple touch icon so
both alerts use the same artwork. The browser renders the alert itself.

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

The first run showed missing date steppers, a stretched popup, a trailing
disclosure chevron, light borders in dark fields, a wide alert and floating
iPad-style tabs. The revised fixture pairs the native sidebar badge with
a sidebar row and uses the same app icon for both alerts.

## Desktop revisions

On the same Mac, the [focused WebKit report](desktop-comparison.csv)
counted 107,608 changed pixels across 90 pairs, down from 1,435,094.
The [inactive report](inactive-comparison.csv) counted 34,364. Both runs
had 23 pairs within tolerance. In the inactive comparison, 65 pairs had
less than 5% of visible pixels changed. These totals include fixture
changes and give large surfaces more weight. The strict check still fails.

The browser formats and spaces date segments differently and does not
expose the selected segment to the stepper. The sheet retains a close
button and WebKit hides the inactive text selection. Alert icon sampling,
menu text, control glyphs and antialiased edges still differ. The native
app remained inactive, so the focused report cannot establish foreground
accent fidelity. These reports describe this run and are not pass criteria.

## Native interaction probe

Run these from the repository root in a logged-in macOS session. The probe
opens a window and sends mouse events directly to that window. Leave the
pointer alone until it exits.

```sh
swiftc reference/macos/Interaction.swift -o /tmp/mac-interaction
/tmp/mac-interaction
npx playwright test tests/adjustment.e2e.ts tests/glass-controls.e2e.ts
```

Each native case prints its frame, start and end points as fractions of the
control size, and duration in seconds. Time starts on mouse-down. The pointer
moves halfway through the hold. The action callback prints elapsed milliseconds
and the three control values. A cancelled press sends no action.

On macOS 27.3 with default motion settings, continuous NSStepper stepped on
press, repeated after 500 ms and then every 100 ms. Crossing halves reversed
the next repeat. Leaving the bounds paused it. NSSegmentedControl retained
its selection while highlighting the pressed segment, then selected the
release target immediately. Releasing above the group cancelled selection.

The final two cases also sample the horizontal centre line of the AppKit
view. Segment samples are alpha values out of 255. Switch samples give the
first and last pixel above 25% opacity, or -1 when the translucent thumb
cannot be isolated. The thumb expanded during the 200 ms hold and approached
its new resting bounds about 300 ms after release. CSS approximates this
with scale and position transitions. The probe cannot measure compositor
presentation times, the full glass effect or hardware input latency.
