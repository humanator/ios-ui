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

The runner writes two reports. The main one draws the native window with its
active appearance beside a focused browser. macOS won't give focus to a command
line process, so `ACTIVE` builds report the window as key. This covers accent
and label colours. It is not a foreground app. `inactive/` leaves both windows
out of focus. Menus dismiss on blur, so the menu stays focused in both. Run the
strict command with `/tmp/mac-controls/inactive` to check the second report.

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

This compares static states. See below for gestures and motion. NSView.cacheDisplay captures view contents and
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

On 25 December 2026, the [active report](desktop-comparison.csv) went
from 124,584 to 74,774 changed pixels. The [inactive report](inactive-comparison.csv)
went from 36,352 to 28,050. Both still have 23 of 90 pairs within tolerance.
The active dark sidebar accounts for most of the reduction, from 44,261
changed pixels to 76. The list now blurs and tints its page background
while active and uses the panel fill when inactive. CSS cannot sample the
desktop behind the browser.

- The en-AU date editor uses figure spaces at rest. Pressing a visible segment
  selects the unit for the adjacent stepper. Month and year changes clamp to
  the last valid day. The browser owns editing, other locales and sub-minute
  precision. Its internal keyboard selection is private, so after keyboard
  input the stepper returns to the initial unit. An explicit HTML step wins.
- The default alert action receives initial focus in desktop alerts without
  editors. Sheets select the first focused text field and reveal the close
  button on hover or keyboard focus. Most remaining active-window differences
  are inactive native panels compared with focused web panels. The inactive
  captures also differ in selection painting and icon sampling.
- The context menu uses a slightly heavier system font and a tinted keyboard
  highlight. Glyphs and the composited menu edge still differ.
- The glass button's fill is absent from cacheDisplay. Its registry fill
  follows the earlier composited frames. ScreenCaptureKit reported no
  displays for this run, so no new composited motion timings were recorded.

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

## Gestures and motion

```sh
npm run reference:macos:interactions -- /tmp/mac-interactions
python3 -B reference/macos/gestures.py /tmp/mac-interactions --strict
```

This takes about three minutes. Leave the pointer alone until it finishes. The
terminal needs Screen Recording permission. The filter admits only the reference
app's own windows.

The first stage clicks all 42 grid cases and confirms three overlays, natively
and in WebKit, and writes `interactions.csv`. The outcome columns compare the
resulting value or action. The pixel columns count what changed on press and
after release. Compare those by eye, since cacheDisplay leaves out glass.

The second stage records composited frames into `motion/`, one folder per
control. File names are milliseconds from mouse-down, with release at 500, or
from opening an overlay, with closing at 600. Frames arrive about 35 ms after
the change they show.

### Measured on macOS 27.3

[Outcomes](interactions.csv) match in 88 of 90 pairs. Twelve of those are
passive controls that do nothing on either side. SwiftUI's destructive button
is the other two. It sometimes ignores this probe's synthetic click, for a
reason not yet found. It did activate in both appearances in an earlier run,
and an equivalent AppKit button activates every time.

| Control | Native | Registry |
| --- | --- | --- |
| Buttons, checkbox | 10% black or white overlay, instant | Same |
| Borderless and link buttons | Only the text changes, instant | Same |
| Glass button | 21.5 to 24.5 pt in about 100 ms | Same size, spring approximated in CSS |
| Switch | Thumb becomes a 51.5 × 33 pt lens, crosses in about 300 ms on release | Same size and timing, magnified track approximation |
| Slider | 26 × 23 pt lens. A click glides with a 72 ms time constant | Same, with a magnified track approximation |
| Stepper, date stepper | Steps on press, 500 ms, then every 100 ms | Same |
| Segments, tabs | Shade on press, select on release, instant | Same |
| Disclosure | Instant | Same |
| Alert and sheet on a window | Drop 30 pt and fade in about 230 ms, reversed on close | Same distance and duration |
| Menu | Appears at once, fades out in about 170 ms | Same |

A standalone NSAlert pops up from the centre instead. The registry follows the
attached form because a dialog belongs to its page. The date stepper's repeat
was not timed directly. It is an NSStepper with autorepeat on, the class timed
above.

Not verified: native Safari, hardware input latency, text field focus rings
(the forced key window draws none), sidebar vibrancy, and system Reduce Motion
in the native app. The system draws a select's open menu, so it isn't compared.
