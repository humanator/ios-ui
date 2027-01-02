# iOS 27 reference

For desktop controls, see the [macOS capture and comparison guide](macos/README.md).


## Physical iPhone

Open `reference/Reference.xcodeproj` in Xcode 27. Select the Reference target,
choose your team under Signing & Capabilities, then select your paired iPhone
running iOS 27 or later and press Command-R. Enable Developer Mode if prompted.
To keep your team out of the shared project, you can instead put
`DEVELOPMENT_TEAM = YOUR_TEAM_ID` in the ignored `reference/Signing.local.xcconfig`.
Automatic signing uses the team ID as a suffix on the device bundle identifier.

For a specific fixture, open Edit Scheme → Run → Arguments and add a launch
argument such as `-components`. Clear it to return to the default controls.

## Simulator

Run the SwiftUI reference with Xcode 27 and a booted iPhone simulator. The app uses a
native menu picker, a grouped list with swipe actions, a form sheet and a confirmation alert.
The script builds in a temporary directory and installs only on the simulator.

```sh
xcrun simctl list devices available
# Use the UDID from the iOS 27 section if more than one simulator is running.
reference/run.sh booted
reference/run.sh booted -sheet
reference/run.sh booted -components
reference/run.sh booted --colors
```

For a web comparison, start `npm run demo` and open the Forms and Lists tabs in simulator
Safari at `http://localhost:3000/ios-ui/`. Compare both appearances at the default text size
before increasing text size or contrast.

## iPhone 17, iOS 27.2

The following observations take precedence over [Apple’s iOS 27 Figma kit](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/iOS-and-iPadOS-27--Community-). See the [token and component comparison](../docs/ios-27-figma.md) for exceptions.

- UIKit resolves secondary labels at 60% alpha in both appearances. The separator is
  RGB 60/60/67 at 12% in light mode and 84/84/88 at 50% in dark mode.
  The colour probe prints the sRGB values with and without Increase Contrast.
- The standalone menu uses the tint. Inside a form the value uses the primary label colour
  and the chevrons retain the tint. The standalone picker sits in a 64pt row with a 32pt leading inset,
  including 12pt inside the picker. The form sheet row is 52pt before sheet scaling.
- On a 370pt wide, 52pt tall row, the Delete action is an 87 × 44pt horizontal pill.
  Packed is 92 × 44pt. Both have roughly 10pt of space on each side.

## Optional haptic feedback

Run `reference/run.sh "$UDID" -haptics` and open `/ios-ui/stress/haptics/`.
The native fixture uses selection and light impact feedback. The web
experiment requests short vibrations only after enabling the checkbox.
It makes a single request when the selection changes or Save is activated.
A repeated selection, editing the notes and exporting data never request
feedback. Missing APIs, inactive gestures and denied requests leave the
action usable. There is no vibration in the installed registry components.

| Environment | Observation |
| --- | --- |
| iPhone 17 Simulator, iOS 27.3 Safari | Vibration API absent. Train, Bus and Save worked in light and dark. |
| Same simulator, Home Screen web app | Standalone launch detected. API absent. Selection and Save worked. |
| Physical iPhone 14 Pro, iOS 27.3 | The stress page reported `typeof navigator.vibrate` as `undefined` in Safari and the installed Home Screen app in both appearances. |
| Desktop Chrome 158.0.8127.108, headless macOS | A separate load-time check returned false before activation. A click returned true. |

