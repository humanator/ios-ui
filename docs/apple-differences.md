# Differences from Apple

Generated from `tests/apple.ts` by `npx vitest run -u`. Don't edit it.

76 measurements are compared with Apple's iOS 26 Figma library, on a 402px wide iPhone unless the name
says otherwise. 11 differ:

| What | Apple | Ours | Does the web force it? | Note |
| --- | --- | --- | --- | --- |
| Destructive button: text | #ff383c (light), #ff4245 (dark) | #e9152d (light), #ff6165 (dark) | No | Apple's increased-contrast red, chosen for legibility. |
| Swipe button: label size | 15px | 13px | No | Smaller, to suit the smaller circle. |
| Swipe button circle: width | 50px | 44px | No | Smaller than Apple's. |
| Sheet field: height | 52px | 53px | No | A row with a divider under it is 1px taller, because the divider adds to its height. |
| Sheet field placeholder: colour | rgb(60 60 67 / 30%) (light) | rgb(60 60 67 / 80%) (light) | No | Placeholders use the secondary text colour, which is much darker. |
| Secondary text: colour | rgb(60 60 67 / 60%) (light), rgb(235 235 245 / 70%) (dark) | rgb(60 60 67 / 80%) (light) | No | Stronger in light mode, chosen for legibility. |
| Warning text: colour | #ff8d28 (light), #ff9230 (dark) | #c55300 (light), #ffa056 (dark) | No | Apple's increased-contrast orange, chosen for legibility. |
| Control outline: colour | rgb(0 0 0 / 12%) (light), rgb(255 255 255 / 17%) (dark) | lab(55.7952 1.43167 -5.06187) (light), lab(47.6931 1.22502 -4.34002) (dark) | No | A solid mid grey, darker than Apple's separators, so controls stand out. |
| Select: outline | 0px | 1px | No | An outlined box, to match our text field. Apple's has no box. |
| Select: text colour | #0088ff (light), #0091ff (dark) | #000 (light), #fff (dark) | No | Ordinary text colour. Apple uses the tint. |
| Select in a sheet: text colour | rgb(60 60 67 / 60%) (light), rgb(235 235 245 / 70%) (dark) | #000 (light), #fff (dark) | No | Ordinary text colour. Apple uses the secondary one. |

## What isn't compared

- A list's corner radius, because the library doesn't draw a whole list. Its row height and text size come from the
  app, not the component.
- A select's open menu, because the phone draws it.
- `card`, `collapsible`, `badge`, `textarea`, `label`, `field` and `sonner`, which have no page in the library.
- Desktop sizes, apart from the tab bar's.

## What a web page can't copy

- Liquid Glass bends the light behind it. Ours blurs and tints it instead.
- The dark selected tab uses blend modes that react to what's behind the glass. Ours is a plain translucent white.
