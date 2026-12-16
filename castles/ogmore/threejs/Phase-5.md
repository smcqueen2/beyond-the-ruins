# Light over the Ewenny

[Review Phase 5](Review.html) · [Explore the scene](Ogmore.html) · [Play the film](review/breeze.mp4) · [Production plan](Cinematic-plan.md)

The opening shot stays at the crossing for six seconds. Look first at the keep. The plume leaves the chimney, the banner bends and the trees move in the same gust. Lower down, the main current passes through the stones in its own direction. At the gate the composition changes from a bright valley to an opening in deep shade. The last new views take the viewer to the delivery cart and the shaded work spaces in the ward.

## Daylight and shade

[Daylight](Review.html#daylight) holds the lens, position and exposure fixed while changing the light. The bright part of the sky follows the direction of the sun. Haze depends on height and distance, including in the planar reflection. The afternoon is a break in the cloud. Overcast light uses a brighter diffuse sky with the direct sun and its bounce removed. These are artistic conditions for comparing the building, without a claim about the weather on any historical date.

| Condition | Across the river | Gatehouse | Inner ward |
| --- | --- | --- | --- |
| Afternoon | [Crossing](review/light-47-0.webp) | [Arch](review/light-2-0.webp) | [Keep](review/light-3-0.webp) |
| Morning | [Crossing](review/light-47-1.webp) | [Arch](review/light-2-1.webp) | [Keep](review/light-3-1.webp) |
| High sun | [Crossing](review/light-47-2.webp) | [Arch](review/light-2-2.webp) | [Keep](review/light-3-2.webp) |
| Overcast | [Crossing](review/light-47-3.webp) | [Arch](review/light-2-3.webp) | [Keep](review/light-3-3.webp) |

Cycles traced illumination from the exported Three.js geometry in a separate background job. It used 28 samples, four bounces and three CPU threads in Blender 5.3.1. The recorded bake time was 552.65 seconds. The corrected terrain grid uses all 73 rows and columns. The bake covers 41,914 surface patches including 1,003 in the yard, plus 47 probes with six directions each. The earlier Blender artwork is separate.

One 2048 × 5120 texture holds skylight and its bounce. Three 1024 × 2560 textures hold reflected sunlight for the three sun positions. Direct sunlight, moving shadows and reflections are drawn by Three.js. [Packing the same samples four ways](reports/maps.json) took 17.72 MB as full-size separate PNGs, against 5.70 MB for the shared layers, a saving of 67.8% for these maps. These are encoded sizes. The [complete viewer](reports/build.json) is 24.06 MB.

The dark timber and pottery beneath the awning have a small local warm fill and shadow lift. This is an artistic adjustment to the traced light. The awning remains deeply shaded in the afternoon. Try **C · Lifted** for a closer inspection.

## Finishing tests

The [test report](reports/finish.json) compares rendered RGB values at 960 × 540. Each row below changes one part of the image.

| View | Comparison | Decision |
| --- | --- | --- |
| Crossing | [Ungraded](review/finish/raw-alternate.webp) and [film colour](review/finish/raw-normal.webp) | Keep a slight cool tint in the shade and warmer highlights. The mean absolute difference is 4.31 levels out of 255. |
| Bridge | [Narrow filter](review/finish/soft-alternate.webp) and [softer shadows](review/finish/soft-normal.webp) | The wider filter softens the shadow edges without losing the joints in the stone. |
| Passage | [Clear air](review/finish/mist-alternate.webp) and [scattered light](review/finish/mist-normal.webp) | Fourteen shadow samples along each relevant view ray pick up the light passing through the gate. The effect fades away from the arch. |
| Banner | [One instant](review/finish/banner-fixed.webp) and [four consecutive instants](review/finish/banner-rolling.webp) | A simple rolling average smears the birds and stripes. Keep four-sample spatial antialiasing in the viewer. |

The banner experiment used the same four subpixel offsets at one instant and across four frames at 24 fps. It tested basic frame accumulation without motion compensation. It leaves open a future test with motion vectors. The viewer carries no colour history across shots. Returning from the morning ward to the afternoon river reproduced the same pixels on the test device.

## A working castle

A common wind field moves the banner, foliage, reeds, smoke and fine ripples. The leaf and grass motion increases towards the tips. Larger features in the current remain independent of wind. [Six displacement checks](reports/current.json) at two points on the river confirmed downstream motion, and the [three reflection passes](reports/reflections.json) changed with the camera and repeated on replay.

Split firewood, baskets and pottery group around the awning. A loaded cart, wheel marks, worn earth, cloth and a mallet suggest work in progress. These additions are conjectural. People and animals remain deferred. The setting retains the surveyed layout and the earlier interpretation of the enclosure. The [site test](reports/site.json) checks both banks and the same 41 stone centres. The [bridge approach](reports/landing.json) measured 1.5 mm from deck to ground over 33 samples. All 59 posts, 98 rails and 39 braces passed the [inside-face check](reports/enclosure.json).

The single switchable banner retains the Phase 4 interpretation. The [Ogmore guide](https://casgliadywerin.cymru/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=2), [Camden Roll catalogue](https://searcharchives.bl.uk/catalog/040-004066384) and [armorial entry D149](https://armorial.dk/ordinary/families20.pdf#page=1728) informed the choice of Patrick de Chaworth and the red and white bars with black martlets. Its display, textile and precise design here remain conjectural. See the [layout notes and asset credits](README.md).

## What was checked

The [before](reports/old.json) and [after](reports/new.json) camera records match for all ten stills. The [opening view](reports/new-cost.json) draws 3,173,303 triangles in 194 calls against [3,149,735 in 192 calls](reports/old-cost.json) previously. GPU benchmarking remains deferred.

The [viewer and gallery checks](reports/controls.json) ran in Edge with WebGL 2, including 1440 and 390 pixel viewport widths, reduced motion, replay, missing lighting data and 12 daylight views. Phone width was simulated on desktop. The separate stale-source check verified that outdated lighting falls back to live illumination.

The [film](review/breeze.mp4) is a 1920 × 1080 H.264 review shot at 24 fps. All 144 [source frames](reports/breeze.json) use one position. All 144 [decoded frames](reports/breeze.md5) are distinct. [Camera clearance](reports/river-clearance.json) covers the separate river glide. The existing gate walk and keep pass have their own [walk](reports/route.json) and [keep](reports/clearance.json) checks. Free orbit still allows clipping. The first-person route and longer edit belong to Phase 6.


## Rebuild and test

Open PowerShell here. Use Node.js 22 with npm, Microsoft Edge with WebGL 2 and an FFmpeg build with libx264 for film encoding. The packaged viewer, gallery and film work without installing development tools. Run the checksum check before rebuilding, then work in a copy if retaining the original hashes matters.

```powershell
node tools/check-snapshot.mjs
npm ci
node tools/banks.mjs
node build.mjs --no-bake
node build.mjs
node tools/check-build.mjs
node tools/verify.mjs
node tools/maps.mjs
node tools/site-test.mjs
node tools/enclosure.mjs
node tools/landing.mjs
node tools/route.mjs
node tools/clearance.mjs
node tools/current-test.mjs
node tools/reflections.mjs
node tools/finish-test.mjs
node tools/finish-stills.mjs
npm test
```

The bank tool exports the geometry into `work` and verifies it against the bake. After changing architecture, the terrain under it, the light rig or other traced inputs, regenerate the illumination first. Use the Blender executable on PATH or supply its full path. Run the regular build sequence again from the bank tool onwards after packing.

```powershell
New-Item -ItemType Directory -Force -Path work
node tools/export.mjs
blender --background --factory-startup -t 3 --python-exit-code 1 --python tools/cycles.py -- daylight 16 28 4
node tools/pack.mjs daylight
```

To refresh the comparison and film after a build, use the commands below. The archive contains the earlier images and their camera records. Only recapturing that side with `node tools/day-compare.mjs --old` requires the sibling `Ogmore-Three-Phase4-Current/Ogmore.html`. For a local FFmpeg installation supply `-FFmpeg` with the full executable path. Frame PNGs stay in `work/breeze`.

```powershell
node tools/day-compare.mjs
node tools/glide.mjs
node tools/river-test.mjs
.\tools\encode.ps1
npm test
```