[Physical action logs](measurements/2026-12-24-iphone-14-pro/README.md#haptic-feedback)
confirm selection and save worked with System Haptics on in both appearances
and launch contexts. In a same-phone comparison by feel, the native fixture's
haptics worked as expected and the web page produced none. For further hardware
review, repeat on the same phone in Safari and after Add to Home Screen
with Open as Web App enabled. Compare to the native fixture. Note device,
OS version, system haptics settings, selection, commit and any duplicate
or absent pulses. Export the last 20 actions on each run. The JSON stays
local and records API results, user activation, launch context, appearance
and notes. Keep this opt-in, since the web page produced no haptics on iPhone.

## Interactive navigation

Run `reference/run.sh "$UDID" -stack`. Open Stop 1, then compare with
Lists → Browse stop details. On the iPhone 17 simulator, iOS 27.3, Large
text, standard contrast, start at x=5 pt. A drag over 850 ms followed by
a 300 ms hold cancelled at 195 pt and completed at 210 pt. A 100 pt
flick over 130 ms completed. A 270 pt drag reversing 145 pt over 300 ms
cancelled. A 235 pt drag from x=80 also completed. With 180 pt of travel
the detail edge was near x=153 and the underlying list shifted about 40 pt.

The web approximation subtracts 24 pt for recognition and projects the
last velocity over 160 ms unless held for 100 ms. Release uses a 300 ms
CSS transition. Reduced Motion removes that transition. The demo uses a
bounded list and detail pair within one route. Browser gestures that
cancel pointer delivery take precedence. In Safari, 195 and 215 pt held
drags cancelled and completed respectively. A 105 pt flick completed
in dark appearance in both apps. The extreme screen edge is browser
dependent. Use the Back button when the browser reserves it.

## Pull to refresh

Use `reference/run.sh "$UDID" -refresh` and Lists → Pull to refresh.
The native title reports peak finger translation, peak table displacement
before the inset changes, refresh count and settling time in milliseconds.
On iPhone 17 Simulator, iOS 27.3, Large text, standard contrast, start at
(200, 290) and drag down over 850 ms. Recorded travel excludes initial
gesture recognition. The web curve uses requested travel as its input.

| Requested pt | Recorded pt | Displacement pt | Refresh |
| ---: | ---: | ---: | --- |
| 90 | 79 | 70 | No |
| 160 | 147 | 105 | No |
| 190 | 176 | 119 | No |
| 230 | 217 | 138 | No |
| 270 | 250 | 152 | No |
| 280 | 264 | 155 | Yes |
| 300 | 278 | 155 | Yes |

A slower 340 pt pull over 2.7 s revealed the first spinner segment near
60 pt of displacement, half near 115 pt and all eight near 140 pt.
The first row settled about 62 pt below rest during refresh. Returning
from the pending inset took about 295 ms on the shorter drags and 480 ms
on the slow pull. CSS uses a 300 ms ease-out and approximate segment
progress. Reduced motion removes the spin and settling animation.

UIKit committed even after a 315 pt pull reversed to 30 pt before release.
Safari also refreshed once on that path. In light and dark, verify a short
pull, a committed pull, error and retry. The web demo contains scrolling
inside the list to avoid competing with Safari page refresh. Gestures
outside it still belong to Safari. Browser-owned gestures that become
non-cancelable before commitment abort the custom pull.

Verified on 22 December 2026 at `c43fe0b` with iPhone 17 Simulator,
iOS 27.3 and Large text. In light and dark, an 850 ms pull from (200, 290)
by 160 pt left the count unchanged in UIKit and Safari. A 320 pt pull
added one refresh in both. UIKit reported 155 pt peak displacement and
302 ms settling in light, 290 ms in dark. In Safari, repeating the long
pull with the simulated error enabled left the count at one and showed
the error. Turning the error off and tapping Refresh raised it to two.
The same long pull from (200, 140) over the heading reloaded the page
and reset the count to zero in both appearances.

## Search

Compare `reference/run.sh "$UDID" -search` with Lists → Search stops.
Use the always-visible SwiftUI navigation drawer. On iPhone 17 Simulator,
iOS 27.3, Large text and standard contrast, the idle field measured
370 × 44 pt with 16 pt margins. It stayed below the compact title after
scrolling. Focus replaced the title with a 315 pt field, an 11 pt gap
and a 44 pt Close button. Clear retained the keyboard. Search dismissed
it while retaining the results and Close. The web field uses a 10 pt gap
and a 200 ms width transition, an approximation of system motion.

In light and dark Safari, check a search for 23, Clear, Return, an empty
result and Close. Safari adds a keyboard accessory bar. The demo keeps
its tab bar mounted and adds RTL and text-size switches above the list.
Close restores the web scroll offset. Safari toolbar changes can shift
the visible rows slightly. SwiftUI returned to the first row after Close
in this fixture. Test composition separately with a hardware keyboard
or the WebKit composition regression.

Verified on 22 December 2026 at `c43fe0b` on iPhone 17 Simulator,
iOS 27.3 with Large text, in light and dark. In SwiftUI and Safari,
focusing the field revealed Close and the keyboard. Typing 23 isolated
Stop 23. Clear restored the rows with the keyboard open. After entering
23 again, Return hid the keyboard and kept Stop 23 and Close visible.
Close cleared the query and restored the list. Safari showed “No stops
found” for 999. In a separate scrolled Safari check, the top of the
Stop 5 text frame was at y=211 pt before search and after Close in
both appearances.

## Resting control fills

Measured on the iPhone 17 Simulator, iOS 27.3, standard contrast, default text size.
Use `-dates` for compact fields and `-glass-controls` for the segmented picker.
For a grouped comparison, place the same picker on `Color(uiColor: .secondarySystemGroupedBackground)`.
In Safari use Forms → Date and time and Controls → Glass controls. Scroll clear of
the tab bar, let appearance transitions settle, then sample flat interiors away from
text, shadows and rounded edges. These are composited RGB values.

| Grouped row | Light native and Safari | Dark native and Safari |
| --- | --- | --- |
| Background | #ffffff | #1c1c1e |
| Date and time | #efeff0 | #323236 |
| Segmented track | #eeeeef | #313136 |
| Resting selection | #ffffff | #69696f |

On plain black the native track and selection measured #1c1c1f and #5a5a5f.
On 50% grey in dark mode they measured #7d7d80 and #9e9ea3. The selection
therefore needs a translucent fill over the track. The [CSS values](../docs/ios-27-figma.md#compact-and-segmented-controls)
are fitted to Safari compositing and rounding. The regression suite checks those layers.
Repeat the pixel comparison when changing the underlying surfaces or the raised lens.

## Date and time

Run `reference/run.sh "$UDID" -dates` and compare Forms → Date and time.
On iPhone 17 Simulator, iOS 27.3, Large text, standard contrast, light and
dark, the compact SwiftUI date measured 122 × 34 pt and the time 86 × 36 pt.
Safari measured 122 × 34 and 88 × 36 pt. Safari presents one combined value
with “at” where SwiftUI offers separate date and time buttons. Browser-owned
popover content and localized intrinsic widths cannot be styled by the page.

The default English locale showed 29 Feb 2028 and 5:30 pm. Adding
`-AppleLocale en_GB` to each app launch produced 17:30 in SwiftUI and
two wheels at 17 and 30 in Safari. Safari's page still reported 5:30 pm
with that process-only override. The control delegates hour cycle and
date order to the browser. No global system locale was changed.

Tap outside without editing and check that 29 February remains selected.
In Safari, selecting 28 February and tapping outside retained the 28th.
The date is limited to February 2028. Check the lower and upper boundaries
and the invalid 2027 leap day. The WebKit tests also preserve 02:30 across
Sydney's April overlap and October gap as local strings.

## Swipe actions

On the iPhone 17 simulator, press a packing row for 0.08s with XCUITest.
Drag at 270pt/s and hold for 0.25s, then repeat at 1500pt/s with no hold.
Start 35pt inside the edge opposite the direction of travel. The two speeds
gave the same results below. Each pair shows the distance that left the
action open followed by the distance that ran it, in points. To reproduce
the narrower rows, add 25pt or 50pt of horizontal padding to the List and
read the actual cell frame after the system adjusts the margins.

| Row width | Right to pack | Left to delete |
| --- | --- | --- |
| 370 | 204 / 224 | 290 / 334 |
| 336 | 184 / 204 | 241 / 266 |
| 286 | 155 / 175 | 207 / 232 |

- In both directions, 15pt stayed closed and 25pt opened. From an open
  row, reversing 15pt kept it open and 25pt closed it.
- The start point matters. On the 370pt row in dark mode, starting at
  screen x=300, 250pt left opened and 260pt deleted at 270 and 900pt/s.
  At 1800pt/s, 260pt opened once and deleted on three repeats. 270pt deleted.
  From x=200 even 190pt left only opened. From x=102, 210pt right opened
  and 225pt packed at all three speeds. The web uses distance and the
  release position for Delete. The samples don't establish a reliable
  velocity adjustment. Widths beyond this range are extrapolations.
- Sampling the native label's presentation layer with CADisplayLink gave
  roughly 36% of the settling distance at 100ms, 72% at 200ms, and 96%
  at 400ms. Motion settled by about 700ms. CSS interpolates this curve.
  A new drag picks up the visible position. It doesn't inherit spring
  velocity or reproduce the native tracking lag during fast drags.
- Simulator Safari in both appearances passed the 15/25pt reveal check,
  25pt reverse close, and 290/334pt Delete checks on the 370pt row.
  WebKit tests also cover the narrower widths, reversal before release,
  interruption, duplicate release and pointer cancellation. A 70pt left swipe
  over 220ms followed 75ms later by a 70pt right swipe over 250ms closed
  Passport without deleting it in native and Safari. A system-generated
  pointer cancellation is distinct from this reversal.

## Context menus

Run `reference/run.sh <UDID> -context-menu` and open the Context menus section of
`/ios-ui/lists/` in Safari on the same simulator. Both have the same rows, buttons and
actions, and a line that counts taps and names the last action.

Every native figure here is from the iPhone 17 simulator on iOS 27.3 (24C64), built with
Xcode 27.3. XCUITest supplied the touches and CADisplayLink sampled the presentation
layers at 60Hz. None comes from a physical iPhone, so check the feel, the haptic tap and
the frame rate on one before relying on them.

| Interaction | Native | Web |
| --- | --- | --- |
| Preview starts to lift | About 200ms after the touch | 200ms |
| Hold commits | 367 and 383ms holds tapped the row, 417ms opened the menu | 400ms. In Safari 350ms tapped and 420ms opened |
| Menu opens while still held | 750 to 780ms. The first one after launch took 850 to 960ms | 750ms |
| Let go after the commit | Opens at once | Same |
| Movement before the commit | 10pt kept the hold and 12pt cancelled it, in both directions | Same across. Safari cancels at 10pt down, see below |
| Movement between the commit and the menu | 20pt still opened it. 25pt and more cancelled, with no tap, scroll or action | Limit of 22px. In Safari 20pt opened and 26pt cancelled |
| Scrolling | Dragging after a hold of up to 350ms scrolled. After 500ms it didn't | Same in Safari for 0 to 350ms, and for 500 and 600ms |
| Slide to an action and let go | Runs it, about 11ms after release and before the menu closes | Runs on release, before the menu closes |
| Let go on a disabled action, the divider or outside | The menu stays | Same |
| Tap a disabled action | The menu stays | Same |
| Second touch | Slides between actions. Leaving the menu runs nothing | Same |
| Tap outside, or on the preview | Dismisses | Same |
| Drag outside | The menu stays | Same |
| Hold another row while one row's swipe actions are open | Only closes the swipe actions: no lift, menu or tap. Jobsworth observed this on an iPhone with iOS 27.3 | Same |

- The row's shadow matched native pixel for pixel in light at 3, 10, 20, 30 and 45 device pixels above it.
  A translucent button casts a much fainter one, which shows through it.
- A held preview grew by about 14pt along its longer side over 550ms, half of it in the
  first 200ms. Its shadow reached 30% with a 20pt radius over 400ms. A cancelled hold
  returned to full size at once and its shadow faded over about 200ms.
- A 370pt row settled at its own width with a 26pt corner radius. Its fill was white or
  #2c2c2e. Buttons settled at 1.15 times their size. Both stay 16pt inside the safe area.
- The menu is 250pt wide with a 34pt corner radius, 16pt from the preview and centred on it
  until a margin gets in the way. Four actions and a divider came to 209pt. Actions are
  42pt tall, 17pt Regular, with a 21pt divider zone. The tracked action has a 13% black or white pill.
- The menu goes below a preview whose centre is in the upper half of the safe area and
  above one in the lower half: below at 439.67pt and above at 451.67pt, around a centre of 451pt.
  A row at the bottom of the screen moved up from 834.67 to 772pt.
- The menu grew from 20% to full size about a point just inside the preview's edge, over
  350ms with a 1.5% overshoot. Closing reversed it.
- The page dimmed by 20% in light and 48% in dark. The web material is solved from menu
  pixels over two known backdrops in each appearance.

Accessibility settings, confirmed through UIAccessibility in the native app:

| Setting | Native | Web |
| --- | --- | --- |
| Reduce Motion | The preview still grows. The menu fades and slides 16pt over about 450ms | Same |
| Reduce Transparency | The menu becomes opaque | Opaque only if the browser reports it. Safari didn't, as above |
| Increase Contrast | The glass stays. Disabled and destructive text darkens | The text darkens and the menu also becomes opaque, like the other glass here, because Safari doesn't report Reduce Transparency |
| XXXL text | Actions grew to 56.67pt | Text and row heights follow the root font size |

Safari ran on the same simulator, in light and dark appearance at the default settings. Each
accessibility setting was checked in light with `matchMedia` read from the page. With Reduce Motion
on, a recording showed the menu at full width from its first frame, fading for about 420ms. Reduce
Transparency stayed false and the menu kept its glass. Safari reported Increase Contrast only after
another change, such as switching appearance, so confirm the query before comparing. At XXXL its
actions were 58pt tall.

What Safari can't match:

- Safari starts to scroll after 10pt of vertical movement and takes the touch away, so the
  vertical limit is just under 10pt rather than between 10 and 12.
- A touch that moves 12 to 24pt across still taps the row in Safari, as it did on the native button row.
- Pages can't play the haptic tap on iOS.
- The dimming covers the page, not Safari's own bars or the strip under the status bar.
- The preview is a copy taken when the hold starts. If it's still there when Safari looks for the
  tapped element, Safari finds the copy's button and drops the tap, even though the copy is inert.
  A cancelled copy is therefore emptied on release, which also matches how iOS snaps back.
- Hugeicons stand in for SF Symbols and look slightly lighter.
- CSS replays the sampled curves. An interrupted lift doesn't carry its velocity on.

## Component matches

Open **Components** in the native app, or launch with `-components`. Add `-expanded`
to start with the disclosure open. Compare with Controls, Forms and Lists in Safari.

| Registry component | Native reference | Scope |
| --- | --- | --- |
| Card | SwiftUI `GroupBox` | Standard title, body, 16pt inset and system fill. On a grouped light background the fill blends into the page. |
| Badge | `List` row with `.badge` | The default count or status uses trailing secondary text. Coloured variants remain available. |
| Collapsible | `DisclosureGroup` inside a form | Full-width 52pt trigger with a chevron and indented content. See the measured row and chevron curves below. |
| Field | `Form` section and `LabeledContent` | Use `FieldGroup inset` and responsive rows for inline values. Vertical layouts and validation remain available. |
| Label | Form row title | Body typography for the label, footnote typography for supporting text. |
| Textarea | `TextEditor` in a form row | The row starts at 68pt. The web editor grows with its contents. |
| Sonner | SwiftUI status overlay with `.glassEffect()` | Tap Save to show it and Undo to dismiss. This is an app composition. Sonner provides queueing, dismissal and timing. |

## Comparison playground

Open Theme → Compare native and web controls. The stills import the reviewed
27.2 baselines directly. At 840 CSS pixels and above the pair appears side
by side. Narrower screens stack the samples at equal scale. Select the live
option to substitute the current registry control for the Safari still.
Use a touch browser for iPhone sizing. The isolated tab preview uses CSS
blur over a plain background and changes selection without navigation.
125% is a web font-size preview, with no corresponding simulator sample.

The four motion strips come from the iPhone 17 simulator on iOS 27.3,
demo revision `ce539c3`, Large text and standard contrast. To regenerate,
run the paired checks below, then `python3 reference/export-motion.py /tmp/ios-paired`.
Review both endpoints before committing the strips. Each 2× strip holds
17 frames sampled from 0 to 800 ms after the first detected activity.
Sparse frames, especially in light Safari, limit timing comparisons.

## Paired visual and motion checks

Use the **iOS reference** workflow on a trusted branch. It needs an isolated
macOS runner labelled `ios-reference`, a logged-in simulator session, Xcode 27,
FFmpeg with ffprobe and a booted portrait iPhone 17. Set the repository variable
`IOS_REFERENCE_UDID` to its UDID. Use iOS 27.2 for the reviewed baselines.
Other 27.x versions are useful for checking drift. Keep the simulator in light
mode with Large text, standard contrast, Reduce Motion and Reduce Transparency
off, English labels and Safari configured as below. Complete Safari onboarding
first. The script checks text size and resets appearance to light on exit.
Zoom, tint and accessibility toggles are runner prerequisites checked manually.
Only dispatch trusted code on this runner. Pull requests run synthetic checks
on GitHub-hosted Linux without simulator access.

For a local run, install Pillow, FFmpeg and `agent-device@0.22.0` on PATH.
Build with `npm run demo:build`, then leave
`node scripts/serve.mjs demo/out 4191 /ios-ui` running in another terminal.

```sh
reference/paired.sh "$UDID" /tmp/ios-paired
python3 reference/compare.py /tmp/ios-paired
python3 reference/motion.py /tmp/ios-paired
```

Download the workflow artifact even on failure. Check settings.txt, full screens
and accessibility snapshots before interpreting the eight crops and diffs.
A missing fixture or invalid image fails capture. A changed crop fails the
separate visual regression step. Each MP4 records a Forms-to-Lists tap.
Its JSON reports the fraction of tab pixels changing by more than 16 grayscale
levels between consecutive frames at one pixel per point. The visible span
runs from the first to last pair above 0.5%, using original presentation
timestamps. This includes changes behind glass. Use it for review only.
It cannot measure input latency, spring settling or display refresh rate.

On an iPhone 17 simulator running iOS 27.3, a Forms-to-Lists tap moved the
native lens across the bar in roughly 200 ms. It stayed raised through travel
and then contracted. In the paired light and dark recordings, sustained native
activity ended around 332 and 352 ms. The isolated changes at 498 and 518 ms
were concentrated on the outer icons and labels, outside the selected lens.
Stretching the entire spring to that duration would delay arrival.

Safari previously began lowering the lens on pointer release, sometimes before
its first frame. The tab lens now keeps lifting through the first 195 ms of a
cross-tab tap. Safari recorded 298 and 333 ms of visible activity after this
change. The light recording had a 118 ms gap between the first two visible
changes during navigation. The spring advances across missed frames, but Safari
may still skip intermediate positions. Compare the motion strips alongside
the timestamps when tuning this interaction.

Baseline changes require approval on the current PR commit. Configure the
`reviewed` check as required in branch protection to enforce this at merge.
The workflow never refreshes baselines. Review the evidence before using
the manual refresh command below.

## Repeatable visual checks

On a dedicated portrait iPhone 17 simulator running iOS 27.2, use Safari at
100% zoom with the bottom address bar expanded and default demo tint.
Start the demo with `npm run demo`. From the repository root, run the following
with a fresh absolute output directory and Python 3 with Pillow installed.

```sh
reference/capture.sh "$UDID" /tmp/ios-candidate
python3 reference/compare.py /tmp/ios-candidate
```

The capture sets Large (default) text and standard contrast, takes light and
dark screenshots, and restores the previous settings on exit. It launches
Components with City empty and the disclosure closed, then the native Forms
tab over black, then Safari Forms at the top with City empty. The native
and Safari backgrounds and icons differ. Compare each implementation with
its own baseline, then inspect the paired crops for alignment and material.
Check the full captures for load errors or unexpected Safari chrome first.

The script writes eight `*-crop.png` and eight `*-diff.png` files. Exit codes
are 0 for a match, 1 for visual changes, 2 for invalid captures and 3 for
comparison errors. Run `python3 reference/test_compare.py` with FFmpeg to check detection
with synthetic screenshots reconstructed from the reviewed crops.

The comparison ignores intensity differences up to 16/255 and fails if
more than 0.5% of a region changes. Inspect the candidate's `*-diff.png`
alongside the baseline before running `python3 reference/compare.py
/tmp/ios-candidate --refresh`. Review all eight replacements in the diff.
Two runs matched. Moving the Safari City crop down one point changed 5.22%
in light mode and 5.43% in dark mode.

## Motion and accessibility observations

Compared on a portrait iPhone 17 simulator running iOS 27.2. Use the same
simulator for both implementations. Record with `xcrun simctl io "$UDID"
recordVideo motion.mov` and stop with Control-C. Use frame timestamps,
since simulator video has a variable frame rate. On the web, sample the
bounding rect, opacity and computed rotation with requestAnimationFrame.

### Disclosure and status overlay

Open Components and tap More details. Track the Save label below the group
and the two arms of the chevron. The two-line panel moves Save by 72pt.
These are approximate samples from the first visible change.

| Elapsed | Native expansion | Native collapse distance | Chevron turn on opening |
| --- | ---: | ---: | ---: |
| 50ms | 25pt | 25pt | 15° |
| 100ms | 48pt | 48pt | 33° |
| 200ms | 68pt | 67pt | 65–72° |
| 350ms | 72pt | 72pt | 90° |

Safari measured 48pt and 34° at 106ms after the change. The regression
checks allow 4pt for movement and 8° for the small rasterized chevron.
The rows and chevron have separate curves. CSS reversal keeps position
but cannot carry the native spring's velocity.

Launch with `-components -short` to repeat with a single line. Save moved
from y=700 to 752pt, reaching 725pt about 60ms into expansion and 749pt
by 200ms. During rapid activation it reversed at y=743 without snapping
to either endpoint. In Safari, use “Pack liquids separately.” as the panel
text. Opening, closing, then toggling again after 105ms and 95ms gave
52, 0, 47, 31 and 52pt in light mode and 52, 0, 43, 23 and 52pt in dark
mode. Intermediate samples depend on when Safari paints the first frame.

Tap Save, then Undo. Native Undo moved up about 66pt from its first
legible frame, within 1pt of rest by about 450ms. Entry was roughly
45%, 80% and 94% complete at 100, 200 and 300ms. Safari had covered
82% at 101ms before calibration and 46% at 107ms afterward. Undo moved
down about 65pt over 230ms before fading from view. Sonner unmounts a
dismissed message after 200ms, so the web exit ends then. Its travel
is one toast height, 52pt for a single line. The native status overlay
is an app composition. It still moved under Reduce Motion. Sonner skips
motion under that preference, including on the stacked messages that
have no native equivalent.

### Sheet, alert and keyboard

Press the centre of the New trip toolbar for 80ms, then drag down.
The following results agreed between SwiftUI and Safari. The distances
bracket the tested outcomes, not exact thresholds.

| Velocity | Hold before release | Drag distances | Result |
| --- | --- | --- | --- |
| 270pt/s | 250ms | 45, 90, 160, 220pt | Returned to rest |
| 1500pt/s | none | 80, 160pt | Dismissed |

For an interrupted return, drag 150pt over 650ms. Start a second 70pt
drag 75ms later, 105pt below the original point. Use a continuous input
batch because XCUITest waits for idle between gestures. The native title
reversed from y=454pt with a resting y=445pt. Safari reversed from
y=367pt with a resting y=355pt. Both settled again without dismissal.
The web uses Base UI's transform alone. Applying its CSS displacement
as well had moved the sheet 258pt for a 140pt drag.

For a committed dismissal, drag down 160pt in 90ms, wait 40ms and
swipe up 165pt starting 230pt below the first touch. The second swipe
did not recall the sheet in either app in light or dark mode. The delay
is the requested interval between gestures, excluding input dispatch.

The native grabber was 58pt wide. The alert measured 320 × 152pt with
140 × 48pt actions, an 8pt gap and about 20% dimming. It opened from
about 116% scale over 250ms and faded out without shrinking.

Type Coast in Name, then change Type to Holiday. Both retained both
values. SwiftUI kept the keyboard and caret in Name throughout. Safari
dismissed the keyboard to show its system select menu. Tapping Notes
brought it back and scrolled the editor above it. The page cannot
control the system menu or keep its keyboard open.

### Navigation and buttons

Launch with `-navigation`. With the subtitle, a one-point sweep in both
directions showed the large title at 71pt and the compact title at 72pt.
At rest, the large title and subtitle started at x=16pt, y=122.7pt and
161pt. Their font sizes were 34pt and 11pt. The compact pair used 15pt
and 12pt. A 30pt pull down moved the large pair down 30pt. Safari uses
the measured switch point at default size and adjusts it for text height.
Native scroll snapping and refraction are still approximations.

Repeat with a 112pt drag over 1.3s, then a 300pt flick over 150ms
and a 265pt reverse drag after 80ms. Safari reached offsets of 451pt
and 464pt in the light and dark runs. The compact pair disappeared
together on reversal and stayed hidden through negative overscroll.
The gradient fades in over the 54pt heading, without a separate hairline
or a timed transition that could lag behind the scroll position.

Dragging Lists to Theme selected Theme. Releasing over Controls horizontally
and 200pt above the bar still selected Controls. In Safari, suppressing
default single-touch link handling avoided premature pointer cancellation.
A 150ms press followed by a 500pt/s drag from Forms to Lists and a tap back
passed in both appearances.

Use Controls, Forms and Theme in the native navigation fixture for
white, black and moving 32pt blue/orange stripes. In Safari hide the main
content and scroll the same pattern behind the bar. Over black, native
bar samples outside the pill were about 131/255 in light and 30/255 in
dark. Safari went from 179 and 20 to 129 and 28. Over white in dark
mode, the bar measured 183 native and 181 in Safari. A nested backdrop
filter could make the selected region lighter than the dark bar. A plain
translucent tint tracks the changing material, though the native pill
adjusts its contrast locally and bends the stripes around its edge. In dark mode the selected region over black and white measured 9 and 144 natively, compared with 19 and 118 in Safari.

For the WebGL2 comparison, open Theme in Safari and scroll the 32pt
stripes behind the tab bar. Compare with Theme in the native fixture.
On iOS 27.2 in both appearances, the 360 × 62pt bar drew into a
720 × 124px canvas. Drag up 98pt over 1.2s, reverse 80pt over 800ms,
then drag from Theme to Lists and back. The material followed the
stripes and moving selection. Linear interpolation between mip levels
and neighbouring texels removed the hard bands visible with nearest
texel sampling. Native glass has stronger local colour adaptation,
especially around the selected icon in dark mode. The Theme example uses a supplied canvas texture.

For ordinary HTML, open Lists and move the itinerary under the bar.
In the iOS 27.2 simulator a CSS backdrop filter with an SVG offset was
accepted but left stripe positions unchanged. Canvas lacked
`drawElementImage`. The HTML path instead reconstructed a 392 × 94px
strip for the 360 × 62pt bar. In both appearances, the colour followed
the list through a 98pt upward drag and an 80pt reversal. Compare with
the glass canvas hidden to see the difference at the outer rim and pill.
The WebKit regression covers a colour change and scroll with a black,
opaque bar so ordinary backdrop blur cannot produce a false positive.
These checks do not establish a frame rate on physical devices.

Launch with `-controls`. Prominent button heights were 28, 34.3 and
50.3pt. The packing symbol had a 25.7pt frame and a 22pt visible circle.
Leaving Primary and releasing outside recorded no hit. Moving from
(200,176) to (340,176) and back over 800ms recorded one hit.
On selection, the blue circle reached 20pt in the first visible frame
and 22pt 17ms later. Deselection took about one frame too. The touch
checkbox now changes fill and mark together without a 150ms scale-in.
Safari uses a 22px circle with a 48px target. The surrounding SwiftUI
list row highlights independently of the symbol.

### Accessibility settings

Check the first four lines of `reference/run.sh "$UDID" --colors`
for UIKit's actual preferences and body size. Compare with Safari's
`matchMedia` results after refreshing. Run the eight combinations of
Reduce Motion, Reduce Transparency and Increase Contrast in both light
and dark appearances. Use Settings → Accessibility → Motion and Display
& Text Size. The screenshots in the default baseline directory are for
standard settings only.

| Setting | Native observation | Safari observation |
| --- | --- | --- |
| Reduce Motion | DisclosureGroup still moved 72pt in about 340ms, including with both other settings enabled. | The media query matched. Touch disclosure retains the native motion. Sheet, alert and toast transitions are suppressed. |
| Reduce Transparency | The sheet became opaque independently of contrast. | The transparency query stayed false in all 16 captures. With contrast off the bar and sheet retained 14px and 24px blur. |
| Increase Contrast | Stronger grabber and placeholder contrast. | The contrast query matched after refreshing, with opaque bar and sheet fills. Some first loads retained the previous value. Recheck after changing settings. |
| All three | Opaque sheet, higher contrast and retained disclosure movement. | Motion and contrast matched, transparency stayed false. Both glass filters computed to none. |

Large, XXXL and Accessibility Large produced body sizes of 17, 23 and
33pt. Compared the light form and dark sheet with Increase Contrast off
and on. The demo scales rems from the system body font. At 33pt the sheet
keeps fixed insets, caps its title at 20px and places the picker below
its label. Neither page nor sheet overflowed horizontally. The demo's
extra description, Notes and Clear notes require more vertical space
than the two-row reference, especially with Safari's larger toolbar.

### Glass device runs

[24 December 2026 repeat](measurements/2026-12-24-iphone-14-pro/README.md)
records power and refresh settings before all 64 passes. All 32 glass passes
ran at full quality. With the Safari 60fps preference on, Instruments measured
about 57–60 display swaps/s during sampled 1,000-row glass scrolls in Safari
and the Home Screen app.

[Physical iPhone 14 Pro results and exports, 22 December 2026](measurements/2026-12-22-iphone-14-pro/README.md)
include 64 passes across Safari and the Home Screen in both appearances,
plus three Safari Instruments traces. The dark sweep showed 60 composite
swaps/s. In light sweeps with Safari’s “Prefer Page Rendering Updates near
60fps” on and off, Instruments recorded 59.5 and 114 composite swaps/s
respectively. The worker submitted about 120 draws/s throughout. These
traces cannot establish how many distinct frames either canvas displayed.

The original iPhone 14 Pro screenshots showed 60 FPS for both renderers at 500
rows, 17 ms p95 and no frames over 25 ms. At 1,000 rows CSS blur recorded 60 FPS,
18 ms p95 and no slow frames. The glass pass recorded 60 FPS, 17 ms p95 and one
slow frame, but hit the node limit throughout. That pass measured fallback.
Power and refresh settings were not recorded.

1. Open the demo at `/ios-ui/stress/` in Safari. Under **Device test and export**
   enter the model, iOS version, appearance, Low Power Mode, Limit Frame Rate and
   any experimental browser frame-rate settings. Use standard transparency and
   contrast for timing. Test accessibility fallbacks separately.
2. Tap **Run all 16 passes**. Keep the page in front for about two minutes.
   Each size runs CSS and glass in both orders. **Export JSON** after completion.
3. Add the stress page to the Home Screen as a web app. Launch it there and
   repeat. Check that the export reports standalone mode. Either
   `navigatorStandalone` or `displayModeStandalone` is sufficient. A null
   `navigatorStandalone` means the browser did not expose that flag. Repeat in dark mode.
4. Compare warm-up cadence (Hz), callback FPS, p95 (ms), count over 25 ms and
   percentages for reduced sampling, node budget and timing fallback. The 750 ms
   warm-up excludes the first 150 ms. A callback near 120 Hz shows scheduling
   capacity only. Confirm displayed frames with a separate presentation trace
   or high-speed recording. Simulator results cannot establish ProMotion support.

On the iOS 27.3 iPhone 17 Simulator, Safari recorded 60 callback FPS, 17 ms p95,
zero intervals above 25 ms and zero fallback at 500 rows in dark mode and 1,000
rows in light mode. A separate WebKit run completed all 16 passes with no node
or timing fallback. On the iPhone 14 Pro, both the Safari and user-confirmed Home Screen runs
completed all 16 passes with 17 ms p95 throughout, approximately 60 Hz callback
cadence and no reduced sampling or fallback. At 1,000 rows the glass runs had
one interval over 25 ms per Safari pass and none in either Home Screen pass.
The original export labelled both runs as browser. It did not record the iOS
standalone flag, power mode or frame-rate settings, so the reason for the
60 Hz cadence remains undetermined.

### Selected tab material

On an iPhone 17 simulator running iOS 27.3, sample the selected tab at
mid-height, clear of the symbol. In the native navigation fixture, Forms
covers black and Controls covers white. In Safari, keep Forms selected,
hide the children of `main` and fill the viewport with a horizontal
gradient that switches from black to white at 60%. Sample 8pt inside
the left and right ends of the pill at y = 724pt with the toolbar open.

| Appearance | Native over black / white | Safari over black / white |
| --- | --- | --- |
| Light | 99 / 235 | 99 / 234 |
| Dark | 10 / 143 | 10 / 143 |

Values are grey levels out of 255. The shader interpolates between the
native endpoints using the filtered backdrop brightness. For HTML it shades
the live blur with translucent black, leaving the reconstructed colour at
the rim. Without a readable source, the selection retains the CSS tint
and uses the unadjusted app accent.

For the ink comparison, use the same solid backgrounds and tabs in Safari
as in the native fixture. Sample the most frequent saturated blue pixels
inside the icon and label, away from antialiased edges. These are rendered
RGB values in the default blue, with standard accessibility settings.

| Appearance and page | Native | Safari |
| --- | --- | --- |
| Light, Forms over black | 0, 93, 199 | 0, 94, 199 |
| Light, Controls over white | 0, 130, 247 | 0, 130, 247 |
| Dark, Forms over black | 6, 151, 255 | 6, 151, 255 |
| Dark, Controls over white | 88, 226, 255 | 87, 226, 255 |

The web fits a colour curve to these four samples. Its response to other
tints, intermediate tones and patterned backgrounds is an approximation.

### Raised tab lens

On an iPhone 17 Simulator running iOS 27.3, start the native navigation fixture
with Forms selected. Drag along y = 822pt from x = 244 to 74 over two seconds,
then reverse towards Theme. In Safari open Forms and repeat at y = 724pt
with the bottom toolbar expanded. Repeat the leftward drag over 280ms.
Check the middle of the drag and the final position with both appearances.

The native pill measured about 98 × 54pt at rest. During the slow drag the
raised outline measured about 120 × 72pt. In Safari it was about 120 × 72pt
on the same four-link layout. Both selected Controls after the leftward drag.
Pause halfway between Forms and Lists. In both renderers parts of both
icons turn blue and bend through the lens while the uncovered strokes
keep their ordinary colour. The web samples a cached texture of the SVGs
and labels. Canvas text metrics, the exact displacement and the coloured
fringing at the native rim can differ. The CSS fallback keeps icons and
labels stationary. The shader is clipped
to the bar, so CSS supplies the raised outline and shadow beyond its bounds.

For the speed comparison, drag 170pt in 2s, 600ms and 280ms, starting
from Forms or Controls. The middle of the slow native pull stayed close to
120 × 72pt. The 600ms pull reached roughly 126 × 66pt and the 280ms pull
roughly 133 × 60pt. These are outline estimates from 30fps recordings.
Input dispatch adds time to the requested durations. The web uses the
spring's speed so a reversal first relaxes the outline before stretching
it in the other direction. A stationary hold returns to about 119 × 72px.

The 3px drag threshold, resistance, velocity response and spring constants
are approximations. Simulator captures establish shape and destination,
not the exact native spring curve. For reversal, cancellation and re-grab,
drag partway between centres, reverse and interrupt the return. Check that
the original link stays current until navigation commits. With Reduce Motion
the discrete preview remains and the raised lens stays hidden.

### Refresh experiment

Use the demo's Glass stress test → Device test and export → Compare main-thread
and worker draws. The experiment submits the same 720 × 124px striped shader
scene to two WebGL2 contexts. There is no live DOM reconstruction in this test.
The worker uses timed deadlines and skips missed slots. A six-second run in
iPhone 17 Simulator Safari on iOS 27.3 reported 60.0 main-thread and 119.9 worker
draws per second. Both bars were visible. Headless WebKit can report worker
draws even when the transferred surface is blank in a screenshot.

1. Record the iPhone model, iOS, Safari or standalone mode, power and frame-rate
   settings. Start a separate camera at 240 fps. Use a short exposure and keep
   both bars in view. Screen recording may itself limit the captured rate.
2. Start the test. Let both bars sweep, then drag along either bar. Export JSON.
   Input rate uses the time from the first to last pointer move, including pauses.
   The draw interval statistics measure submissions, including repeats.
3. Inspect a steady one-second interval of the original footage. Each bar shows
   a four-bit binary counter, most significant bit first, wrapping after 15.
   Count distinct changes per bar over the same 240 camera frames. A skipped
   counter value indicates a missed observation or presentation. Exclude torn
   or ambiguous frames and repeat if the markers are unreadable.
4. Record this estimate alongside the export. The browser leaves presentedHz
   null because it cannot observe physical panel refresh. Repeat in both
   appearances and compare with the native TabView drag on the same phone.

#### iPhone 14 Pro, Safari, light appearance

Both bars rendered on the physical phone. During an automated drag, the main
thread submitted 60.0 draws/s (19 ms p95, one interval above 25 ms), and the
worker submitted 120.1 draws/s (10 ms p95, none above 25 ms). The injected
gesture delivered 77 pointer moves at 40.3 events/s. This does not establish
the sampling rate of a human touch. During an automatic sweep, the rates
were unchanged, p95 was 17 ms and 10 ms respectively, and neither bar had a
slow interval. Rates use the time between first and last draws, so rounding
the clock can put the estimate slightly above the target. No external camera
trace was captured. Displayed frame rate remains unverified.

On the same phone, a three-second drag from Forms through Lists to Controls
magnified the Lists icon and label mid-drag, then selected Controls on release.

### Glass controls

Run `reference/run.sh <simulator-udid> -glass-controls` and open
`/ios-ui/#glass-controls` in Safari. At default text size on the iOS 27.3
iPhone 17 Simulator, the native switch track measured about 62 × 28pt.
The switch and slider shared a 36 × 24pt resting thumb, growing to about
58 × 38pt during a drag. The slider track was 6pt high. The segmented
picker used a 32pt track and a 28pt resting selection. The web controls
keep at least 44px for interaction around those visual bounds.

Drag Silent mode across its midpoint and back, then move Volume slowly
from 40% towards 85% over 2.5 seconds. Continue from Week to Day. Repeat
in dark mode. Safari previously selected the nearest label during the
range drag, even selecting the section heading if only labels were protected.
The touch stylesheet now pauses selection while a control lens is pressed.
Verify selection returns after release and cancellation.

CSS transmits the live track through the lifted surface. Native glass also
bends the track and glyphs at the edge. The shared spring approximates lift
timing. The browser handles native range tracking, keyboard increments
and radio focus. Reduce Motion disables lift and positional transitions.
[Slider and stepper](#slider-and-stepper) replaces the slider part of this section.

### Slider and stepper

All measured on an iPhone 17 Simulator running iOS 27.3 (24C64) at the default text size.
Launch with `-glass-controls`, and add `-rtl` for right to left. The app prints
the time and value of each change. Read them with

```sh
xcrun simctl launch --console --terminate-running-process "$UDID" dev.ios-ui.reference -glass-controls
```

The numbers below came from a temporary XCTest target. It sent continuous touch
paths, logged each `UITouch` timestamp and sampled the presentation layers with
CADisplayLink. The same paths then ran in Safari against the built demo, with
the page logging its own pointer, input and scroll events.

| Stepper | Native | Safari |
| --- | --- | --- |
| Tap | Changes on release | Same |
| Hold, steps 1–5 | 507, 1007, 1508, 2010, 2510ms | 502, 1002, 1502, 2002, 2502ms |
| Steps 6–20 | About 101ms apart | 100ms apart, within 3ms |
| From step 21 | About 51ms apart | 50ms apart, within 4ms |
| Slide to the other half | Reverses on the same beat, and the step count carries on | Same |
| Leave and return | No steps outside. The next one falls on the original beat | Same |
| Release outside, or after repeating | No extra step | Same |
| Step past a bound | 4 → 5 → 3 → 1 → 0 for 0...5 by 2 | Same |

The control is 93 × 32pt, and the pressed half darkens by 20/255 at once, without a
fade. A button dims at its bound, and loses its highlight if it's held there. The
fills are 9% and 8% in light and dark, and 40% and 20% with Increase Contrast.
Safari uses `plus-darker` to match the press, and measured 19/255 darker in dark mode. Other browsers use a plain overlay.
The web control accepts touches in a 44px tall area, so tracking continues 6px
further above and below than it does natively.

| Slider | Native |
| --- | --- |
| Touch on the track | Ignored. A touch 24pt from the thumb's centre dragged it, and 30pt did nothing. |
| Press | The thumb grows from 37 × 24pt to 59.9 × 38.8pt in about 115ms, then settles at 57.3 × 37.2pt by 350ms. |
| Release | Back to size in about 200ms, dipping to 36 × 23.4pt before it settles. |
| Start of a drag | About 10pt, more when touch samples are further apart. The thumb doesn't jump to catch up. |
| Tracking | One track width of finger travel covers the range, so the thumb moves about 10% less than the finger. |
| Vertical strays | Ignored once the drag starts, at least to 150pt. |
| Past the end | The value waits until the finger returns. The thumb stretched about 1.5pt for 2.7pt and 5.4pt for 14.7pt. |
| Release in motion | Glides on, slowing by about 1% each millisecond. Travel is about a tenth of a second at the release speed. |
| Release after holding still | No glide. |
| Steps | The value and thumb jump to the nearest step. A labelled slider draws 3pt ticks, 7.5pt below the track's centre. |
| Right to left | Mirrors the track, drag and glide. The stepper puts increment on the left. |
| Disabled | The slider fades to 50%. The stepper dims its symbols only. |
| Reduce Motion | The thumb doesn't grow. The glide stays, but slows in about 60ms rather than 100ms. |

In Safari an 80px drag held before release took Volume from 40 to 61 and stayed
there. A 60px flick took it from 48 at release to 33 over about 360ms. A press
that strayed 120px vertically kept its drag. A quick vertical flick that started on
either control scrolled the page. Light and dark gave the same values.

Approximations and limits:

- The web ignores finger movement older than 100ms when it works out the release speed.
  Simulated touches send nothing while still, so native could glide after a short pause.
- The spring constants and the 16px limit of the stretch are fitted to these samples.
- The web thumb is 36px wide, shared with Switch, and doesn't squash with speed.
- A native stepped slider sometimes settled one step further on after a release, or one
  step back. The web rounds the end of the glide.
- With Increase Contrast, native keeps the slider track unchanged. The web adds an outline.
- Browsers can't play the native haptics.
- WebKit doesn't mirror a range input's arrow keys. Right to left, Right still raises the
  value although the thumb moves left, and Left lowers it. Slider keeps this. Up and Down
  are unaffected, and Stepper uses only those. The native behaviour is unknown: with Full
  Keyboard Access on, XCTest's key events didn't move focus in the simulator.
- The raised thumb's rim is brighter than native in dark mode. It is the lens surface
  shared with the other glass controls.
- Native exposes one Stepper holding Decrement and Increment buttons. Safari exposes a
  text field with the value, then the two buttons.
- Safari kept the previous contrast setting until it was relaunched.

XCTest delivers touches less evenly than a finger. None of this has been checked on a
physical iPhone or with VoiceOver running, and display refresh wasn't measured. In Safari,
right to left, Reduce Motion and the disabled states are covered by WebKit tests or the
resting screenshots, not by simulator gestures.

## Floating glass and presentations

Run `reference/run.sh <UDID> -glass-surfaces` and open `/ios-ui/glass/` in
Safari on the same simulator. Use the palette for 32-point stripes. Scroll
across a stripe boundary, hold a button, release outside, present each
overlay, drag the sheet partway down, then focus Name. Repeat in dark mode.

On the iPhone 17 simulator with iOS 27.3, the SwiftUI glass circle measured
about 58 points at rest and 74 pressed. Safari matched those diameters with
a 1.27 scale. A narrow band bent the stripe boundary around the circle.
The web approximation uses an 8-point band for buttons and 10 points for
presentations, with 34-point alert and sheet top corners and 58-point
sheet bottom corners. The grabber and labels sit above that band. Checked
light and dark with default accessibility settings. A short drag returned
the sheet to rest and opening the software keyboard raised it.

Safari cannot read the native compositor backdrop. The sampled HTML edge
can differ over media, shadows and text, particularly during fast movement.
System Reduce Transparency only takes effect if the browser reports it.
WebKit automation covers increased contrast, reduced motion, viewport
resizing and missing WebGL. On Forms, alternating five alerts and five
sheets created ten detached renderer contexts and deleted ten programs
on dismissal. These counts measure cleanup, not device GPU memory or FPS.

## Paired toolbar glass

Run `reference/run.sh <UDID> -glass-groups` and open `/ios-ui/glass/groups/`
in Safari. Compare light and dark with the default text size. The first nine
rows use gaps of 0, 4, 8, 12, 16, 20, 24, 32 and 40 points. On the iPhone 17
simulator running iOS 27.3, two 96 × 48 capsules in a SwiftUI
`GlassEffectContainer(spacing: 32)` had midpoint heights of approximately
34, 30, 24 and 18 points in the first four rows. The tips touch in the
fifth row and pull apart in the sixth. Tap the last row to change the gap.
In Safari, use Split and Join, reverse mid-transition and cycle Stripes,
Cards and Plain. The demo uses a 300 ms CSS transition as a test input.
The native spring timing has not been matched.
