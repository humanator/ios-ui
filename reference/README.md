# iOS 27 reference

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

The following observations take precedence over the older Figma kit.

- UIKit resolves secondary labels at 60% alpha in both appearances. The separator is
  RGB 60/60/67 at 12% in light mode and 84/84/88 at 50% in dark mode.
  The colour probe prints the sRGB values with and without Increase Contrast.
- The standalone menu uses the tint. Inside a form the value uses the primary label colour
  and the chevrons retain the tint. The standalone picker sits in a 64pt row with a 32pt leading inset,
  including 12pt inside the picker. The form sheet row is 52pt before sheet scaling.
- On a 370pt wide, 52pt tall row, the Delete action is an 87 × 44pt horizontal pill.
  Packed is 92 × 44pt. Both have roughly 10pt of space on each side.
- With XCUITest, press for 0.08s and drag left at 270pt/s. Hold for 0.25s before release.
  A 15pt drag closed, 25–250pt samples opened the action and 260pt deleted the row.
  The web implementation interpolates those boundaries. Faster releases, different row
  widths and spring timing have not been calibrated.

## Component matches

Open **Components** in the native app, or launch with `-components`. Add `-expanded`
to start with the disclosure open. Compare with Controls, Forms and Lists in Safari.

| Registry component | Native reference | Scope |
| --- | --- | --- |
| Card | SwiftUI `GroupBox` | Standard title, body, 16pt inset and system fill. On a grouped light background the fill blends into the page. |
| Badge | `List` row with `.badge` | The default count or status uses trailing secondary text. Coloured variants remain available. |
| Collapsible | `DisclosureGroup` inside a form | Full-width 52pt trigger with a chevron and indented content. Timing is approximate. |
| Field | `Form` section and `LabeledContent` | Use `FieldGroup inset` and responsive rows for inline values. Vertical layouts and validation remain available. |
| Label | Form row title | Body typography for the label, footnote typography for supporting text. |
| Textarea | `TextEditor` in a form row | The row starts at 68pt. The web editor grows with its contents. |
| Sonner | SwiftUI status overlay with `.glassEffect()` | Tap Save to show it and Undo to dismiss. This is an app composition. Sonner provides queueing, dismissal and timing. |
