# iOS 27 Figma comparison

Use [Apple’s iOS and iPadOS 27 kit](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/iOS-and-iPadOS-27--Community-)
for design values. The [native measurements](../reference/README.md) take precedence.
This inventory compares kit pages with the public registry. It does not certify every variant,
interaction, contrast setting or material. The [regression report](apple-differences.md)
counts differences from the chosen targets, so it excludes kit differences where UIKit or SwiftUI wins.

## Colours and strokes

Values are light / dark at standard contrast. Compare translucent layers over the same
background. A matching composite on white can hide a different source colour or opacity.

| Role | Kit | Registry and evidence |
| --- | --- | --- |
| Blue | #0088ff / #0091ff | Default tint matches. Selected tab text limits lightness for contrast. |
| Green | #34c759 / #30d158 | Checked switch and green swipe action match. |
| Red | #ff383c / #ff4245 | Destructive text matches. |
| Orange | #ff8d28 / #ff9230 | Warning matches. |
| Grouped page | #f2f2f7 / #000000 | Page background matches. |
| Grouped row | #ffffff / #1c1c1e | Grouped list matches. |
| Secondary label | #3c3c43 at 60% / #ebebf5 at 70% | UIKit and the registry use 60% in both modes. |
| Tertiary label | #3c3c43 / #ebebf5 at 30% | Placeholder token matches. Disabled buttons use native 22% text. |
| Non-opaque separator | Black at 12% / white at 17% | UIKit uses #3c3c43 at 12% / #545458 at 50%. Check the field border, separator and row pseudo-element. |
| Opaque separator | #c6c6c8 / #38383a | No separate theme token. The Lists kit also has a vibrant separator, #e6e6e6 / #1a1a1a. |
| Stepper fill | #767680 at 12% / 24% | Native stepper uses 9% / 8%. Web uses #3c3c43 / #ebebf5 at those opacities. |

Inspect [accents](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/?node-id=509-77596),
[grouped backgrounds](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/?node-id=5532-8370),
[labels](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/?node-id=5532-8406)
and [separators](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/?node-id=5532-8478).
The kit binds different fills to different controls. Inspect the actual component in both modes.

### Compact and segmented controls

The [iOS 27.3 samples](../reference/README.md#resting-control-fills) agree with Safari
on grouped rows. These CSS layers reproduce the measured composites at standard contrast.

| Component | Kit layer | Safari layer (light / dark) |
| --- | --- | --- |
| Compact date and time (30:53923, 5442:5532) | #767680 at 12% / 24% | #787880 at 12% / #777781 at 24% |
| Segmented track (10456:17126, 10456:17138) | Same tertiary fill | #76767f at 12% / #757581 at 24% |
| Resting segmented selection | White / white at 27% | White / #eaeaf4 at 30% over the track |

The generic secondary,
muted and accent theme fills use #787880 at 16% / 32%. Bordered and disabled buttons have their
own #767680 fill at 16% / 32%. Glass edges are layered highlights and shadows, so a separator
swatch alone cannot establish their appearance. See [glass rendering](glass-rendering.md).

## Sizing and type

[Prominent title buttons](https://www.figma.com/design/lp0sMVyeP69IpVsYJQpM9f/?node-id=40-58696)
use regular weight. At default text size, large maps to lg or default (50 high, 20 horizontal
padding, 17/22 type), medium to sm (34, 14, 15/20), and small to xs (28, 10, 15/20).
Type pairs give font size and line height. The kit specifies SF Pro with body tracking of
−0.43 pt. The web delegates font selection and normal tracking to the system. The tests check
computed metrics, not glyph spacing or the complete Dynamic Type scale.

| Resting geometry | Kit (pt) | Web target (CSS px) |
| --- | --- | --- |
| Switch track | 64 × 28 | 62 × 28 |
| Stepper | 92 × 32 | 93 × 32 |
| Slider track height | 6 | 6 |
| Segmented track / selection heights | 32 / 28 | 32 / 28 |
| Compact date / time heights | 34 / 34 | 34 / 36 |
| Sheet grabber | 60 × 4 | 58 × 5 |
| Alert width | 300 | 320 |

Measure the visible track separately from the touch target. Safari owns the date and time
popover and can vary the intrinsic width by locale.

## Component inventory

The following kit families have no standalone registry equivalent. The grouping indicates
where an existing control or the platform already covers part of the task.

| Kit families | Current coverage |
| --- | --- |
| Action Sheets, Activity Views | FormSheet provides a container. No action sheet or share sheet component. |
| Color Pickers, Empty States, Page Controls, Popovers, Sidebars | No dedicated components. |
| Menus, Pop-up Buttons | ContextMenu covers contextual actions. NativeSelect delegates choice menus to the browser. No general anchored menu or pop-up button. |
| Progress Indicators | PullToRefresh includes a spinner. No standalone circular indicator or determinate linear bar. |
| System, App Icons, Face ID, Keyboards, Notifications, Status Bars and Menu Bars, Widgets, Windows | System surfaces and design assets. Sonner provides in-app feedback only. |

Other families have registry counterparts, with these limits.

| Kit families | Registry coverage |
| --- | --- |
| Alerts, Sheets | Dialog and FormSheet. No dedicated iPad sheet layout. |
| Buttons, Contextual Menus | Button, FloatingButton and ContextMenu. |
| Date and Time Pickers | DatePicker uses browser inputs. No standalone inline calendar or wheel picker. |
| Lists | GroupedList, SwipeRow, Separator, Badge and Collapsible. No alphabetical index bar. |
| Segmented Controls, Sliders, Steppers, Toggles | SegmentedControl, Slider, Stepper and Switch. |
| Tab Bars, Toolbars | TabBar and AppHeader cover navigation. No general bottom toolbar or dedicated iPhone Duo variants. |
| Text Fields | Field, Input, Label, Textarea and SearchBar. |

Examples, layout guides, product bezels, materials, typography and colour pages are
reference resources. They are excluded from the missing control count.
