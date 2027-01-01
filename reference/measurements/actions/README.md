# Actions on iOS 27.3

Captured on the iPhone 17 simulator at 402 × 874 points and 3× scale.
Open the reference app with `-actions`, choose Files and tap Delete.
In Safari open `/ios-ui/compare/live/?component=actions` and tap Delete.
Compare relative to the trigger. Safari's address bar and the native navigation
bar put the list at different vertical offsets.

| Appearance | SwiftUI | Safari |
| --- | --- | --- |
| Light | [Native](light-native.png) | [Web](light-safari.png) |
| Dark | [Native](dark-native.png) | [Web](dark-safari.png) |

SwiftUI presents a confirmation beside the source button. The body is about
240 pt wide with a 48 pt action and 16 pt outer inset. Cancel by tapping
outside. In dark mode the page dims. The native arrow blends into the
material with a curved join. The CSS arrow has straight edges and approximates
the fill because Safari composites its backdrop separately. The web material
also differs over the blue area behind the glass.

These captures cover the anchored destructive confirmation and surrounding
controls at rest. They do not measure motion, establish physical-device
performance or approve the other presentations. Check the other rows and
the Edit sheet independently.

## Motion on iOS 27.3

On 2 January 2027, recorded the Actions fixture on the iPhone 17 simulator
with touch overlays disabled. Open Actions, Sort by, Info, Delete and Edit
in that order. After each opens, tap outside and wait at least 900 ms.
The first four taps and dismissals are repeated for the two menu controls
after changing the trigger animation. Use the same light or dark appearance
for both recordings. Keep the list at the top.

### Visible changes in the original runs

Each cell shows opening / dismissal in milliseconds. These are single-run
observations including the trigger and backdrop, measured from the first
to the last active frame. They do not measure input latency, CSS duration
or display refresh rate.

| Control | Native light | Safari light | Native dark | Safari dark |
| --- | --- | --- | --- | --- |
| Menu | 415 / 393 | 280 / 97 | 400 / 375 | 450 / 115 |
| Pop-up button | 460 / 445 | 484 / 99 | 430 / 375 | 467 / 115 |
| Popover | 400 / 110 | 283 / 64 | 300 / 100 | 184 / 82 |
| Confirmation | 455 / 145 | 435 / 85 | 368 / 113 | 451 / 328 |
| Medium sheet | 533 / 145 | 535 / 148 | 528 / 143 | 502 / 165 |

The popover fixtures have different content and widths. The dark Safari
confirmation backdrop changes abruptly at unmount. Neither comparison
isolates the panel's spring. No global timing changes were inferred from
these differences.

### Gestures and continuous motion

In light mode, swipe across the three dots from x=183 to 220 at y=610
(native) or 580 (Safari). Tap Edit, swipe up from y=453 to 135 and then
down from y=87 to 515 along the centre line. Both sheets expanded and
dismissed. Expansion showed 590 ms of activity in SwiftUI and 532 ms in
Safari. Downward dismissal showed 278 and 168 ms respectively. The native
page control advanced one page and Safari advanced two. The web range
input maps position to an absolute index. One fast swipe cannot establish
a native velocity threshold.

The eight-spoke spinner changed every 100 ms at the median in both
appearances on both platforms. This was measured over the first 1.45 s
in the 20 pt square at x=36, y=444 native or y=416 Safari, counting frames
where more than 150 device pixels changed by at least 10 gray levels.
The linear progress bar and empty state are static in this fixture.

### Reproduce the analysis

Use Python 3 with Pillow, ffmpeg and ffprobe. Keep the native recordings'
names prefixed with native. Each group in the JSON contains pairs of
recording timestamp in milliseconds and changed pixel count. At 402 × 874,
count changes of at least 18 gray levels between rows 85 and 762. Require
140 changed pixels and split bursts at gaps over 350 ms. Check the
settled frames for correct ordering before using the recovery script.

```sh
python3 measure.py native.mp4 > native.json
python3 measure.py safari.mp4 > safari.json
python3 recovery.py native.mp4 safari.mp4
```

### Trigger recovery after dismissal

The menu disappears quickly in SwiftUI. Its label then resolves from a blur.
A frame-to-frame threshold misses the low-amplitude tail. Instead, compare
each trigger crop with its settled frame at up to 850 ms after dismissal.
The two numbers emitted per trigger are the last timestamps with at least
500 and 100 device pixels differing by 20 gray levels. The table uses the
100-pixel threshold, relative to the first active dismissal frame.

| Trigger | Native | Safari before | Safari after |
| --- | ---: | ---: | ---: |
| Actions, light | 675 | 0 | 535 |
| Sort by, light | 726 | 0 | 550 |
| Actions, dark | 640 | 0 | 514 |
| Sort by, dark | 624 | 0 | 517 |

Zero means no detectable return animation. Touch triggers now restore
opacity over 300 ms and blur over 650 ms after a 100 ms delay. The label
still resolves earlier than the reference. CSS blur and the system material
have different falloff. Desktop and Reduce Motion skip the effect.

The [frame samples](motion.json) preserve the activity traces for the
original runs, final menu reruns and light-mode gestures. Each is a single
simulator take. The data does not cover physical touch, interruption during
a spring, nested menu tracking or scrolling at a detent boundary.
