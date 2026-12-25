# Ogmore, the crossing and household · 24 December 2026

[Compare 35 pairs](https://smcqueen2.github.io/beyond-the-ruins/castles/ogmore/threejs/review/household/) · [Camera record](cameras.json) · [Evidence and photographic limits](../../../evidence/README.md) · [Asset notices](../../WATCHMAN-LICENSE.txt)

## Three more residents · local review

The measurements and images below describe the first household release.
See [Household rollout](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Household-rollout.md) for the current clothing,
motion sources, contact tests and rebuild steps.

The 35 pairs and performance table below describe the original watchman release at 20dfa27. For the new household use the **Household** camera group, or open Ogmore.html with `?residents=full#walker`, `?residents=full#carrier` or `?residents=full#shepherd`. Choose `?residents=lite` to compare the same routes with simple figures. Full enables close-up models even offline. Distance still controls each swap. File visits without an override start light. The older guard override remains supported.

Each person uses a distinct Microsoft Rocketbox face fitted to a custom hood, as in the watchman. The new clothes have a small original 17-joint skeleton. The existing scene clock drives the stride, turn, bend and basket grip. The hems follow the leading knee. No source avatar clothing or external clips ship. Ward patrol, clothing, appearance and tasks are illustrative. The three sheep and the watchman model are unchanged.

| Character | Rocketbox input | Inclusive ZIP byte range | Model bytes |
| --- | --- | --- | ---: |
| Ward walker | Male_Adult_02 | 51690115–52573942 | 339,684 |
| Basket carrier | Female_Adult_03 | 20335914–21418733 | 335,968 |
| Shepherd | Male_Adult_04 | 53810103–54902647 | 350,596 |

Use the same v0.2.1 mid archive and ZIP procedure as the guard below. Save each inflated input in work under the input name with extension .glb, e.g. work/Male_Adult_02.glb. Run `node tools/prepare-guard.mjs --residents` to check the published hashes and extract the bind poses, then `blender -b --factory-startup --python-exit-code 1 -P tools/residents.py`. Run `npm run build` for the offline viewer. The checked-in GLBs are sufficient for normal builds. Pages extracts four hashed assets. The three additions total 1,026,248 bytes if all are requested. A failed download leaves that resident in the small batch and the other actors remain independent.

Run `node tools/household-test.mjs` for per-slot transforms, colours and contact. Run `node tools/resident-review.mjs full`, repeat with `lite`, then `node tools/resident-gallery.mjs` for ten matched shots and a linked viewer in work. Keep Residents.html and Ogmore-residents.html together. The same fixed light, camera, time and 1280 × 720 drawing buffer are used across detail levels. Run `node tools/resident-test.mjs` and `node tools/actor-test.mjs` against the staged site on port 8188. Check the intermittent request case by delaying the walker, dropping the carrier and then moving to the flock. Touch checks use emulation.

## What to look for

- **Today.** At 4abd1dd4 the introduction, clock and eight-stop tour already worked. The visitor crossing was missing and the high wall read as a continuous band. Compare the rails against the arch, then look back and from above. The second cut follows the two upper windows. An earlier trial left part of a slit on a broken edge. The modern and medieval bridges follow the same restoration progress as the walls, including depth and reflection passes. [Midpoint](midpoint.webp) is a live sample.
- **Around 1280.** Compare the spear hand and previously featureless head at the first stop, close up and behind the hood. The boots remain on fixed plank 17 and the shared shaft rests on plank 16. A 0.53 m envelope retains 2.373 m clearance through 85 bridge angles. The glance follows the moving leaf. Check the basket at [0](basket0.webp), [3](basket3.webp), [5](basket5.webp) and [9 seconds](basket9.webp). The small figures retain simple joints. Gait follows distance on short routes with pauses. Population and narration are unchanged.
- **Yard and river.** Compare the sag between supports, staggered log ends, pots and their bases. Check path edges against clumps and worn ground from both directions. Grass shares existing wind and batches. The terrain mask is linear data. Materials reuse the existing maps and [Poly Haven credits](../../../evidence/README.md). Masonry openings already had depth.
- **Passage.** In the clay, direct, indirect and final shots the opening remains brighter than the passage. Direct isolation removes indirect irradiance on mapped surfaces only. The iron retains its environment reflection. A second reflection pass offered little at this size. The guard is beyond the sampled interior and uses live sky and shadows without extra probe fill. Export still has 528,178 faces, 98,018 charts and 47 probes, SHA-256 `a431abff2c1bc21b99141e9748fa287511f1270e36c59f0136acb36a77ed6f17`. Dressed props retain simpler indirect proxies. Bake input and maps are unchanged.
- **Coity, around 1500.** The shaded courses left of the north-east passage were hard to separate. Daylight display luma p10/50/90 in (x,y,width,height) (204,295,204,202) rose from 38/40/43 to 52/56/59. The exit (529,273,142,168) remained 64/74/141. Live diffuse is the control.
- **Newcastle, around 1190.** The south reveal adjustment is small. Mean absolute 8-bit change within (350,430,263,194) was 0.54 in sun and 0.61 in overcast. Compare the lining in the sideways view. Each site keeps its own lighting response, masonry, dimensions and evidence controls.

## Repeat the views

Use Node 24, Edge and locked dependencies. Build 4abd1dd4 in another checkout with `npm ci --ignore-scripts --no-audit --no-fund`, create work and run `npm run build` from castles/ogmore/threejs. Copy its Ogmore.html beside the new build as Baseline.html. Keep scratch files out of Git. Run from the new viewer directory.

```sh
node tools/household-review.mjs Baseline.html work/before
node tools/household-review.mjs Ogmore.html work/after --full
node tools/lighting-review.mjs Baseline.html work/before
node tools/lighting-review.mjs Ogmore.html work/after
node tools/gateway-review.mjs http://127.0.0.1:8188/pages/ work/after
```

Repeat gateway-review on the staged baseline under /base/. Pairs are 1104 px wide WebP reductions. For Ogmore use the supplied rig, default layers, exposure 1, time zero unless specified, DPR 1 and a 1280 × 720 viewport. The traverse uses 1280 × 640 at frames 0 and 47. The entrance uses 66° vertical. Gateways use each site's linked camera, 1200 × 800 and a 27 px drag. The lighting study instruments a disposable offline copy. The actor test records the transition.

## Preparing the optional watchman

The private rig test used [Rocketbox Three.js](https://github.com/ch-bas/rocketbox-threejs) with Three r180 GLTFLoader, MeshoptDecoder and AnimationMixer. It checked the 1.824 m bind, 80 bones and deformed vertices for idle and walk at 0.42 s. glTF Transform 4.5.1 was used for inspection. [Red_Ilya's outfit](https://sketchfab.com/3d-models/medieval-peasant-outfit-free-e7aa183b848646558ceb3a3f449e344b) listed CC BY 4.0 but the download returned HTTP 401. Fit and suitability could not be established.

The shipped fallback uses a Microsoft Rocketbox face in bind pose with a 512 px texture, original Blender body, tunic, belt, hood and footwear. Neck and mantle pivots give two small movements. No modern costume, skeleton, facial shapes, external clips or alternate motion library are distributed. Microsoft, conversion and Three notices accompany the staged and embedded asset.

1. Read only Male_Adult_01.mid.glb from the [v0.2.1 mid release](https://github.com/ch-bas/rocketbox-threejs/releases/download/v0.2.1/rocketbox-threejs-mid.zip) by HTTP range 50767279–51690300 inclusive. Skip the local ZIP header (30 bytes plus little-endian name and extra lengths at offsets 26 and 28), inflate raw DEFLATE to work/male.glb. For the private test save the [demo motion subset](https://raw.githubusercontent.com/ch-bas/rocketbox-threejs/0df609e99d4f6a3791c011acda58fc2adcf9b40b/demo/fixture/animations/rocketbox-anims-male.glb) as work/demo-fixture-animations-rocketbox-anims-male.glb.
2. Run `node tools/prepare-guard.mjs` to verify both digests and prepare the face. Run `blender -b --factory-startup --python-exit-code 1 -P tools/guard.py` (tested with 5.3.1) and rebuild. Normal builds use the checked-in GLB.
3. Compare `?guard=full#tour-entrance` with `?guard=lite#tour-entrance`. The online default uses 64/46 projected pixels for entry/exit. Modest devices start light and may qualify at 40 fps. File visits default to the simple figure. The embedded model is available with the full override. Failed downloads leave the lightweight household. The loader reuses Three and loads once per document.

## Delivery measurements

Windows 10 laptop, Intel HD Graphics 4600, native D3D11 in headless Edge 159.0.4402.78. Run `node tools/household-performance.mjs base` then repeat with `pages` on loopback port 8188 serving _build. Same 1280 × 720 CSS pixels, DPR 1, 1024 × 576 in motion. Cold and repeat are single navigation samples to ready plus two animation frames. No guaranteed cache hits. Five 20 s windows at the reconstructed entrance after 3.2 s warm-up, medians of window percentiles. Detailed model active in all five changed runs. Measurements precede the last wall profile refinement.

| Measured | Before | After |
| --- | ---: | ---: |
| Cold / repeat usable (ms) | 10,254 / 8,499 | 10,362 / 8,943 |
| Ordinary entry body bytes | 32,116,712 | 32,204,229 |
| Separate stats query body bytes | 34,871,419 | 34,959,405 |
| Median / p95 frame (ms) | 16.7 / 33.3 | 16.7 / 33.4 |
| Calls including shadows and reflections | 50–501 | 54–510 |

The optional GLB adds 328,852 bytes after entry. Total incremental payload including entry changes was about 0.40 MiB against 1.5 MiB. P95 rose 0.3%, below 10%. Both runs slightly exceeded 33 ms. Estimated source maps 162.75 MiB and production energy/sun 107.34 MiB unchanged, plus about 1.33 MiB for the mipmapped face. Diagnostic lighting alone adds about 42.94 MiB. Estimates exclude render targets and driver overhead.

A Basis Universal 1.16.4 KTX2 trial (`-ktx2 -mipmap -q 160 -max_threads 3`) reduced 1024 px grass and timber samples from 635,496 and 631,585 to 235,237 and 215,358 bytes. Estimated mip size fell from 10.67 to 1.33 MiB for BC1. Decoded crops broke up thin grass and showed blocks across wood grain. Three's transcoder costs another 57,529 JS and 527,333 WASM bytes, also needed offline. Kept the original maps.

## Checks and limits

Run the existing build, catalogue, viewer, tour, visitor, flight, lodging and drawbridge checks. Add `node tools/household-test.mjs` for 141 pose and swap samples. Run the complete Pages preparation step and serve _build on 127.0.0.1:8188. Run `node tools/actor-test.mjs` for delayed and failed requests, era changes, replay, layers, pause, reduced motion, bridge and orientation, then `node tools/review-page-test.mjs` for all pairs. Compare the no-bake build using `node build.mjs --no-bake` and `node tools/check-build.mjs`. A physical handset and voice quality remain unverified. Touch and portrait/landscape are emulated. Narration sequencing uses a speech mock.
