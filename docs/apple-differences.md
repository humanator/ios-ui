# Differences from Apple

Generated from `tests/apple.ts` by `npx vitest run -u`. Don't edit it.

The target is iOS 27. We check 100 measurements on a 402px wide iPhone unless noted.
The [native reference](../reference/README.md) takes precedence over the iOS 26 Figma library.
Measurements without a newer native comparison still use Figma.

No known differences in the measured properties.

## What isn't compared

- A list's corner radius, because the library doesn't draw a whole list. Its row height and text size come from the
  app, not the component.
- Swipe thresholds interpolate native samples. CSS approximates the spring without carrying velocity through interruptions.
- A select's open menu, because the phone draws it.
- Extra badge styles, card accessories and validation messages are web extensions.
- Sonner uses the reference app's glass status overlay. Its timing and stacking are specific to Sonner.
- Desktop sizes, apart from the tab bar's.

## What a web page can't copy

- Liquid Glass bends the light behind it. Ours blurs and tints it instead.
- The selected tab darkens the blurred backdrop. The shader bends a reconstruction of nearby HTML at the rim or samples an explicit canvas. Safari supplies the live blur underneath.
