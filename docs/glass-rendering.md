# Glass rendering

Start with the browser's live backdrop blur. The shader adds refraction and
highlights near the edge. Keep controls, focus indicators and the sheet
grabber in HTML above the effect. The tab bar also renders a copy of the
icons and labels through the moving lens.

## Choose the rendering path

- [GlassSurface](../registry/ios/blocks/glass-surface.tsx) draws the rims of
  floating buttons, touch alerts, form sheets and context menus. These controls sample the
  first mounted `main` by default. Pass a mounted HTML element ID through
  `glassSource` to narrow the source, or `false` for CSS alone.
- [Tab glass](../registry/ios/blocks/tab-glass.ts) has a separate shader for
  the bar and moving lens. It can also sample a supplied canvas. Keep
  `PageShell` in a persistent layout so the lens survives route changes.
  See the [tab bar guide](../README.md#tab-bar-glass) for source options.
- Switch, slider and segmented control use the control lens. Check the
  [control](../reference/README.md#glass-controls) and
  [slider and stepper](../reference/README.md#slider-and-stepper) comparisons before
  changing their gesture handling or spring motion.

The raised desktop switch and slider reconstruct a clipped section of their
own track inside the scaled thumb. The switch offsets a rounded track by
the thumb travel. The slider enlarges the junction between its filled and
unfilled track. This approximation uses no texture or additional WebGL
context. It cannot refract unrelated content behind the control. Increased
contrast and reduced transparency hide the track copy.

### How HTML becomes a texture

Safari does not expose the composited page as a texture.
[The backdrop painter](../registry/ios/blocks/glass-backdrop.ts) reconstructs
the surface bounds plus a 16 CSS pixel margin. It paints solid fills, per-corner
radii, text, linear and radial gradients, simple inline SVG geometry and
same-origin HTTP(S) images. The [background helpers](../registry/ios/blocks/glass-background.ts)
adapt gradient and position calculations from [liquid-glass](https://github.com/bilalgursen/liquid-glass/blob/64e8148/src/components/liquid-glass/dom-snapshot.ts)
under the MIT license.

Images load separately with anonymous CORS and invalidate the strip on load.
Use cover, stretch (100% 100%) or non-repeating contain or intrinsic sizing
for CSS images. Unavailable images, unsupported patterns, video, iframes
and nested canvases leave a transparent region for the live CSS blur.
The [text painter](../registry/ios/blocks/glass-text.ts) uses DOM ranges to find
the visible line breaks. It draws each line with the computed font, direction,
case and spacing where Canvas supports them. Mixed-direction runs on the same
line are shaped together. The painter orders siblings by negative stacking
level, normal flow, positioned content and positive stacking level. It honours
flex and grid order within each level. Descendants that escape a parent's
stacking order, complex bidi, hyphenation, vertical text, transforms, gradient
interpolation and complex SVGs can still differ from the page.

Keep form values and editable text out of the texture. Use `data-glass-ignore` to exclude a subtree, including any control
that could otherwise sample itself.

Scroll, resize, DOM mutations and font loading trigger updates. For a purely
CSS-driven change, dispatch `new Event('glasschange')` on the source after
the change. Avoid observing the renderer's own canvas writes as content
changes. That can keep an idle page drawing indefinitely.

### Rendering cost and cleanup

Visible buttons and presentations share one detached WebGL 2 context.
Each surface copies its transparent rim to a local 2D canvas. Work is
coalesced per surface with `requestAnimationFrame`. For unchanged dimensions,
both renderers update texture storage in place with `texSubImage2D`. The painter
compares its ordered drawing inputs with the previous frame, including
geometry, clipping, text runs, colours, gradients and SVG strokes. Equal
inputs skip the upload and mipmap generation without reading pixels back.
The tab bar retains its texture. Each floating surface reuses its own
finished rim since another surface may have overwritten the shared texture.

The painter still traverses and paints on invalidation. It retains at most
32,768 comparison values per surface. Larger frames and potentially animated
images always refresh. Font loads and budget fallback discard the comparison.
An explicitly supplied canvas is uploaded on invalidation because its content
can change in place. During motion, sample the current bounding rectangle. Check visual viewport changes when the
keyboard moves a sheet.

When a surface leaves view, is dismissed or the document is hidden, cancel
pending frames, disconnect drawing observers and release its backing stores.
Closing a presentation shrinks the shared buffer if buttons remain. The last
user releases the program, texture and context. Test both cases. The
[repeated presentation measurements](../reference/README.md#floating-glass-and-presentations)
count program deletions, which cannot establish GPU memory usage.

## Selected tab

The CSS pill darkens the bar by 7% in light appearance and 22% in dark
appearance. The shader uses the existing filtered sample to calculate how
much more to shade the live blur across the pill. The correction fades
as the lens lifts. It needs no pixel readback. A transparent or missing
source leaves the CSS material in place. See the [native and Safari
measurements](../reference/README.md#selected-tab-material) for the
black and white reference values and limits of the approximation.

### Tab icons and labels

[Tab ink](../registry/ios/blocks/tab-ink.ts) lays out two rows in a single
texture using the links' SVG geometry and the browser's text measurements.
One row holds ordinary strokes and the other holds selected strokes. The
shader picks the row at each pixel, so part of a letter can be magnified
and tinted while the rest stays put. Selection and lens motion reuse the
texture. Fonts, text, artwork, direction, palette and layout changes can
invalidate it. The shader adjusts the app tint using the same filtered
backdrop sample as the pill. No extra page capture or GPU readback is needed.

The canvas takes over only the visible ink and pill fill. The original
links keep their hit targets, accessible names and focus rings. Removing
`data-ink` restores the HTML immediately. A wrapped label, unsupported SVG,
missing WebGL or a lost context leaves the browser in charge of the text.
The full renderer draws up to 3× and the reduced renderer up to 2×. During
timing fallback a lifted lens still samples the cached icons over CSS blur.
At rest that fallback returns to HTML.

## Diagnosing a coloured fringe

A sharp blue or orange band just inside a rounded edge can look like the CSS
blur stops early. In the original surface shader, a relatively sharp copy of
the background covered the blur with up to 85% weight. The defect appeared
on alerts, sheets and buttons, especially in dark mode. Disable the rim layer
first to isolate the cause before changing clipping or CSS blur.

The current surface shader uses these tuning values. They are web
approximations, not measurements of Apple's shader.

| Surface | CSS blur | Bevel depth | Texture mip level | Maximum sampled colour weight |
| --- | ---: | ---: | ---: | ---: |
| Floating button | 14px | 8px | 3.8 | 0.13 |
| Alert and sheet | 24px | 10px | 4.5 | 0.13 |

Higher mip levels soften the reconstructed background. The independent
highlight can still be bright at the outer hairline. The
[regression tests](../tests/glass-surfaces.e2e.ts) sample alpha about two
CSS pixels inside the edge, away from corner highlights. They catch overly
opaque rims but cannot judge the final colour blend. The tab shader has
its own sampling and lighting parameters.

## Verification checklist

1. Run `reference/run.sh <simulator-udid> -glass-surfaces` and open
   `/ios-ui/glass/` in Safari on the same simulator. Record device, OS and
   settings alongside the [native observations](../reference/README.md).
2. Cycle through cards, stripes and plain content with the palette. Scroll
   a stripe boundary under all three buttons. Compare light and dark mode
   at rest, while pressed and after releasing outside. Look for sharp
   copies of text, coloured bands and lost highlights.
3. Open the trash alert and plus sheet. Check corners and grabber while
   opening, dragging partway, reversing, dismissing, rotating and opening
   the keyboard. Repeat presentations with and without floating buttons.
4. Check keyboard focus, modal focus trapping, disabled actions, Reduce
   Motion, Increase Contrast and Reduce Transparency. Safari may not report
   Reduce Transparency. Record the observed media query and system setting
   separately. Verify controls remain usable without WebGL.
5. Run `npx playwright test glass-surfaces.e2e.ts glass-controls.e2e.ts tabs.e2e.ts`.
   Confirm the demo server serves the checkout being tested. Follow up on a
   physical iPhone for gesture and performance validation.

## Reading performance results

The HTML painter allows 600 visited nodes and 512 extra range probes for
line breaks per paint. Exceeding either limit keeps the live CSS blur. Long ordered lists
can skip offscreen rows, so total row count alone does not predict fallback.
Over budget, surfaces keep CSS and the tab bar can retain shader highlights.
The tab bar also adapts sampling to missed frames. See the
[tab timing policy](../README.md#tab-bar-glass) for thresholds.

On `/ios-ui/stress/`, compare CSS and HTML runs at the same row count.
Record renderer, fallback percentage, callback FPS, p95 frame interval and
intervals over 25 ms. A smooth run with 100% fallback says nothing about
refraction cost. Record Safari or Home Screen launch, detected standalone
status, power mode and frame-rate settings. Flag discrepancies.

The worker experiment at `/ios-ui/stress/refresh/` measures submitted draws.
To claim a displayed rate above 60 Hz, follow the
[external camera protocol](../reference/README.md#refresh-experiment).

## Paired toolbar glass

ToolbarPair uses one live CSS backdrop clipped to two horizontal capsules.
ResizeObserver follows the actual spacer width, including interrupted CSS
transitions. The inner edges use a quadratic blend of horizontal distances
before solving for the vertical extent of each circle. The same path draws
the rim. Neither the bridge nor the rim receives pointer input.

The [native comparison](../reference/README.md#paired-toolbar-glass) covers
two equally tall groups. Ordinary ToolbarGroups stay independent. Very narrow
groups, zero spacing and browsers without CSS path clipping retain separate
CSS glass. The paired material approximates native tint with fixed fills per
appearance. It lacks native edge refraction and adaptive lighting, so its
brightness can differ on busy or very bright backgrounds.
