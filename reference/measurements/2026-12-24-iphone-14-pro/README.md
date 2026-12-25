# iPhone 14 Pro · 24 December 2026

The phone ran iOS 27.3 and Safari 27.3 with the demo built from `dd8ce6c`.
Before testing, the device owner confirmed Low Power Mode and Limit Frame
Rate were off, Prefer Page Rendering Updates near 60fps was on and System
Haptics was on. These settings stayed unchanged. The device reported Large
text, standard contrast, Reduce Motion off, Reduce Transparency off and
VoiceOver off. The initial appearance was light.

## Scrolling list

A temporary local script started the demo's 16-pass test and collected its
JSON export. Each size (50, 200, 500 and 1,000 rows) ran CSS blur, HTML
glass, HTML glass and CSS blur in sequence. Each pass warmed up for 750 ms
and scrolled for six seconds. Screenshots, taps on the heading to keep the
phone awake and Instruments may have affected timing.

Both [Safari light](browser-light.json) and [Safari dark](browser-dark.json)
reported a 393 × 695 viewport. [Home Screen light](standalone-light.json)
and [Home Screen dark](standalone-dark.json) reported 393 × 793 and
`navigator.standalone === true`. The display-mode query returned false
in all four runs. Each row below covers eight passes.

| Run | Renderer | Warm-up Hz | Callback FPS | Worst p95 (ms) | Intervals >25 ms | Max fallback (%) | Max reduced (%) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| light-browser | CSS blur | 56.67–60.00 | 58.62–60.57 | 17 | 4 | n/a | n/a |
| light-browser | HTML glass | 59.90–60.00 | 59.62–59.96 | 17 | 6 | 0 | 0 |
| dark-browser | CSS blur | 59.90–60.03 | 59.62–59.96 | 17 | 3 | n/a | n/a |
| dark-browser | HTML glass | 59.90–60.00 | 59.45–59.96 | 17 | 3 | 0 | 0 |
| light-standalone | CSS blur | 59.90–60.00 | 59.45–59.96 | 17 | 4 | n/a | n/a |
| light-standalone | HTML glass | 59.90–60.00 | 59.78–59.96 | 17 | 5 | 0 | 0 |
| dark-standalone | CSS blur | 59.90–63.33 | 59.46–59.96 | 17 | 1 | n/a | n/a |
| dark-standalone | HTML glass | 56.57–60.00 | 58.63–59.96 | 17 | 7 | 0 | 0 |

The original 1,000-row glass pass hit the node budget throughout. All 32
glass passes here used HTML glass at full quality, including all eight
1,000-row passes. This matches the [22 December runs](../2026-12-22-iphone-14-pro/README.md).
Every pass had a 17 ms p95 interval. A single run per combination cannot
establish a difference between appearances or launch contexts.

## Display timing

Instruments recorded Display and Core Animation FPS with Animation Hitches
attached to [Safari in light mode](browser-light.csv) and the [Web process
in dark mode](standalone-dark.csv). Thermal state was nominal in both.
For each trace, subtract the timestamp recorded just before pressing Run
from the trace start time, then add the Instruments event offsets. Count
surface swaps in the half-open windows below using `since_click_ns`.
Both fall within the two consecutive 1,000-row glass passes. Alignment
uses wall clocks and the scheduled pass durations, so the windows exclude
pass boundaries. Each full run took about 109.46 seconds through export.

| Seconds from Run | Safari swaps | Home Screen swaps |
| --- | ---: | ---: |
| 90–93 | 176 | 180 |
| 97–100 | 180 | 170 |

The display compositor swapped surfaces about 57–60 times per second
in these windows. Neither launch context demonstrated sustained 120 Hz
with the 60fps preference on. These counts include the whole display
and cannot identify unique frames on the glass canvas. The earlier
114 swaps/s observation used a different workload with the preference
off. This test leaves that configuration unmeasured for the list.

## Haptic feedback

With System Haptics on, the physical phone ran the opt-in page in Safari
and the Home Screen app in both appearances. Automated taps selected Bus,
repeated Bus, selected Train and activated Save trip. In each sequence
the selection changed twice and the save counter advanced once. The
[exports](haptics.json) show three actions per sequence with user activation
and an unavailable Vibration API. The repeated Bus tap added no action.
The second appearance in each context retains the first three samples.
Read the newest three for that appearance.

These exports cannot establish what a person felt. In a later session the
same day, the SwiftUI fixture was signed with a different team and launched
with `-haptics` on the same phone. The device owner reported that the native
haptics worked as expected and that the [published web page](https://humanator.github.io/ios-ui/stress/haptics/)
produced none. This was a single report by feel, without per-action notes
or a new export.
