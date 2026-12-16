# Ogmore Castle in its prime · Phase 5

[Compare the two versions](Review.html) · [Explore in 3D](Ogmore.html) · [Watch the six-second film](review/breeze.mp4)

Extract the ZIP first. Keep the `review` directory beside `Review.html`. The 3D viewer is also a single offline file. Open `Ogmore.html` in a WebGL 2 browser. No server or installation is needed to watch or explore.

## Light over the Ewenny

Start with the [river](Ogmore.html#breeze). Watch the banner on the keep, the smoke rising behind the parapet and the water breaking around the stones. The wind travels north while the river continues downstream towards the front of the castle. [Scrub the same six seconds](Ogmore.html#stillness) to inspect individual frames.

In the gallery choose **Compare** and drag the divider across any of ten matched views. The left side shows the approved Phase 4 Current scene. The right side shows Phase 5. Choose [Daylight](Review.html#daylight) for four lighting conditions from the crossing, gatehouse or inner ward.

[Hearth](Ogmore.html#hearth) · [Market awning](Ogmore.html#market) · [Delivery](Ogmore.html#cart) · [Trestles](Ogmore.html#trestles) · [Across the reeds](Ogmore.html#reeds)

## Explore

Drag to orbit, use the wheel to zoom and choose a location from the view menu. The river opens in motion unless the browser requests reduced motion. **Motion** starts playback and **Pause** restores the full-resolution still. H hides the controls and Escape leaves **Capture**. Orbit can pass through walls. The MP4 plays at a fixed pace on slower machines.

Use **Afternoon** to cycle through morning, high sun, overcast and back to afternoon. **B · Baked** uses the offline lighting for all four conditions. **A · Original** uses the earlier live lighting and **C · Lifted** brightens the shadows. In **Details** try the film colour, softer shadows and light in the passage separately. Hiding the yard furnishings, upper lodging or outer building switches to live lighting to clear obsolete shadows. Choose **Restore all** to reinstate the complete scene.

[Watch the current](Ogmore.html#flow) · [Follow the river](Ogmore.html#current) · [Inside the palisade](Ogmore.html#inside) · [Chaworth banner](Ogmore.html#flags) · [Keep pass](Ogmore.html#glide) · [Gate walk](Ogmore.html#walk) · [Arch](Ogmore.html#threshold)

## Source and checks

The package includes the editable scene, prepared lighting, comparison media and test reports. From this directory run `node tools/check-snapshot.mjs` before editing or rebuilding. The [checksums](SHA256SUMS) describe the supplied files. Rebuilding can change them.

[Production notes and rebuild steps](Phase-5.md) · [Cinematic plan](Cinematic-plan.md) · [Three.js licence](THREE-LICENSE.txt)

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
