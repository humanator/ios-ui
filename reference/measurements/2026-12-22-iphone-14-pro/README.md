# iPhone 14 Pro · 22 December 2026

Physical iPhone 14 Pro, iOS 27.3, Safari 27.3, build `72178e2`. Xcode reported
1179 × 2556 pixels and a 120 Hz maximum. Text size was Large. Increase
Contrast, Reduce Motion, Reduce Transparency, colour filters and VoiceOver
were off. Low Power Mode, Limit Frame Rate and Safari feature flags were
not independently verified. The iOS version comes from Xcode. Safari's
user agent reports a different OS token.

## Scrolling list

Each Safari and Home Screen export contains both renderer orders at 50, 200, 500 and
1,000 rows. Each pass includes a 750 ms warm-up and six seconds of
scrolling. A temporary local script pressed the existing run button
and collected the JSON blob after completion. Device automation and
occasional screenshots may have added overhead. One run per context and appearance
cannot establish an appearance-related performance difference.

| Context and appearance | Renderer | Callback FPS range | Worst p95 | Total intervals over 25 ms | Fallback |
| --- | --- | ---: | ---: | ---: | ---: |
| Safari light | CSS blur | 59.62–59.95 | 17 ms | 3 | n/a |
| Safari light | HTML glass | 58.62–59.96 | 17 ms | 7 | 0% |
| Safari dark | CSS blur | 59.94–59.96 | 17 ms | 0 | n/a |
| Safari dark | HTML glass | 59.95–59.96 | 17 ms | 1 | 0% |
| Home Screen light | CSS blur | 59.46–59.96 | 17 ms | 2 | n/a |
| Home Screen light | HTML glass | 59.12–59.96 | 17 ms | 2 | 0% |
| Home Screen dark | CSS blur | 58.95–59.95 | 17 ms | 5 | n/a |
| Home Screen dark | HTML glass | 59.46–60.21 | 17 ms | 5 | 0% |

Both [light](standalone-light.json) and [dark](standalone-dark.json)
Home Screen exports reported `navigator.standalone === true` even though
the standalone display-mode query returned false. Both flags were false
in [light](browser-light.json) and [dark](browser-dark.json) Safari.
The Home Screen viewport was 393 × 793 CSS pixels versus 393 × 695
in Safari. Both used a device pixel ratio of 3. The [launch checks](capabilities.json)
found no Vibration API in any combination. The screen sizes in those checks
are browser-reported screen dimensions, distinct from the viewport in each export.

Warm-up cadence ranged from 59.83 to 60.03 Hz in Safari and from
59.85 to 60.00 Hz on the Home Screen. None of the 32 glass passes
reported reduced sampling, node-budget fallback or timing fallback.
At 1,000 rows all eight glass passes exercised the renderer. The original
14 Pro baseline hit the node budget throughout at that size, so comparing
their FPS directly would compare different rendering paths.

## Worker experiment

Both striped surfaces were visible in Safari. These are submissions to
a separate synthetic scene. The drag used automated touches across the
upper bar. Its event rate does not measure human touch sampling.

| Appearance and input | Main draws/s | Worker draws/s | Main / worker p95 | Pointer moves | Input events/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Light sweep | 59.95 | 120.09 | 17 / 10 ms | 0 | — |
| Light drag | 59.95 | 120.07 | 18 / 10 ms | 133 | 44.2 |
| Dark sweep | 59.95 | 120.09 | 17 / 10 ms | 0 | — |
| Dark drag | 59.95 | 120.03 | 19 / 10 ms | 135 | 45.4 |

## Display trace

A separate Safari dark sweep recorded 354 main and 720 worker submissions
([export](worker-dark-trace.json)). Xcode Instruments attached to Safari
with Animation Hitches, Display and Core Animation FPS. The trace began
at 14:27:04.730 AEDT. The browser exported at 14:27:12.354. The device
thermal state was Fair throughout the trace.

[Display samples](display.csv) cover the steady interval from 2 seconds
inclusive to 6 seconds exclusive relative to trace start. Export the
`display-vsyncs-interval`, `display-surface-swap` and
`displayed-surfaces-interval` tables with `xctrace export`. Resolve XML
references and join on the nanosecond timestamps. All three tables had
240 matching events in four seconds. The displayed surfaces alternated
between two buffers. The observed composite cadence was **60 swaps/s**.

This trace cannot identify a specific canvas draw within a composite,
or determine why the maximum display rate was not reached. Keep
`presentedHz` null in browser exports. Repeat with an external 240 fps
camera to count individual counter changes on each bar before making a
per-renderer presentation claim.
