# Newcastle Castle · Passes 9–11

Reviewed 2026-12-17. These passes finish the hill and ward surfaces, extend the daylight comparison, and package a standalone reconstruction with matched stills and motion. Open the fixed views to compare the portal, west tower, east bluff and foundations. [Interactive viewer](../../Newcastle.html) · [Photorealism plan](../../Photorealism-plan.md) · [Site evidence](../../../evidence/README.md)

## Pass 9 · Newcastle Hill

The LiDAR crop provides the hill and bluff. The approach has a worn earth centre, irregular grass edges and local grit at the threshold. It passes through the entrance before turning into the ward. Ground detail follows the slope, traffic and wall toes. Trees and shrubs use tapered branches, roots placed on the grade and cutout leaf clusters. Close ground also has small patches of short turf. Modern gravel follows the optional foundation layer. The path alignment, ground finishes, planting and the short grade replacing today's steps are interpretations. [Terrain and landscape evidence](../../../evidence/README.md#ninth-pass-newcastle-hill)

![Matched Pass 8 and Pass 9 views of the south approach, ward and overview](landscape.webp)

Fifteen matched Pass 8 and Pass 9 camera poses include the doorway, east batter, footing crowns and the overview. The path and exposed earth make the south approach and ward legible at both distances. Vegetation varies across the hill, with denser detail near the enclosure. Ogmore’s terrain remains the more detailed reference at close range, particularly where grass meets eroded edges and stone. [Ogmore terrain finish](../../../../ogmore/threejs/Rollout.md#riverbanks) · [Ogmore aerial](../../../../ogmore/threejs/review/aerial-new.webp)

## Pass 10 · Daylight

**Baked daylight** is available in **Raking sun** and **Overcast**. Each 1,024 × 672 RGB atlas has 14 padded charts. These cover the gate jambs, soffit and threshold, the west doorway, the west slit, the south ward doorway, the east and north ward faces, and the nearby ground. Cycles traces skylight and reflected sunlight separately against the completed masonry and graded ground. The bounce context uses simplified surface colours. Three.js retains direct sun and live shadows, including those cast by nearby foliage. [Raking sun manifest](../../bake/raking-sun.json) · [Overcast manifest](../../bake/overcast.json)

![Live and baked samples from the ward side of the gateway and the west tower doorway](daylight.webp)

| Atlas | PNG bytes | CPU time | Samples and bounces |
| --- | ---: | ---: | --- |
| Raking sun | 430,053 | 15.38 s | 192 samples, 4 bounces |
| Overcast | 447,484 | 29.56 s | 192 samples, 4 bounces |

The same scene positions and exposure were used for 17 live and baked pairs. The rendered lighting changes most visibly around the gate and shadowed reveal. All four paired foundation and exposed east-core captures were checked in live fallback. Separate tests switch both presets and layers with no change to composition, verify 79,036 mapped stone triangles, and reject missing, stale and damaged atlases. [Lighting acceptance script](../../tools/check-gate-light.mjs)

During the first expanded bake, the chart statistics loop replaced the preset filename variable and both runs wrote to the last chart’s manifest path. The corrected loop has a separate chart name, so each preset writes its own PNG and manifest. Rebuild both atlases after changing any receiver chart. The build checks the preset, source fingerprint and PNG hash before embedding an atlas, and the viewer checks that both use the same UV layout.

## Pass 11 · Performance and acceptance

Apple M4 Pro, Chrome 159.0.8154.59 and the Metal renderer through ANGLE. Each route was warmed once and then measured three times. The table shows the range of the resulting 95th-percentile frame intervals. Local first-frame measurements are a separate page load per profile. Desktop viewport and canvas were 1,600 × 1,000 and 1,257 × 780. The two mobile measurements use a 390 × 844 emulated viewport and a 630 × 960 canvas on the same Mac GPU. [Full results and fixed camera matrices](review.json) · [Baked gate-walk timing](baked-timing.json) · [Pass 5 baseline](../pass5/README.md) · [Pass 8 checkpoint](../pass8/README.md)

| Build and profile | First local frame | Gate walk p95 | East-bluff orbit p95 |
| --- | ---: | ---: | ---: |
| Pass 5 desktop | 610 ms | 16.7 ms | 16.7–16.8 ms |
| Pass 8 desktop | 791 ms | 16.7–16.8 ms | 16.7–16.8 ms |
| Pass 11 desktop | 1,126 ms | 16.7 ms | 16.7–16.8 ms |
| Pass 11 mobile viewport | 1,114 ms | 16.7–16.8 ms | 16.7–16.8 ms |
| Pass 11 desktop with baked Raking sun | 1,133 ms | 16.7 ms | — |

The final standalone viewer is **4,429,417 bytes**, within the **4.5 MB** review budget. The first local desktop frame was within **1.5 s**. The desktop routes met the **33 ms** target. The **50 ms** physical handset target remains unverified. Desktop median draw counts were 717 for the gate and 1,417 for the orbit, with 887,075 and 1,821,531 submitted triangles respectively. Ground samples step down away from the castle. Foliage and grass use spatial batches so the renderer can cull them. The timings supported keeping the existing rendering resolution during travel.

![Matched Pass 5 and Pass 11 views of the gateway, west tower, east bluff and courtyard foundations](baseline.webp)

The release comparison includes 14 baseline camera matches, the west slit, the east batter close-up and four motion studies. Ogmore’s gate return, stair slit, south curtain and aerial remain the visual benchmark. Its stone faces have more varied relief and colour close up, and its grass edges and woodland are more detailed. Newcastle’s bake restores local differences between lit and shaded stone, and the landscape connects the castle to the hill. The west slit and bluff reviews retain the working profile of the surviving ruins and the option to hide lost upper fabric. [Newcastle and Ogmore comparison sheet](ogmore-comparison.webp) · [Ogmore gallery](../../../../ogmore/threejs/Review.html)

The browser checks cover the Pages-style catalogue subpath, nine viewpoints, shared hashes, both daylight presets and archaeology layers, keyboard navigation, mouse orbit, an emulated single-finger drag, the guided walk, reduced motion, and a local-file load with external requests blocked. Scene rays recheck the portal clearance and threshold, west tower slit and doorway, batter contact, curtain joins and foundation gaps. The local `ffprobe` binary could not load its `libvpx` library, so Chrome decoded the original WebM captures and supplied the motion review frames directly. Physical-phone profiling remains open.

## Rebuild and repeat the review

Use the pinned Ogmore dependencies and Chrome. The optional map regeneration uses Blender 4.5 in background mode. The JSON scene export is generated from the committed terrain and model. Place the two completed PNGs and JSONs in `castles/newcastle/threejs/bake/` before building.

```sh
npm --prefix castles/ogmore/threejs ci
node castles/newcastle/threejs/tools/export-gate-light.mjs _build/newcastle/scene.json
for preset in sun overcast; do
  blender --background --factory-startup --python-exit-code 1 \
    --python castles/newcastle/threejs/tools/bake-gate-light.py -- \
    _build/newcastle/scene.json castles/newcastle/threejs/bake 56 192 4 "$preset"
done
node castles/newcastle/threejs/build.mjs
node castles/newcastle/threejs/build.mjs --live _build/newcastle/live.html
node castles/newcastle/threejs/tools/check-gate-light.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/live.html
node castles/newcastle/threejs/tools/review-baseline.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/light-live --daylight-stills
node castles/newcastle/threejs/tools/review-baseline.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/light-baked --daylight-stills --with-bake
```

The review tool also accepts `--ward-stills` for the 15 landscape and architecture views, `--clips-only` for four motion clips and `--gate-timing --with-bake` for the desktop lighting comparison. With no options it profiles both routes and captures the 14 baseline views.
