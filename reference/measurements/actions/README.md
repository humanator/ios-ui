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
