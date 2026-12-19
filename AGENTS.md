# Project goal

Recreate native iOS controls on the web with the highest fidelity possible.
**Fidelity to what Apple shipped in iOS takes priority over every other
project concern.** Apply this to appearance, interactions and animations.

## How to judge fidelity

- Treat the native control on the target iOS version as the source of truth.
  If it differs from Figma, the existing implementation or a test expectation,
  follow the shipped control.
- Use [Apple’s iOS 26 Figma library](https://www.figma.com/design/oDZkU7RERqd1wygV0VceiR/iOS-and-iPadOS-26--Community-)
  for measurements, typography, colours, layered fills and states.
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
