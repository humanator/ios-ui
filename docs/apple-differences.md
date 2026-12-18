# Differences from Apple

Generated from `tests/apple.ts` by `npx vitest run -u`. Don't edit it.

72 measurements are compared with Apple's iOS 26 Figma library, on a 402px wide iPhone unless the name
says otherwise. 30 differ:

| What | Apple | Ours | Does the web force it? | Note |
| --- | --- | --- | --- | --- |
| Large button: height | 50px | 48px | No | The theme has one 48px touch size. |
| Large button: text size | 17px | 16px | No | Text uses the preset's sizes, not Apple's body size. |
| Large button: text weight | 400 | 500 | No | Every button label is medium weight. |
| Small button: height | 34px | 36px | No | Between the two Apple sizes, 34 and 50. |
| Small button: text size | 15px | 14px | No | Text uses the preset's sizes, not Apple's subheadline size. |
| Extra small button: height | 28px | 20px | No | The preset's desktop size, also used on a phone. |
| Secondary button: background | rgb(118 118 128 / 12%) (light) | rgb(120 120 128 / 16%) (light) | No | A slightly darker grey fill. |
| Disabled button: opacity | 1 | 0.5 | No | We fade the whole button. Apple turns it grey. |
| Destructive button: text | #ff383c (light), #ff4245 (dark) | #e9152d (light), #ff6165 (dark) | No | Apple's increased-contrast red, chosen for legibility. |
| Checkbox: width | 22px | 16px | No | A small desktop checkbox. Apple's is a larger circle. |
| Checkbox: corner radius | 100px | 4px | No | A square with rounded corners. Apple uses a circle. |
| Tab bar: width | 360px | 396px | No | Our tabs keep their width. Apple narrows four tabs to leave a margin each side. |
| Tab: label colour | #1a1a1a (light) | #000 (light) | No | Pure black. Apple uses a very dark grey. |
| Swipe button: label size | 15px | 13px | No | Smaller, to suit the smaller circle. |
| Swipe button circle: width | 50px | 44px | No | Smaller than Apple's. |
| Sheet field: height | 52px | 53px | No | A row with a divider under it is 1px taller, because the divider adds to its height. |
| Sheet field placeholder: colour | rgb(60 60 67 / 30%) (light) | rgb(60 60 67 / 80%) (light) | No | Placeholders use the secondary text colour, which is much darker. |
| Dialog on a phone: width | 300px | 370px | No | Fills the screen, less a margin, on a 402px phone. |
| Dialog on a phone: corner radius | 34px | 16px | No | The preset's desktop dialog shape. |
| Dialog on a phone: padding | 14px | 20px | No | The preset's touch padding. |
| Dialog title: text size | 17px | 16px | No | Text uses the preset's sizes, not Apple's headline size. |
| Dialog description: text size | 17px | 14px | No | Text uses the preset's sizes, not Apple's body size. |
| Dialog dimming: colour | rgb(41 41 58 / 23%) (light) | oklab(0 0 0 / 80%) (light) | No | Black at 80%, much darker than Apple. |
| Secondary text: colour | rgb(60 60 67 / 60%) (light), rgb(235 235 245 / 70%) (dark) | rgb(60 60 67 / 80%) (light) | No | Stronger in light mode, chosen for legibility. |
| Warning text: colour | #ff8d28 (light), #ff9230 (dark) | #c55300 (light), #ffa056 (dark) | No | Apple's increased-contrast orange, chosen for legibility. |
| Control outline: colour | rgb(0 0 0 / 12%) (light), rgb(255 255 255 / 17%) (dark) | lab(55.7952 1.43167 -5.06187) (light), lab(47.6931 1.22502 -4.34002) (dark) | No | A solid mid grey, darker than Apple's separators, so controls stand out. |
| Default tint: colour | #0088ff (light), #0091ff (dark) | #0088ff (dark) | No | With no tint set, dark mode keeps light mode's blue. |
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
