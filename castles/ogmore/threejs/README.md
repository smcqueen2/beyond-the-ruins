# Ogmore Castle in its prime · Phase 5B

[Open the comparison gallery](Review.html) · [Explore in 3D](Ogmore.html) · [Fly from the bridge](Ogmore.html?fly=1#entrance)

Extract the ZIP first. Keep the `review` directory alongside `Review.html`. The 3D viewer also works on its own. Open `Ogmore.html` in a WebGL 2 browser. Both pages run offline.

## Stone and leaf

Start with [Ewenny breeze](Review.html#breeze), then [Keep windows](Review.html#keep), [Ridge tiles](Review.html#tiles) and [Keep end](Review.html#north). Choose **Compare** and drag the divider between the approved Phase 5 on the left and Phase 5B on the right. Use the arrows or a thumbnail to move between twelve starting positions.

**Daylight** holds the lens and exposure fixed as you change light at the crossing, bridge or inner ward. **Explore in 3D** and **Fly from here** both open Phase 5B at the selected perspective with the selected daylight. Return to the gallery with the browser back button.

## Explore the castle

| Action | Control |
| --- | --- |
| Orbit a subject | Drag and scroll to zoom. |
| Fly from the current eye position | Choose **Fly** or press F. Drag to turn. Scroll to travel along the sightline. |
| Move in flight | W and S move forward and back. A and D move sideways. Q lowers and E raises the camera. Hold Shift to speed up. On a touch screen use the arrows and − / +. |
| Return to orbit | Press Escape or F or choose **Orbit**. The camera stays where you left it. |
| Start again | Click the current view name to reset. Pick a new view from the menu or use the left and right keys. |
| Review details | **Pause** restores still quality. **Details → High detail in motion** keeps more pixels while navigating at a higher graphics cost. H hides the controls. The camera icon saves a larger PNG. |
| Check a fixed frame | **Capture** opens the fixed cameras, playback and lighting tools. Escape returns to the selected viewpoint. |

The free camera stays above the ground and can pass through walls and furniture. It is intended for inspecting the model from any angle. The river opens in motion unless reduced motion is requested.

Use **Afternoon** to cycle the time and weather. **B · Baked** uses the shared skylight and directional bounce maps. **A · Original** uses the earlier live lighting and **C · Lifted** brightens shade. Hiding the yard furnishings, upper lodging or outer building switches to live lighting to clear their shadows. **Restore all** returns the complete scene.

[River current](Ogmore.html#flow) · [Inside the palisade](Ogmore.html#inside) · [Chaworth banner](Ogmore.html#flags) · [Keep pass](Ogmore.html#glide) · [Gate walk](Ogmore.html#walk)

## Source and checks

Run `node tools/check-snapshot.mjs` here before editing or rebuilding. The [checksums](SHA256SUMS) describe the supplied files. Rebuilding can change them.

[Production notes and rebuild steps](Phase-5B.md) · [Project plan](Cinematic-plan.md) · [Three.js licence](THREE-LICENSE.txt)

## What carries over

Only site information from the Ogmore research was used. The previous working plan is copied into `src/Layout.json`. The metric coordinates use a British National Grid origin of E 288186, N 176960. The 9.6 × 14.3 m keep, 3.5 × 5.1 m gatehouse, bridge, hall, eastern undercroft, curtain line and the axis of 41 stepping stones use that plan. The sampled terrain uses the original modern DTM and the traced river sections. Grid spacing is 0.125 m at the bridge approach and the castle-side river landing, 1 m elsewhere close to the castle, then 4 and 18 m towards the horizon. The ground is adjusted around the river and floodplain. Water height and the exact stone positions are illustrative.

The late medieval courthouse is omitted. The earlier outer building, palisade, timber upper lodging, rooflines, merlons, doors, bridge rails, furnishings, vegetation and paths are interpretations. The banner draws on the arms of Patrick de Chaworth. Its display at Ogmore is conjectural. See the [architectural account](https://medievalheritage.eu/en/main-page/heritage/wales/ogmore-castle/), [castle record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en) and [crossing record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en).

## Credits

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Welsh Government and Natural Resources Wales [LiDAR](https://datamap.gov.wales/maps/lidar-data-download/) and Cadw [scheduled monuments](https://datamap.gov.wales/layers/geonode:cadw_sam_constraints/metadata_detail) via DataMapWales.

Three.js r180, OrbitControls and Water are under the MIT licence. See THREE-LICENSE.txt. Surface maps and sky come from [Poly Haven under CC0](https://polyhaven.com/license). The download URLs, authors and checksums are in assets/credits.json.

- Charlotte Baglioni — [Old Stone Wall](https://polyhaven.com/a/old_stone_wall) and [Leafy Grass](https://polyhaven.com/a/leafy_grass)
- Rob Tuytel — [Medieval Wood](https://polyhaven.com/a/medieval_wood), [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) and [White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01)
- eye-candy.xyz — [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path)
- Dimitrios Savva and Rico Cilliers — [Rock Pitted Mossy](https://polyhaven.com/a/rock_pitted_mossy)
- Greg Zaal and Jarod Guest — [Kloppenheim 03 Pure Sky](https://polyhaven.com/a/kloppenheim_03_puresky)
