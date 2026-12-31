# Ogmore Castle in its prime | Guided tour and free flight

[Read the illustrated guide](Guide.html) · [Start the 3D tour](Ogmore.html) · [Fly from the bridge](Ogmore.html?fly=1#entrance) · [Earlier comparison studies](Review.html)

[Review the Ogmore realism study](review/realism/README.md) with 15 matched views, references and test results. [See the detailed household offline](Ogmore.html?residents=full#watchman).

[Why this route and these stories?](Audio-guide.md) · [Jump to the reconstructed gate](Ogmore.html#tour-entrance) · [Look across the Ewenny](Ogmore.html#tour-stones)

Start with **The way across**, a seven-minute illustrated tour through the present-day ruins and eight reconstructed stops. Read it on a phone without JavaScript, WebGL or audio. Choose **All stops** to find a particular chapter. Each illustration links to the same view in the 3D tour.

In 3D, scroll the story at each stop or choose **Expand** for larger type. **Step beyond the ruins** takes the castle back to around 1280. **Next stop** and the back arrow play a short, automatic camera move. The guide waits for you to finish reading.

- **Between stops**, the camera glides over the gate, pans around the ward and sweeps down to the river. Choose **1×**, **2×** or **4×** with the buttons or number keys. **Skip**, Escape or either arrow key takes you straight to the destination. Speed affects travel alone. With reduced motion enabled the camera, restoration, bridge and tide switch instantly.
- Underlined phrases open the original records in a separate tab. **Sources** opens the evidence, references and exact audio transcript. Select a + for more detail. Try removing the timber rooms above the cellar or the disputed south range with the comparison controls.
- **Listen** starts optional narration. You can pause, resume, replay, seek or turn it off. To move on automatically, enable **Continue after each recording** in Settings. Allow about eleven minutes for the recordings or twelve minutes including the camera moves at normal speed.
- **All stops** jumps directly to a chapter or the introduction. The site plan is available on larger screens. Use **Finish tour** for further reading or a replay. **Free flight** is available at each stop. **Resume tour** restores the stop and **Guided tour** resets the camera. The address identifies the last stop reached.
- **High tide** gives a separate view of the moat from the entrance and curtain wall. Departures restore low water. The bridge lowers for the approach to the gate. Pausing scene motion stops the household, wind and current independently of the guide.

The standalone file includes the [synthetic Storyteller narration](../evidence/README.md#narration) made locally with Qwen3-TTS and the riverside ambience made with Sound. On the website, the player loads individual tracks on demand. A device voice can read the script if a track is unavailable. Following external references needs a connection. The weather, household, damaged walls and reconstructed camera paths are illustrative.

Historical notes draw on [Cadw’s scheduled monument record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en), its [architectural listing](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793) and [visitor guide](https://cadw.gov.wales/visit/places-to-visit/ogmore-castle). The [castle plan](https://www.peoplescollection.wales/items/575065) helps identify the south range. The tour describes the date of that building and the timber rooms over the cellar as open questions.

The [1974 guide](https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=2) traces the owners and suggests a possible upper hall. [Museum Wales](https://museum.wales/collections/online/object/4b776955-da00-35ad-a04c-9173c47a54e1/ECM-Ogmore-slab-cross-shaft/) identifies the inscribed cross found in the later kiln. [Heneb](https://heneb.org.uk/hcla/merthyr-mawr-kenfig-and-margam-burrows/ogmore/) describes the village, [Coflein](https://coflein.gov.uk/en/sites/93019) records the courthouse’s continued use, and [Cadw’s separate crossing record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en) explains the siting of the stones.

### Editing the guide

The [written chapters](src/reading.js) supply the full 3D reading pane and the illustrated guide. The [spoken version](src/stories.js) supplies the chapter titles, audio transcript, evidence and citations. Check both versions when changing historical claims. Keep the short opening question or observation close to the feature a visitor can see.

Run `node tools/build-guide.mjs` to refresh the reading page alone. Keep `Guide.html` beside its `guide/` folder for offline reading. The stills are taken from the actual tour cameras. Regenerate them with `node tools/guide-stills.mjs` after rebuilding the 3D scene if the views change. Review each caption and image description afterwards.

For a single file to copy to a phone, run `node tools/build-guide.mjs --portable`. This creates `Ogmore-reading-guide.html` with all nine pictures embedded. The external references still need an internet connection. Links to the separate 3D viewer and catalogue are omitted.

### Recording a personal narration

1. Open the [recording script](Voice-script.md). It lists the introduction and each stop in order, with the matching filename. If you change the spoken wording in `src/stories.js`, refresh it with `node tools/recording-script.mjs`.
2. Keep the original takes. Export each finished chapter as an MP3 under its listed name in `audio/`. You can replace one chapter at a time. Run `node build.mjs` to include it in the tour and check it with **Listen**. The player uses the new track’s duration automatically. It ignores the placeholder’s paragraph times and synthetic voice label.
3. For optional paragraph highlighting, note each paragraph’s end in seconds from the start of that file. In `audio/timing.json` replace the entry for this chapter with an object containing `sha256` (the MP3’s file hash) and `ends` (the increasing list of times). On Windows, get the hash with `Get-FileHash audio/ruins.mp3 -Algorithm SHA256` for the introduction. Rebuild and listen through the joins.

### Checks

For the three sheep, run `node tools/pasture-test.mjs` from this directory. It checks the lightweight flock against the detailed animals through the switch. At the shepherd, check that all twelve hooves stay planted and the ewe raises her forehead to meet the hand. The short curl pattern softens with distance.

For the lightweight household, run `node tools/retinue-test.mjs` in this directory. It checks foot contact through the motion cycle and all 512 combinations of detailed and lightweight figures. Watch the guard signal and the pair practising in the courtyard while the detailed residents load. Each figure should keep the same gesture when its model changes.

Run `node tools/build-guide.mjs --check`, `node tools/recording-script.mjs --check` and `node tools/reading-test.mjs`. The browser test checks the guide with scripting switched off, the links from the castle page, and the illustrated stops on small and large screens. Pass the portable HTML filename to the reading test to check that copy too. After `node ../../../scripts/stage-viewers.mjs`, run `node tools/touch-reading-test.mjs` to follow a chapter into 3D and scroll both reading sizes using emulated touch input.

After [rebuilding](../../../README.md#publishing-the-site), run `node tools/walk-path-test.mjs` for clearance. With Edge installed, run `node tools/walk-tour-test.mjs`, `node tools/listening-test.mjs`, `node tools/tour-test.mjs` and `node tools/visitor-test.mjs`. These cover the fixed path, timing, recording and fallback controls, mobile layouts, restoration, navigation and return from flight.

## Lodging entrance

[Look across the ward at the lodging](Ogmore.html#tour-cellar). The stone sill stands 4 cm above a locally levelled patch of earth. The two groups of supplies sit clear of the approach. The threshold level is a modelling choice. The model keeps the original building and terrain as indirect-light proxies, with the refitted masonry and courtyard used for direct lighting and shadows.

Run `node tools/lodging-clearance.mjs` to check contact with the terrain triangles. Run `node tools/lodging-test.mjs` after building to check the tour, phone view, free flight and reconstruction controls.

## The drawbridge

[Watch from the ditch](Ogmore.html#drawbridge) or [approach the gate](Ogmore.html#entrance). Choose **Raise bridge** or **Lower bridge**. Press **B** from any interactive camera, including free flight. The same control is in Settings. The bridge stays in the chosen position until operated again. Reduced motion changes it instantly. The tour begins with a level crossing.

The [Cadw listing](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793) records drawbridge supports. The [1974 site guide on page 4](https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=4) identifies a probable pit on the castle side. The working mechanism is a hypothesis. The weighted end drops into a lined pit while the outer end lifts clear of a fixed approach. The historic comparison images and films predate this change.

The original lowered bridge geometry remains the proxy for indirect light. The viewer substitutes a rotating deck, chains and pit before rendering. Direct shadows respond to the angle. To verify the unchanged bake export, run `node tools/export.mjs` and `node tools/verify.mjs`. After building, run `node tools/drawbridge-test.mjs` for the interactive checks.

## Rendering and reconstruction

[Open the motion comparison](Motion.html) · [Orbit with the performance panel](Ogmore.html?stats=1#offices) · [Fly over the river](Ogmore.html?stats=1&fly=1#breeze)

The viewer keeps a fixed resolution during animation and travel. By default it caps the internal width at 1,024 pixels for older Intel HD graphics and 1,600 pixels on faster hardware. The actual size depends on screen dimensions and device pixel ratio. Pausing and releasing the camera still restores the full still render.

[Review the new range](Review.html) · [Explore the offices](Ogmore.html#offices) · [Find the foundations](Review.html#castle-plan-base) · [Read the evidence](South-range.md)

The offices inside the south curtain are included as a possible feature around 1280. Their date and function remain uncertain. Press **R** in 3D or use **Settings → South range** to cycle through the complete building, roof off, foundations and absence. Alternative states temporarily use live lighting. Select **Castle and river** in the gallery for the wider study.

This version builds on 5C++. Its earlier hardware timings are retained as background.

On Windows with two graphics cards, double-click **Launch-Ogmore.cmd**. This opens the tour in a separate Edge profile and requests the faster graphics card. Press **P** to see the frame rate and graphics card. On a Mac open **Ogmore.html** and press **P**. Select the play icon if the river is paused. Read the [performance results and quality settings](Performance.md).

The comparison gallery keeps the 5C trial and the south range stills. Both 3D buttons open the new viewer. Under **Settings**, keep **Optimised motion** checked for the view-dependent renderer. Set **Motion size** to select a fixed ceiling for this session. Try **896** for more speed or **1920** for finer detail. **Blend frames in travel** optionally reuses the previous frame without shifting the lens. It defaults off. **High detail in motion** overrides these options and uses the full rendering path. **Restore all** returns to automatic sizing.

[Open the comparison gallery](Review.html#riverfront) / [Explore in 3D](Ogmore.html#riverfront) / [Fly over the river](Ogmore.html?fly=1#riverfront)

Extract the ZIP first and keep the `review` directory alongside `Review.html`. The 3D viewer also works on its own. Open `Ogmore.html` in a WebGL 2 browser. Both pages run offline.

## Castle and river

Start at [The river front](Review.html#riverfront) and choose **Compare**. The approved 5C trial is on the left and the current scene is on the right. Use the arrows or a thumbnail to move between 18 views. Inspect the curve of the [stair turret](Review.html#stair), the [gate junction](Review.html#gate-return), the [hall](Review.html#hall) and the turf above the water at the [far reed bed](Review.html#shallows).

**Daylight** gives four conditions at six positions. Try the [south curtain in morning light](Review.html#daylight-59-1) and the [hall shutters in overcast light](Review.html#daylight-27-3). **Explore in 3D** and **Fly from here** open the current scene at the selected viewpoint and light. Use the browser back button to return.

## Explore the castle

| Action | Control |
| --- | --- |
| Orbit a subject | Drag and scroll to zoom. |
| Fly from the current eye position | Choose **Free flight** or press F. Drag with the mouse to turn. Scroll to travel along the sightline. |
| Move in flight | W and S move forward and back. A and D move sideways. Use ↑ and ↓ for height, or Space and Shift + Space. E and Q still work. Hold Shift to speed up. On a touch screen, drag one finger to look around in place. Spread two fingers to fly forward or pinch them together to fly backwards. Tap or hold the arrows to move. Use + to rise and − to descend. |
| Leave flight | Press Escape or F to return to your current stop. If you started from a comparison view, these keys return to orbit at the current position. |
| Start again | Pick a camera from **Settings → Viewpoints**. Click its name to reset or use the arrow keys to browse the 63 views. |
| Review details | **Pause** restores still quality. **Settings → Advanced settings → High detail in motion** keeps more pixels while navigating at a higher graphics cost. H hides the controls. The camera icon saves a larger PNG. |
| Check a fixed frame | **Settings → Advanced settings → Capture** opens the fixed cameras, playback and lighting tools. Escape returns to the selected viewpoint. |

The free camera stays above the ground and can pass through walls and furniture. It is intended for inspecting the model from any angle. The river opens in motion unless reduced motion is requested.

Use the lighting button (**High sun** on entry to the south range) to cycle the time and weather. **B · Baked** uses the shared skylight and directional bounce maps. **A · Original** uses the earlier live lighting and **C · Lifted** brightens shade. Hiding the yard furnishings, upper lodging or outer building switches to live lighting to clear their shadows. **Restore all** returns the complete scene.

[River current](Ogmore.html#flow) · [Inside the palisade](Ogmore.html#inside) · [Chaworth banner](Ogmore.html#flags) · [Keep pass](Ogmore.html#glide) · [Gate walk](Ogmore.html#walk)

## Source and checks

Run `node tools/check-snapshot.mjs` here before editing or rebuilding. The [checksums](SHA256SUMS) describe the supplied files. Rebuilding can change them.

[South range build](South-range.md) · [Previous production notes](Rollout.md) · [Project plan](Cinematic-plan.md) · [Three.js licence](THREE-LICENSE.txt)

## What carries over

Only site information from the Ogmore research was used. The previous working plan is copied into `src/Layout.json`. The metric coordinates use a British National Grid origin of E 288186, N 176960. The 9.6 × 14.3 m keep, 3.5 × 5.1 m gatehouse, bridge, hall, eastern undercroft, curtain line and the axis of 41 stepping stones use that plan. The sampled terrain uses the original modern DTM and the traced river sections. Grid spacing is 0.125 m at the bridge approach and the castle-side river landing, 1 m elsewhere close to the castle, then 4 and 18 m towards the horizon. The ground is adjusted around the river and floodplain. Water height and the exact stone positions are illustrative.

The late medieval courthouse is omitted. The earlier outer building, palisade, timber upper lodging, rooflines, merlons, doors, bridge rails, furnishings, vegetation and paths are interpretations. The banner draws on the arms of Patrick de Chaworth. Its display at Ogmore is conjectural. See the [architectural account](https://medievalheritage.eu/en/main-page/heritage/wales/ogmore-castle/), [castle record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en) and [crossing record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en).

## Credits

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Welsh Government and Natural Resources Wales [LiDAR](https://datamap.gov.wales/maps/lidar-data-download/) and Cadw [scheduled monuments](https://datamap.gov.wales/layers/geonode:cadw_sam_constraints/metadata_detail) via DataMapWales.

Three.js r188, OrbitControls and Water are under the MIT licence. See THREE-LICENSE.txt. Surface maps and sky come from [Poly Haven under CC0](https://polyhaven.com/license). The download URLs, authors and checksums are in assets/credits.json.

- Charlotte Baglioni — [Old Stone Wall](https://polyhaven.com/a/old_stone_wall) and [Leafy Grass](https://polyhaven.com/a/leafy_grass)
- Rob Tuytel — [Medieval Wood](https://polyhaven.com/a/medieval_wood), [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) and [White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01)
- eye-candy.xyz — [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path)
- Dimitrios Savva and Rico Cilliers — [Rock Pitted Mossy](https://polyhaven.com/a/rock_pitted_mossy)
- Greg Zaal and Jarod Guest — [Kloppenheim 03 Pure Sky](https://polyhaven.com/a/kloppenheim_03_puresky)
