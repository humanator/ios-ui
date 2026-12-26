# Differences from Apple

Generated from `tests/apple.ts` by `npx vitest run -u`. Don't edit it.

The target is iOS 27. We check 157 measurements on a 402px wide iPhone unless noted.
The [native reference](../reference/README.md) takes precedence over [Apple’s iOS 27 Figma library](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/iOS-and-iPadOS-27--Community-).
See [tokens and component coverage](ios-27-figma.md) for kit differences and gaps.

1 measurement differs.

| What | Apple | Ours | Does the web force it? | Note |
| --- | --- | --- | --- | --- |
| Selected tab: label | #0088ff (light), #0091ff (dark) | oklch(from #0088ff min(l, 0.38) min(c, 0.14) h / 1) (light), oklch(from #0091ff max(l, 0.81) min(c, 0.14) h / 1) (dark) | No | Bound selected tint lightness for small text over moving backgrounds. |

## What isn't compared

- A list's corner radius, because the library doesn't draw a whole list. Its row height and text size come from the
  app, not the component.
- Swipe thresholds interpolate native samples. Interrupted returns sample the visible offset and recent drag velocity. CSS approximates the spring between samples.
- A select's open menu, because the phone draws it.
- Extra badge styles, card accessories and validation messages are web extensions.
- Sonner uses the reference app's glass status overlay. Its timing and stacking are specific to Sonner.
- A context menu's hold times, movement limits and motion. The native reference records them.
- Desktop pixels, gestures and motion are compared separately in the [macOS capture suite](../reference/macos/README.md).

## What a web page can't copy

- Liquid Glass bends the light behind it. Ours blurs and tints it instead.
- The pressed lens of a desktop switch or slider doesn't bend the track beneath it. AppKit's narrows the track and adds coloured fringes.
- A date field doesn't tell the page which segment is selected, so its desktop stepper always moves the day, or the hour for a time.
- A context menu's dimming stops at the page. Safari's own bars stay bright, and there's no haptic tap.
- The selected tab uses a translucent neutral pill and limits tint lightness to keep small text readable over moving colours. The shader bends a reconstruction of nearby HTML at the rim or samples an explicit canvas. Safari supplies the live blur underneath.
