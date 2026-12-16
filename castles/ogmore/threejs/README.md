# Ogmore Castle in its prime · Phase 4

[Compare the two versions](Review.html) · [Explore in 3D](Ogmore.html) · [Watch the 15-second film](review/river.mp4)

Unzip first and keep the review folder beside Review.html. Choose **Compare** to drag between the original and revised Phase 4 from ten identical viewpoints. The [viewer](Ogmore.html) also works as a single offline file in a WebGL 2 browser.

## Repository snapshot

Open the HTML files locally after downloading or cloning the repository. No web server or package installation is required for viewing. The source, lighting maps, review media and reports are included here. The [file checksums](SHA256SUMS) cover this directory. Run `node tools/check-snapshot.mjs` here before making changes.

For the [rebuild steps](Phase-4.md), work in this directory. Node.js 22 and npm 10 were used for the snapshot. Rebuilding may change file hashes. The earlier build is represented by the ten original stills and comparison reports. Only the optional commands with `--old` require a separate copy of its viewer.

## Phase 4 revision

[Watch the flow](Ogmore.html#flow) · [Inside the palisade](Ogmore.html#inside) · [Outside](Ogmore.html#outside) · [Chaworth banner](Ogmore.html#flags)

The new short film keeps the camera still so the direction of the moving water is easier to see. The earlier camera path is also available in the viewer.

## Follow the crossing

[By the Ewenny](Ogmore.html#ewenny) · [Close to the stones](Ogmore.html#wakes) · [Castle bank](Ogmore.html#landing) · [River bend](Ogmore.html#bend) · [Play or scrub the moving camera](Ogmore.html#current)

Drag to orbit, use the wheel to zoom, and choose a location from the view menu. The opening view starts the river and banner automatically unless reduced motion is requested. **Motion** starts playback manually. **Pause** returns to a full-resolution still. Use H to hide the controls and Escape to leave Capture. Orbit can pass through buildings. The MP4 is the smoothest way to judge the movement on slower hardware.

## Return to the castle

[Keep windows](Ogmore.html#keep) · [Lodging](Ogmore.html#lodging) · [Keep pass](Ogmore.html#glide) · [Gate walk](Ogmore.html#walk) · [Arch](Ogmore.html#threshold)

Open **Details** to change the limewash or hide the Chaworth banner, upper lodging, outer house and yard furnishings. Changes to buildings or furniture switch to live light to clear their shadows. Restore all returns to the afternoon bake. A shows the original lighting, B includes the afternoon bake and C lifts the shadows. Other times of day use A. Capture includes the fixed cameras, grey materials and a probe that moves through the passage to the hall.

[Production notes](Phase-4.md) · [Cinematic plan](Cinematic-plan.md) · [Three.js licence](THREE-LICENSE.txt)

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
