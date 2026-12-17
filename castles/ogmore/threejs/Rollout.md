# Ogmore Castle | Phase 5C expanded

These notes describe the model and light bake inherited by 5C++. For the interactive viewer, see [performance results](Performance.md).

[South range update and current build instructions](South-range.md) · [Compare all 18 views](Review.html#riverfront) or [fly from the river front](Ogmore.html?fly=1#riverfront).

The comparison preserves the approved west wall study on the left. The expanded scene is on the right. The two sides use the same camera, field of view, daylight and image size. The offline bake is new, so the lighting can change slightly even on areas that already had detailed stonework.

## Suggested tour

1. Start with [the river front](Review.html#riverfront). Follow the formerly smooth curtain around the bend to the turret. The [stair slit](Review.html#stair) view shows how each course follows the radius.
2. Open [South curtain](Review.html#defences) and choose **Fly from here**. Slide sideways using A or D to see the depth of the openings. Look from the [wall walk](Review.html#curtain) to see the splayed openings on the ward side.
3. Compare the [hall](Review.html#hall), [lodging](Review.html#lodging) and [outer house](Review.html#outbuilding). The hall keeps its projecting dressed surrounds, the lodging keeps its timber upper storey and the outer house remains optional in **Details**.
4. At [Far reed bed](Review.html#shallows), look for the light on exposed soil between the grass and its reflection. Switch to [Castle bend](Review.html#bendbank) and [Ewenny breeze](Review.html#breeze) to follow the two banks past the crossing.

## Construction

The [course generator](src/courses.js) reuses the original west wall stone shapes, clipped corners and independent variation in bed depth. It develops the turret surface along an arc, fits sloping courses under the ditch wall copings and varies stone size between domestic walls and the defences. It leaves the cut voussoirs, ashlar portal, sills and shutters in place. The [full breakdown](reports/construction.json) groups 44,829 additional facing stones by structure. The west wall retains its 1,986 stones, bringing the total to 46,815 facing stones with 374,520 bevels. Existing dressed blocks are separate.

The [material](src/facing.js) projects weathering along the nearest of two wall axes. Stone darkens and picks up muted green near the local ground level. The renderer divides the facing into 37 spatial groups with shared vertex buffers. The camera can skip groups outside the view without replacing nearby edges with a flat material.

| Location | Open slits |
| --- | ---: |
| Keep lower storey | 7 |
| Stair turret | 9 |
| Curtain walls | 28 |
| Projecting towers | 2 |
| Gatehouse | 2 |
| Undercroft | 2 |
| Total | 50 |

The [keep checks](reports/study.json) cover the original splayed openings. The [additional checks](reports/openings.json) trace the centre, both sides, lintel and sill for the other 43. The stair openings follow radii through a 520 mm lining. The other new openings widen towards the inside. Slits that would intersect a projecting tower or a wall junction are omitted. The [shortened end merlon](Review.html#gate-return) keeps the south gate slit clear. The [display adjustment](src/gate-clearance.js) lowers this one cap and its supporting stones after looking up their diffuse light coordinates. Direct shadows and reflections use the final shape. The indirect light uses the taller proxy, so local shade at this one junction is approximate.

## Riverbanks

The [contour tracer](src/contour.js) follows the indexed terrain triangles just above the river plane. It orders the intersections along each bank with water consistently on the left. The [bank generator](src/shore.js) sweeps damp soil, an uneven grass lip, fine roots and blades along these curves. Eroded sections alternate with gravel and low turf. The shortest spacing near the crossing is about 5 cm. Beyond 155 m from the crossing area the generator retains the soil and turf profile with coarser spacing and omits individual blades. It leaves the two stepping-stone landings clear.

See [waterline orientation](reports/contours.json), [runtime counts](reports/visible.json), [stepping stone positions and bank clearance](reports/site.json), [bridge contact](reports/landing.json) and [enclosure checks](reports/enclosure.json). The terrain survey, water plane, bridge, wooden enclosure and 41 stepping stones are preserved.

## Evidence and limitations

The [Cadw record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en) and [architectural account](https://medievalheritage.eu/en/main-page/heritage/wales/ogmore-castle/) provide the site context. The same [first](https://medievalheritage.eu/wp-content/uploads/2018/05/Ogmore-78.jpg) and [second](https://medievalheritage.eu/wp-content/uploads/2018/05/Ogmore-79.jpg) photographs of the surviving keep informed the original trial. The grass over exposed soil draws on the [crossing view on page 26 of Castles of South Wales](https://drtomsbooks.com/wp-content/uploads/2020/06/castles-wales-south-2020.pdf#page=26). The photographs remain external references. Only the original [patch measurements](reports/stone-reference.json) are included.

This is a visual reconstruction of a maintained castle around 1280. The amount of exposed limestone, mortar, precise slit forms, crenellations, vegetation and river profile are interpretations. The scene keeps the earlier speculative buildings. The free camera still passes through solids. Buildings are intended for exterior inspection and their interiors are incomplete. The separate vegetation overhaul, first-person walking and film remain deferred.

## Light, image quality and running cost

The [indirect light bake](reports/lighting.json) used Blender Cycles on the exported Three.js scene, 28 samples and four bounces. A 3,072 by 6,272 sky map and three half-resolution directional maps supply illumination for 90,818 mapped faces and 47 six-direction probes. Direct lighting, movement and water reflections remain live. The panorama shader corrects the longitude discontinuity that previously drew a bright line in the sky above the far reed bed.

The [before](reports/old.json) and [after](reports/new.json) camera records match. The [coverage check](reports/coverage.json) compares rendered pixels and the counts in the exported, displayed and light-mapped geometry. On the [stair sample](reports/stone-test.json), afternoon median RGB changed from 125, 117, 103 to 128, 117, 102. The contrast measure fell from 0.654 to 0.496 as individual stones replaced the earlier high-contrast texture. The original west wall sample used a different crop. These readings describe the displayed images in their respective lighting.

| River front capture | 5C trial | 5C expanded |
| --- | ---: | ---: |
| Draw calls | 179 | 277 |
| Triangles across passes | 3,678,055 | 7,419,571 |
| Textures allocated | 27 | 27 |
| Offline viewer, decimal MB | 28.66 | 39.84 |

These are [trial](reports/old-cost.json) and [expanded](reports/new-cost.json) frame counts including additional passes. Movement may be slower on integrated graphics. Leave **High detail in motion** off for the lighter setting and pause for the full still. No frame-rate benchmark was performed.

The [viewer tests](reports/controls.json) check 108 comparison states across desktop and simulated narrow-screen layouts and 24 daylight images. The [flight checks](reports/flight.json) include movement, drag, reset, state changes and PNG export. The [lighting fallback check](reports/build.json) uses a deliberately changed source in an isolated copy. Playback and camera tests cover the [gate](reports/route.json), [keep](reports/clearance.json), [river](reports/river-clearance.json), [seek repeatability](reports/replay.json), [current](reports/current.json), [reflections](reports/reflections.json) and [finishing effects](reports/finish.json). Microsoft Edge ran with network requests blocked. A physical phone has not been tested.

## Rebuild and test

Use Node.js 22 with npm and Microsoft Edge with WebGL 2. Viewing the supplied files requires no development tools. Run the checksum check before changing files. Work in a copy to retain the supplied snapshot.

```powershell
node tools/check-snapshot.mjs
npm ci
New-Item -ItemType Directory -Force -Path work
node tools/export.mjs
node tools/banks.mjs
node tools/verify.mjs
node build.mjs --no-bake
node build.mjs
node tools/check-build.mjs
node tools/study-test.mjs
node tools/openings.mjs
node tools/bank-test.mjs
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
node tools/compare-stone.mjs
node tools/coverage.mjs
node tools/flight-test.mjs
node tools/replay-test.mjs
npm test
```

The optional reference check uses `node tools/swatch.mjs --reference <path-to-78.jpg> <path-to-79.jpg>`.

The normal build regenerates the relief texture. The old side of the gallery is already included. To regenerate the left side, `node tools/day-compare.mjs --old` needs the adjacent `Ogmore-Three-Phase5C/Ogmore.html`. The optional `node tools/maps.mjs` repeats the map size comparison.

For changes to traced geometry or lighting, regenerate the illumination before running the ordinary build. This runs a separate Blender background job using the exported Three.js geometry. Blender 5.3.1 was used for the included maps.

```powershell
New-Item -ItemType Directory -Force -Path work
node tools/export.mjs
blender --background --factory-startup -t 5 --python-exit-code 1 --python tools/cycles.py -- stone 16 28 4
node tools/pack.mjs stone
```
