# Newcastle Castle Pass 6 · south gateway masonry

Built and reviewed 2026-12-17. The south gateway sample covers the Norman portal, the passage and plain ward face, the adjoining return and curtain faces, and the fitted threshold. The model retains the surveyed working envelope, including the **2.36 m clear span** and **0.22 m segmental rise**. [Open the south gateway](../../Newcastle.html#gateway) · [Survey and photo controls](../../../evidence/south-gateway-reference.md)

![South gateway baseline, plain geometry and finished sample, shown in overcast light and raking sun](gateway-comparison.webp)

The plain geometry uses one neutral material and the same stone shapes, lens, exposure and live daylight as the finished sample. The matched frames show the recessed tympanum, stepped jambs, the segmented outer roll and the carved band over the entrance. At an angle the arch and the jamb courses continue into the passage, and the paving joints meet the earth at both ends. The [oblique portal view](south-gateway-detail.webp) shows the carving and depth. The [ward side under overcast](ward-overcast.webp) shows the plain head and the stonework wrapping the battered tower return.

## Material and construction choices

- The Sutton stone, rubble and mortar use separate colour and surface relief. The rock albedo is greyscaled, with a tangent-space normal map derived from the same rock image. Fine pores from plaster and rock grain vary the roughness across each surface. The larger joints and bedding relief come from the mesh. [Rock Pitted Mossy, Dimitrios Savva and Rico Cilliers](https://polyhaven.com/a/rock_pitted_mossy) · [White Plaster Rough 01, Rob Tuytel](https://polyhaven.com/a/white_plaster_rough_01) · [CC0 asset credits](../../../../ogmore/threejs/assets/credits.json)
- The threshold fit, local wear and moisture variation are illustrative. The detailed stone sizes and carving profiles interpret a published survey and surviving fabric. Contemporary steps and the replacement gate are comparison evidence. [Newcastle evidence](../../../evidence/README.md#sixth-pass-south-gateway-masonry-sample)
- A ray check at seven positions across the segmental head found an ashlar course projecting into the opening. The facing now fits outside the worked band and breaks at its crown so chords across the curve clear the aperture. Rays through the passage from both directions and through the ward, west tower, curtain joins and foundations passed after the change.

## Viewer measurements

The standalone file grew from **2.73 MB to 3.97 MB**, including the colour, pore and derived normal maps. On the Apple M4 Pro with the same Chrome browser, the gate walk and east-bluff orbit both stayed between **16.7 and 16.8 ms at the 95th percentile** across three measured runs per route in desktop and mobile viewports. The desktop gate walk’s median draw calls rose from **573** to **639–641**. The first local presentation opportunity took approximately **650 ms**, up from **610 ms** for the baseline. This is a desktop GPU measurement, including for the mobile viewport. [Pass 6 measurement and camera record](review.json) · [Pass 5 measurements](../pass5/README.md#measured-baseline)

## Repeat the comparison

The local `_build/newcastle/pass6/` review package contains the frozen baseline stills, seven matched new stills, the plain-geometry stills, capture settings and the browser-recorded gate walk and portal and bluff orbits. Pass 6 uses the same two live daylight presets as the baseline. The lighting bake is planned for Pass 7. [Pass 5 baseline](../pass5/README.md) · [Photorealism plan](../../Photorealism-plan.md)

Run these commands from the repository root with the existing Ogmore build dependencies and Chrome.

```sh
mkdir -p _build/newcastle/pass6
node castles/newcastle/threejs/build.mjs
node castles/newcastle/threejs/build.mjs --clay _build/newcastle/pass6/Newcastle-clay.html
node castles/newcastle/threejs/tools/review-baseline.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/pass6/candidate --gate-stills
node castles/newcastle/threejs/tools/review-baseline.mjs _build/newcastle/pass6/Newcastle-clay.html _build/newcastle/pass6/clay --gate-stills
node castles/newcastle/threejs/tools/review-baseline.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/pass6/candidate --clips-only
```
