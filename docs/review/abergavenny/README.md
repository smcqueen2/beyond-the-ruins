# Abergavenny Castle · the town gate

**1 January 2027 · awaiting human review.** The original introduction put the visitor high above the bank with the crossing running across the frame. The revised tour starts on the path. Follow its edges to the two surviving ends of the arch, then switch eras and check the full arch and timber crossing.

From left to right, the original Abergavenny opening at `8336b38`, the revised opening and Ogmore at the same viewport size. These are local Edge renders. Each castle keeps its own lighting and architecture.

![Three portrait openings with the controls and text visible](openings.webp)

[Desktop comparison with the tour controls](desktop.webp)

## What was measurable

Both castles rendered at 618 × 1144 pixels in a 412 × 763 CSS viewport. Both already used the [castle texture collection](../../../scripts/heritage/README.md#castle-studies). The differences included the camera, the shape of the wall tops, the treatment of the arch and the amount of detail where the approach meets the ground. Ogmore has a bespoke timber footbridge. Abergavenny's modern path calls for a different treatment.

| Abergavenny | Original | Revised |
| --- | ---: | ---: |
| Opening eye above the model surface directly below | 9.22 m over the slope | 1.71 m over the path |
| Apparent width of the same 3 m span at the gate, portrait | 53.3 CSS px | 71.7 CSS px |
| Sections using the irregular stone generator | 0 | 39 |
| Parts in the scene file | 1,499 | 1,495 |
| Triangles drawn to the screen at the opening | 275,490 | 308,952 |
| Draw calls to the screen | 35 | 40 |

The projection uses the endpoints at ±1.5 across the gate, 11.82 along it and 1.3 above the model datum in the generator's gate coordinates. The same span occupies about 35% more of the screen width. The heights and span describe the model only. The 39 broken sections generate 560 individual stones across the gate, hall and western towers. Counts help explain differences in the image and rendering cost. They cannot establish visual parity on their own.

## Compare the same camera

The left image in each pair is the original. The right uses the revised geometry and materials with the original lens, position, aim and light. For a repeat capture, override only the Abergavenny entrance in the [route](../../../scripts/heritage/tour/routes.mjs) with `eye: [10, 48, 23.2]` and `look: [25, 28, 25]` in a test session before the viewer starts. Use reduced motion. Compare the opening at 412 × 763 with pixel ratio 1.5 and 1280 × 800 with pixel ratio 1. The images are cropped or resized for comparison.

![Portrait, original and revised from the old position](fixed-phone.webp)

[Desktop in raking light](fixed-today.webp) · [Desktop under cloud](fixed-overcast.webp) · [Western range from the courtyard](courtyard.webp)

The new entrance under raking light, overcast sky and afternoon light follows. Returning to the initial light reproduced the original PNG for each run, including the fixed camera, at both sizes.

![Three light settings on the path and arch](approach.webp)

## Evidence and limits

[Cadw MM056, Description, gatehouse](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2970&lang=en) describes the surviving starts of the arch and the walling above them. [Cadw 2376, Exterior](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2376&lang=en) distinguishes the finer stonework of the south-west tower from the surrounding rubble. See the [site notes and linked views](../../../sites/abergavenny/README.md#reading-the-model) for the stepped profile, edging and grass. The present break heights, stone positions, verge slopes and trees are estimates. The earlier bridge and lost upper work remain interpretive.

Review the foreground at a low angle, the skyline against the sky and the change of era. The banks still have angular edges in some oblique views and the tree cover is simplified. Check movement and readability on a physical phone before accepting the result. A site-informed human reviewer should check the reconstruction and credits.

## Verification

Node 24.22.3 on Windows. These checks passed.

- `npm run setup`, `npm run site:check -- abergavenny`, `npm run site:preview -- abergavenny`, `npm run check`, `npm run build` and `node scripts/check-rights.mjs`. The build retained the existing Three.js warnings about CommonJS and undefined map properties.
- `node scripts/reconstructions/abergavenny.mjs --check` verified generated files, the missing arch centre, support, route clearance, sightlines and bridge travel. `node scripts/heritage/placement-test.mjs`, `node scripts/heritage/environment-test.mjs` and `node scripts/heritage/tour/test.mjs` passed.
- `node scripts/reconstructions/review.mjs abergavenny` covered 14 pairs on desktop and emulated phone. `node scripts/heritage/tour/controls-test.mjs all` checked keyboard, focus, reduced motion and media fallbacks.
- Additional local Playwright checks in Edge covered touch, 390 × 844 portrait and 844 × 390 landscape, dragging and an animated round trip. All 21 viewers using this environment opened and advanced in standard and lightweight modes. With WebGL disabled Abergavenny showed all 15 reading sections. No physical device or Safari run.
- For the table, count triangle submissions including instances on the default WebGL framebuffer. In four settled runs on Intel HD Graphics 4600 at 412 × 763, each sample of 180 animation intervals gave a median and 95th percentile of 33 ms rounded to the nearest millisecond. Run order was revised, original, original, revised. The extra 12% of visible triangles may still matter on a phone. This measures a stationary opening, excluding loading and shadow passes from the triangle totals.

Codex assisted with source review, modelling, tests and these comparisons. Renders use the project's own models and existing [Poly Haven CC0 materials](../../../castles/ogmore/threejs/assets/credits.json). Reference photographs were consulted only. No new external media, fonts or services were added. See the [content licence](../../../LICENSE-CONTENT.md), [code licence](../../../LICENSE) and [rights register](../../rights.json).
