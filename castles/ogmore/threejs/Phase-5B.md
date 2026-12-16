# Stone and leaf · Phase 5B

[Review twelve perspectives](Review.html) · [Explore](Ogmore.html) · [Fly from the bridge](Ogmore.html?fly=1#entrance) · [Project plan](Cinematic-plan.md)

The interactive viewer is the primary output. Phase 5 is preserved at [6849a99](https://github.com/smcqueen2/castles-in-their-prime/commit/6849a996029e7f29ada52930c219706e69a27144) in the private repository. The walking route and cinematic edit are deferred. This pass retains the existing motion, fixed-camera sequences and the ability to save stills. It does not add a new movie.

## Where to look

| Perspective | Detail to inspect |
| --- | --- |
| [Ewenny breeze](Review.html#breeze) | The crossing still leads directly to the keep. Compare the branch tips against the stonework, then follow the movement in the reflection. |
| [Keep windows](Review.html#keep) | Move obliquely past the reveals. Projecting stone and recessed mortar shift with the eye while the edge of the window stays fixed. |
| [Courtyard door](Review.html#door) | Look for distinct steps and planks in the shade, then compare with the [sunlit lodging](Review.html#lodging). |
| [Ridge tiles](Review.html#tiles) | Compare the glints and colour variation across the slate courses. |
| [Market awning](Review.html#market) | Check the muted stripes, turned pottery, stacked wood and baskets. |
| [Keep end](Review.html#north) | Examine the tree roots, changes of green and cut ground around the wing wall. |
| [Stone wakes](Review.html#wakes) | Look at the dark wet band and small highlights where water moves past the stone. |

The gallery opens the selected camera in **Explore in 3D** or **Fly from here**. In [Daylight](Review.html#daylight) the current preset travels with the camera. The gallery uses a fixed 16:9 frame. In 3D, the field of view adapts to the window, particularly on narrow screens. [Controls and credits](README.md)

## How the image changed

**Masonry.** The build derives a wrapping height field from the existing OpenGL normal scan using a multiscale screened Poisson solve. Eight directions of local horizon sampling estimate how much light reaches each crevice. Close surfaces use a bounded, view-dependent offset with an approximate 30 mm relief range. The effect fades with distance. It is a material effect and does not change the building silhouette. Tooling, tone and wetness vary with height and proximity to the wall base.

**Timber, roofs and cloth.** More texture detail is retained in the embedded viewer. Secondary grain, pale fibres, patchy wetness on slate and a fine, distance-filtered weave help distinguish materials. The aperture of the arch, window outlines and roof structure remain unchanged.

**Lighting.** The exported 76,544 faces and terrain samples still match the Phase 5 geometry hash. All four presets reuse the checked offline maps. Surface normals modulate the response to sky light. Short-range contact shadows help anchor architectural details below the resolution of the bake. The shaded awning has a warmer local fill. Like the weather, this is an artistic choice. [Lighting checks](reports/lighting.json) · [Finishing tests](reports/finish.json)

**Landscape.** An independent stream creates secondary branches and root flares. Ground shading follows the trunks. Warped leaf sprays vary in size, density and angle, with a small transmission term for backlit leaves. Ground cover breaks up the slope. Path gravel blends with the turf on steep cuts. The existing stone positions and the direction of the current are preserved. Distant woodland still uses simplified silhouettes. Close inspection can reveal foliage planes.

**Interactive quality.** The normal setting reduces resolution during navigation, restoring detail when you stop. Pause environmental motion for a full-resolution still. High detail in motion is optional because it can make movement slower on older graphics hardware. The camera icon renders a separate PNG at up to 2560 × 1700 while preserving aspect ratio. A 1200 × 760 test produced 2560 × 1621. The free camera can cross solid surfaces. It is bounded above the terrain for inspection, without building collision or a first-person walking path.

## Verification

- The [Phase 5](reports/old.json) and [Phase 5B](reports/new.json) records have identical position, target, field of view and output size for all twelve views. The gallery provides another twelve images across four daylight conditions and three positions.
- In [Ewenny breeze](reports/new-cost.json), the renderer counted 194 draw calls, 3,486,655 triangles and 26 textures, compared with [194, 3,173,303 and 25](reports/old-cost.json) previously. The [offline viewer](reports/build.json) grew from 24.06 MB to 28.09 MB. These measurements describe scene complexity. GPU speed comparisons remain deferred.
- [Viewer and gallery](reports/controls.json) and [flight tests](reports/flight.json) use Edge with WebGL 2 and network requests blocked. They cover keyboard, drag, movement controls, return to orbit, reset, preset links, PNG export and fallback lighting. The narrow screen was simulated on desktop. Physical phone performance remains untested.
- One strict playback hash differed at frame 114 of the keep pass. Comparing the actual pixels found two channel readings off by one level out of 255 in a 1600 × 900 image. The [seek test](reports/replay.json) switches between six starting points, different lights and preview sizes. This one frame permits at most two such one-level changes. The other replay checks retain exact comparisons.
- [Crossing and banks](reports/site.json), [bridge landing](reports/landing.json), [enclosure](reports/enclosure.json), [current](reports/current.json), [reflections](reports/reflections.json), [gate](reports/route.json), [keep](reports/clearance.json) and [river path](reports/river-clearance.json) have dedicated checks. The directional current is independent of the wind.
- The [ungraded](review/finish/raw-alternate.webp) and [graded](review/finish/raw-normal.webp) crossing, [clear](review/finish/mist-alternate.webp) and [lit](review/finish/mist-normal.webp) passage, and [narrow](review/finish/soft-alternate.webp) and [wide](review/finish/soft-normal.webp) shadow filters isolate the finishing changes. The [single instant](review/finish/banner-fixed.webp) and [rolling average](review/finish/banner-rolling.webp) show why the live viewer uses spatial antialiasing.

## Rebuild and test

Use Node.js 22 with npm and Microsoft Edge with WebGL 2. Viewing the supplied files requires no development tools. Run the checksum check before changing files. Work in a copy to retain the supplied snapshot.

```powershell
node tools/check-snapshot.mjs
npm ci
node tools/banks.mjs
node tools/verify.mjs
node build.mjs --no-bake
node build.mjs
node tools/check-build.mjs
node tools/site-test.mjs
node tools/enclosure.mjs
node tools/landing.mjs
node tools/route.mjs
node tools/clearance.mjs
node tools/river-test.mjs
node tools/current-test.mjs
node tools/reflections.mjs
node tools/finish-test.mjs
node tools/finish-stills.mjs
node tools/day-compare.mjs
node tools/flight-test.mjs
node tools/replay-test.mjs
npm test
```

The normal build regenerates the relief texture. The old side of the gallery is already included. Only `node tools/day-compare.mjs --old` needs the adjacent `Ogmore-Three-Phase5/Ogmore.html`. The optional `node tools/maps.mjs` repeats the map size comparison.

For changes to traced geometry or lighting, regenerate the illumination before running the ordinary build. This runs a separate Blender background job using the exported Three.js geometry. Blender 5.3.1 was used for the included maps.

```powershell
New-Item -ItemType Directory -Force -Path work
node tools/export.mjs
blender --background --factory-startup -t 3 --python-exit-code 1 --python tools/cycles.py -- daylight 16 28 4
node tools/pack.mjs daylight
```
