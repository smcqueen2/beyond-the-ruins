# Ogmore Castle | Realism study

26 December 2026 · Ogmore Castle · Three.js r180

[Open the reconstruction](https://smcqueen2.github.io/beyond-the-ruins/castles/ogmore/threejs/Ogmore.html?shot=0#stronghold) or jump to [the river](https://smcqueen2.github.io/beyond-the-ruins/castles/ogmore/threejs/Ogmore.html?shot=25#wakes), [the watchman](https://smcqueen2.github.io/beyond-the-ruins/castles/ogmore/threejs/Ogmore.html?shot=66&residents=full#watchman) or [the flock](https://smcqueen2.github.io/beyond-the-ruins/castles/ogmore/threejs/Ogmore.html?shot=65&residents=full#shepherd). Tap **Play scene motion** to animate a paused view. Opening the offline file without `?residents=full` retains its lightweight defaults.

## Before and after

Each sheet shows three views at 1280 × 720 per image. The original is on the left. The revised scene is on the right. The pairs use the same camera, field of view, light and scene time. Zoom to 100% to see the material detail.

| Stills | What to look for | Research, source and licensing notes |
| --- | --- | --- |
| [Light across the valley](light.webp) | Haze across the hills changes with height and the direction of the sun. Compare the keep against the ridge under clear and cloudy skies. | [Atmospheric perspective and shadows](animals-water-light.md#sky-and-distance) |
| [Masonry and iron](architecture.webp) | Lime joints follow fitted stones on the curved stair. Runoff begins at ledges and sill ends. Look at the reflected light on the shutter straps. | [Wall finishes and fittings](architecture.md) |
| [Pasture and riverbank](landscape.webp) | The path has compressed tracks and regrowth. Rushes bend from fixed roots. Trunks meet the slope and the ground under the trees is shaded. | [Terrain, ground cover and trees](landscape.md) |
| [The Ewenny](river.webp) | Waterline staining breaks around stone pores. The gravel shifts under ripples and the wakes fragment downstream. | [Refraction, wet stone and caustics](animals-water-light.md#ewenny-crossing) |
| [The household](household.webp) | Look at the watchman's beard, eyes and mail, the carrier's linen, and the ewe's muzzle, ears and fleece. | [Residents](residents.md) and [sheep](animals-water-light.md#shepherd-and-flock) |

The strongest visible changes are at the river, along the skyline and on the flock. The walls retain their original silhouettes. Faces, hands, cloth folds and distant trees still reveal the underlying models. The next close-up review should look at facial structure, hair, garment thickness and the contact between equipment and bodies during a turn. The performances are scripted. No new historical claim follows from the weathering, planting or costumes.

The linked notes trace r/threejs showcases, demos and X leads to implementations and licences. Direct X playback was unavailable. Author pages, public embeds and indexes supplied those links. The study reuses the installed Three.js materials, panorama, scans, lighting, rig and animation controls. No new runtime dependencies or third-party model downloads are required.

## Scope and checks

Only Ogmore enables the new material and gaze options and the finer leaf texture. The default character shaders, uniforms and cache keys matched the previous implementation in 18 cases. Default facial motion matched in 18,600 comparisons. The original leaf canvas calls and final random state matched at three seeds. Rebuilding a consumer of a shared module can still change its bundle hash.

- The architectural export retained 528,178 polygons and its original digest. Tests covered 48,994 fitted stones, 47 lighting probes, 98,018 charts, the existing stepping stones and contact along the banks.
- Vegetation tests covered 171,262 root groups. The landscape adds 31,374 triangles and about 6.17 MB of geometry before culling. The wool map adds about 341 KiB with mipmaps on first detailed use.
- All 36 fixed comparisons kept their draw counts across four lighting presets. The largest increase in rendered triangles was 1.76%. The sheep introduced at most one extra texture. These counts include the renderer's additional views where applicable.
- Tests covered gait, hand and weapon contacts, garment deformation, all twelve hoof anchors and the shepherd's moving hand target. The staged viewer exercise before the practice update passed all 14 household links, sharing one guard model, delayed and failed downloads, distance changes, pause and replay.
- The full visual suite covered 108 comparisons. Tour and free-flight tests covered six viewport layouts. These wider checks ran before the final isolation of the shared defaults. The 36 matched captures and focused geometry and resident checks ran again after isolation. The final preview also incorporates the concurrent sword practice and tracking camera changes through `1eb1d73`. The earlier capture and performance baseline predates those changes. Mobile checks used browser viewports. A physical phone was unavailable.

## Motion on the test laptop

Edge with Intel HD Graphics 4600, 1280 × 720 window, 1024 × 576 motion buffer. Medians in frames per second from the viewer's completed-draw meter, five samples per view. These timings were taken before separating the shared defaults. Machine load varied, so treat the numbers as observations.

| View | Before | Revised |
| --- | ---: | ---: |
| Stronghold | 13.2 | 17.9 |
| Stone wakes | 36.8 | 18.1 |
| At pasture | 40.2 | 44.1 |
| Gate watchman | 37.7 | 39.9 |
| Shield practice | 33.9 | 33.4 |

The drop at Stone wakes did not repeat. In a separate 11-sample run with the revised scene tested first, the medians were 36.0 revised and 33.3 before. The stronghold overview still falls well short of 30 fps on this GPU. Neither test establishes a speed improvement.

The staged preview with the concurrent practice changes (viewer `801b79987393746b`) also passed `tools/practice-performance.mjs`. With nine samples each at 1024 × 576, the medians were 35.8 fps in Shield practice, 27.6 fps in Through the helm and 27.2 fps in Follow the exchange. These are separate checks of playback with two detailed figures and the moving backdrop. They include the camera optimisation from `1eb1d73`.

The release incorporates the subsequent footwork, shoulder and spectator updates from main through `0c6948d`. The offline release is 46,477,781 bytes. The 15 paired stills and timings above document the preceding visual study.

## Repeat the comparison

Use Node 24 and Edge, from `castles/ogmore/threejs`. Build the baseline from revision `9b5409b` in a separate checkout with `npm ci` and `node build.mjs`. Copy its newly built `Ogmore.html` beside the candidate as `Baseline.html`. The older HTML checked into that revision predates its source. The rebuilt baseline was 46,447,497 bytes. The final candidate based on `1eb1d73` is 46,475,254 bytes, including the concurrent practice changes.

```sh
npm ci
node build.mjs
node tools/verify.mjs
node tools/stone-weather.mjs
node tools/landscape-check.mjs
node tools/flock-material-test.mjs
node tools/realism-review.mjs Baseline.html work/before
node tools/realism-review.mjs Ogmore.html work/integrated
node tools/realism-check.mjs work/before work/integrated
node tools/realism-motion.mjs Baseline.html motion-before
node tools/realism-motion.mjs Ogmore.html motion-after
node tools/realism-motion.mjs Ogmore.html wakes-after wakes
node tools/realism-motion.mjs Baseline.html wakes-before wakes
```

The comparison script recreates the five static sheets after checking the frames. Keep the temporary baseline and captures out of the release. Run motion tests one at a time. The unchanged lighting atlas and bank map use updated source manifests. The existing [viewer instructions](../../README.md) cover the wider suites and asset credits.
