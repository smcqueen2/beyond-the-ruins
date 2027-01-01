# Reconstructing a ruin to the Ogmore standard

**Start with one piece of wall that includes an opening, a return and the ground.** Get it right in open shade, grazing sun and a sideways move. Use that result to decide what to repeat. A beautiful aerial can hide a sealed arrow slit, a floating threshold or a wall made of identical blocks.

[Current Coity and Newcastle assignments](studies.md) · [Copyable task and review record](brief.md) · [Evidence and contribution rules](../../CONTRIBUTING.md) · [Material kit](../../tools/realism/)

For a whole collection, follow the [repeatable visual checks](catalogue-review.md). The [first catalogue review](../review/catalogue/README.md) compares each entrance and guided route with Ogmore.

This guide follows the public Ogmore **Three.js south range** source at `2badb4b`. Its metric model drives both the browser and the offline lighting export. The [Blender film](../../castles/ogmore/README.md) is a separate production with its own scripts, cameras and packed master. You can reproduce the interactive workflow without the film archive. Open local HTML from a checkout in a WebGL 2 browser. GitHub displays source for HTML links.

## 1 · Establish what the scene can claim

1. Choose a date or date range. List which phases can coexist. Give each visible feature an ID shared by the evidence notes, plan, mesh group and tests. Split footprint, height, opening, finish and use into separate claims. A surviving sill does little to establish the lost roof above it.
2. Put source, date, page or figure, measured control, interpretation, confidence and unresolved alternatives in `castles/<id>/evidence/README.md`. Use the catalogue levels `documented`, `inferred` and `speculative`. Cite the first two. Identify AI-assisted decisions. Preserve a way to hide uncertain additions. Never upgrade a claim because a render looks convincing.
3. Record scale, rotation, origin, north, height datum and units in `threejs/src/Layout.json`. Keep survey points in metres east, north, elevation. Ogmore's [frame conversion](../../castles/ogmore/threejs/src/model.js) maps those local offsets to Three `(east, elevation, -north)`. Check a known distance and a third independent control away from the registration line. Record residuals, disagreements and any provisional fit. Do not distort the plan to make an uncalibrated photograph line up.
4. Fit the terrain first. Keep the original elevation crop, interpolation method, source licence and a separate list of local adjustments. Sample the same terrain triangles for contacts and planting. Modern LiDAR includes later works. Draw current ground and conjectural medieval approaches separately where they differ.
5. Inventory image rights before adding files. Record author, original link, licence and transforms, including generated derivatives. A reference photograph can inform measurements without being bundled. Reuse [credited maps](../../castles/ogmore/threejs/assets/credits.json) where appropriate. See [Ogmore's evidence](../../castles/ogmore/evidence/README.md) and [Coity's records](../../castles/coity/evidence/README.md).

**First review** — submit a labelled plan, a plain untextured model with a metre scale and human eye position, and the unresolved dimensions. Stop extending the model if a disputed registration changes an entrance or building relationship.

## 2 · Freeze the test before the finish

Keep the original viewer and hash. Capture camera eye, target or quaternion, vertical field of view, clipping planes, viewport, drawing buffer, device pixel ratio, exposure, light, layers, animation time and seeds. Freeze wind and water for stills. Use independent seeds for construction, rocks, plants and dressing as in [rig.json](../../castles/ogmore/threejs/src/rig.json). Repeat a baseline capture before judging small differences.

| Camera to save at every site | Ogmore example | Look for |
| --- | --- | --- |
| Oblique wall with a real opening | [Stair before](../../castles/ogmore/threejs/review/stair-old.webp) and [after](../../castles/ogmore/threejs/review/stair-new.webp) | Course curvature, edge wear, real depth through the cut |
| Return at eye level | [Gate return](../../castles/ogmore/threejs/review/gate-return-new.webp) | Quoins, mortar depth, a visible change of plane |
| Exterior looking through a passage, then back out | [Entrance](../../castles/ogmore/threejs/review/entrance-new.webp) | Threshold, underside, legible shade and yard beyond |
| Long wall touching ground | [South curtain](../../castles/ogmore/threejs/review/defences-new.webp) | Wall base following slope, varied bedding, no floating vegetation |
| Low view along the bank or ditch | [Castle bend](../../castles/ogmore/threejs/review/bendbank-new.webp) | Soil thickness, fine silhouettes, roots and contact |
| Whole site from above | [Aerial](../../castles/ogmore/threejs/review/aerial-new.webp) | Historic plan, routes, tree groups, terrain at several scales |

Use the closest equivalent where a feature is absent. Never add a river, building or vegetation type just to match a reference. Compare the **same site** before and after under identical conditions. The Ogmore images are visual examples across sites. Their brightness and stone colours are specific to those views.

## 3 · Build one convincing sample

**Shape first.** Construct the load-bearing wall and inner reveal from the same section. Include the soffit, sill, threshold, arch thickness and a splay only where appropriate. Cut the hole through both faces. Subtract its outline from the facing courses too. Split courses at sill, springing and head heights, then intersect each proposed block with the solid span at its top and bottom. Follow a curved wall by distance along its arc. Clip the final course to sloping copings.

**Expose construction.** Use a continuous mortar backing and individually shaped visible faces. Vary course height, block width, setback, corner cuts and bevel independently within bounds derived from the site. Stagger joints and keep a common bed where the evidence shows one. Extend the bevel sides back into the bed. Keep dressed stones, voussoirs, quoins and exposed broken core distinct. Test against smooth untextured clay at grazing incidence. If the opening or the shadow line vanishes in clay, repair the mesh first.

- Study [Ogmore courses](../../castles/ogmore/threejs/src/courses.js), [dressed work](../../castles/ogmore/threejs/src/masonry.js) and [opening rays](../../castles/ogmore/threejs/tools/openings.mjs). The west-wall pilot had 1,986 stones. The [expanded 5C scene](../../castles/ogmore/threejs/Rollout.md) had 46,815. The [south range count](../../castles/ogmore/threejs/reports/coverage.json) is 48,972 with 50 open slits. Counts describe coverage, never a quota.
- For a simpler implementation see [Newcastle's courses](../../castles/newcastle/threejs/src/facing.js) and [Coity's polygon cuts](../../castles/coity/threejs/src/facing.js). Newcastle's `gateRubble` uses 96–237 mm beds, 11 mm gaps and 7–27 mm relief. These are modelling choices for one style. Derive your own ranges and document them.
- Cast a ray through the centre and rays that should strike each side. Check both directions, nearby dressings, the roof and adjacent buildings. Walk the proposed route at eye height with a margin on either side. Inspect threshold cross-sections and sample the underside of a battered wall along its length. Save the hit positions and exceptions.

**Separate three scales of material response.**

| Scale | Where it belongs | Common failure and repair |
| --- | --- | --- |
| Silhouette and joints | Geometry, bevel normals and mortar bed | A wall image across individual stones draws a second set of joints. Use joint-free grain on the blocks. |
| Individual face | Seeded mineral colour, chip variation, UV offsets, fine bump or normal | Identical grey blocks look manufactured. Sample several stones in comparable light. Keep tool-cut work quieter than rubble. |
| Whole wall | Continuous bedding, irregular lime, runoff, roughness and damp above local grade | Per-block noise looks like confetti. Project across blocks, break repetition across returns and measure height relative to terrain. Keep runoff tied to plausible water sources. |

See [Ogmore's finish](../../castles/ogmore/threejs/src/facing.js) and [linear colour parameters](../../castles/ogmore/threejs/src/stone.json). Its 40-vertex stone layout, two projection bearings and elevation assumptions are specific to Ogmore. The [portable trial](studies.md#use-the-material-kit) works with variable vertex counts. Use sRGB for colour images, non-colour sampling for normals, numeric masks and light data. Check normal orientation in side light. Leave metalness at zero for stone. Keep lighting out of the colour texture.

**Measure without chasing a score.** Sample comparable dry, damp and dressed areas away from sky, openings and deep cast shadows. Record the pixel box, image hash, RGB medians and 10th/50th/90th percentile display luma. Ogmore's [swatch tool](../../castles/ogmore/threejs/tools/swatch.mjs) reports contrast as `(p90 − p10) / p50`. Avoid near-black denominators. The [matched stair crop](../../castles/ogmore/threejs/reports/stone-test.json) became *less* contrasty as the geometry improved. A photograph with unknown exposure cannot set absolute albedo.

## 4 · Integrate the building into the site

- Model the nearby roof edge, ridge, overlapping courses, projecting sill, shutter thickness, fixings and deep reveals where the camera resolves them. Check water shedding, support and contact from below. Add conjectural wear, contents and signs of use as removable groups. Keep interiors honest about their extent.
- At the wall toe, use distance to actual footings, slope, wear and drainage to blend turf, grit, exposed earth and damp. Break up a path with grains at foot scale and pasture at field scale. Project two rotated samples at different sizes. Fade fine gravel before it shimmers in aerial views. [Ogmore ground](../../castles/ogmore/threejs/src/land.js)
- Plant in irregular groups with gaps, varied crown heights and some understory. Exclude thresholds, foundations, paths and water. Sink roots into the final surface. Add sparse tufts at transitions with wind weights zero at the root. Inspect sideways and from above. [Habitat](../../castles/ogmore/threejs/src/habitat.js) · [bank cross-sections](../../castles/ogmore/threejs/src/shore.js)
- Where water is justified, establish the water level and crossing clearance separately. Meet the water plane with real banks, exposed soil, reflection and vegetation. Keep the same sun and atmospheric direction in the reflected sky. Label guessed levels.

## 5 · Light the same geometry twice

First establish live direct sun, live shadows and a diffuse sky. Match the panorama's bright region to the sun, soften the horizon with distance and keep highlights and shaded reveals readable in one exposure. Test low side light and overcast. [Sky and atmosphere](../../castles/ogmore/threejs/src/daylight.js) · [four light presets](../../castles/ogmore/threejs/src/rig.json)

Then use Cycles for indirect light where occlusion matters. **A chart** is a patch of the lighting texture assigned to a surface. **A probe** samples illumination at a point for nearby objects without individual charts.

1. [Export](../../castles/ogmore/threejs/tools/export.mjs) the generated triangles, stable receiver IDs, transforms, approximate diffuse reflectance, lights and occluders. Include adjacent buildings, soffits and ground even in a small test. Keep animated objects out of static contact shadows.
2. Give the portal, underside and sill more resolution than remote surfaces. Pad and validate each chart. Ogmore aligns charts to even texels and reserves four texels of padding at full size, two at half size. Reject overlaps, missing receivers and impossible extents.
3. In [cycles.py](../../castles/ogmore/threejs/tools/cycles.py), sun energy goes to zero for direct and indirect diffuse skylight. Then the world goes dark and each directional sun contributes **indirect only** at half resolution. Three.js supplies direct sun and live shadows. This separation avoids doubling the key light.
4. [Pack](../../castles/ogmore/threejs/tools/pack.mjs) the linear energy and probes. Decode in [hybrid.js](../../castles/ogmore/threejs/src/hybrid.js). Replace the corresponding live fill on mapped surfaces. Keep the material response, sky and reflections consistent. Compare with live fill from the exact same camera.
5. Hash geometry, lights, material assumptions, chart layout, bake code and output images. Verify at build and load. Missing, altered or incompatible maps should fall back visibly to live light. Removing a roof must also remove its baked shadow. A changed average wall colour can affect bounce even if the mesh is identical.
6. Test a small selection at increasing sample counts before spending a full bake. [Ogmore's study](../../castles/ogmore/threejs/reports/light-study.json) compares 28 and 96 samples to a 256-sample reference for indirect skylight only. The [south range build](../../castles/ogmore/threejs/South-range.md) used 48 samples and four diffuse bounces on its new pass. The [combined map](../../castles/ogmore/threejs/reports/lighting.json) is 3072 × 7328 with 98,018 charts and 47 probes. A small site can start with only a doorway.

Use the linked site-specific bake instructions in a separate build copy. Ogmore's selective `south` command depends on an exact previous scene. Use the documented `complete` route for a standalone Ogmore trace. A different ruin needs its own receiver selection, colour table, chart bounds and coordinate adapter.

## 6 · Expand, test and hand over

Extend one route first, then the ward, then the horizon. Recheck the original sample on each change. Batch by material and spatial cell while retaining whole blocks and per-feature visibility. Cull distant detail and hidden reflections before reducing resolution. Keep a stable lens and drawing size during a move. Check settled frames at full quality. Measure cost with the same camera and buffer. [Ogmore performance notes](../../castles/ogmore/threejs/Performance.md)

| Check | Evidence to return | Reason to revise |
| --- | --- | --- |
| History and scale | Phase list, controls, residuals, feature notes and licences | An unsupported addition appears certain or clashes with a documented feature |
| Geometry | Plain model, rays, route and contact checks | Filled slit, floating sill, buried tower, through-wall light or repeated geometry |
| Finish | Matched crops under two lights and an oblique traverse | Double joints, texture swimming, implausible stains, vanishing relief or obvious repetition |
| Lighting | Live/baked pairs, missing-map test and layer toggles | Black seams, halos, glowing interiors, baked ghosts or doubled sun |
| Motion | Locked shot and repeated walk/orbit, including stop and reversal | Camera shake, sudden scale change, foliage shimmer or stale shadows |
| Delivery | Clean rebuild, offline load, catalogue and staged subpath, keyboard, reduced motion and touch checks | External requests, missing credit, broken navigation or unusable small layout |

Report file size, first frame, browser, GPU, viewport and actual buffer, draw calls, submitted triangles, median and 95th-percentile frame interval over warmed repeats. The current projects use 33 ms desktop and 50 ms handset as review targets. Label emulation and untested hardware. An accelerated desktop in a phone-shaped viewport tells us about layout.

## 7 · Reproduce the reference checks

Start from the repository root.

```sh
node scripts/check-catalogue.mjs
cd castles/ogmore/threejs
node tools/check-snapshot.mjs
```

Run the snapshot check on the supplied Ogmore reference **before** rebuilding it. The catalogue check validates record structure. A reviewer must still read the sources and see the images. Use [the brief](brief.md) to pass the next model a small, reproducible task. Keep large generated viewers and experimental outputs in `_build/` until reviewed. Follow [CONTRIBUTING](../../CONTRIBUTING.md) for packaging and publication.

In a disposable copy of `castles/ogmore/threejs`, run the following from that directory. These commands regenerate reports and use the supplied bake without running Blender.

```sh
npm ci
node -e "require('node:fs').mkdirSync('work',{recursive:true})"
node tools/export.mjs
node tools/verify.mjs
node tools/study-test.mjs
node tools/openings.mjs
node tools/south-geometry.mjs
```

At `2badb4b` the export produced 528,178 polygon records. The geometry hash matched the lighting manifest, with 98,018 charts and 47 probes. The separate keep test covers seven slits. The opening test covers 43 more. The south-range test also checks doors, thresholds, five windows and orphan charts. In the local reproduction all five generated JSON reports matched the supplied files byte for byte. These numbers test this reference only. New sites need a list of expected openings and controls derived from their own plans.

### Optional Blender comparison

For the separate film workflow, follow [Ogmore's offline rebuild](../../castles/ogmore/README.md#rebuild-offline) in an empty output directory. Compare [environment.py](../../castles/ogmore/source/environment.py) and [atmosphere.py](../../castles/ogmore/source/atmosphere.py) for worn edges, planting, wind, haze and water. Use the [master settings](../../castles/ogmore/source/quality.py) as a reference for individual frames. They use Cycles, adaptive 8–32 samples, five maximum bounces, OpenImageDenoise with albedo and normals, 16-bit RGB and a 0.28-frame shutter. These settings describe the film, separate from the browser light bake.

Frame 529 is the matched bridge shot. The browser [rig](../../castles/ogmore/threejs/src/rig.json) records a 25.8 mm lens, 36 mm sensor width, 1920 × 960 frame and the original camera transform. With horizontal sensor fit, convert to vertical field of view with `2 × atan(sensorWidth / (2 × focalLength × aspect))` and convert radians to degrees for Three.js. Compare projected corners, silhouette, light direction and contact shadows at that frame. Only the first frame of the lateral browser study matches that camera. The browser uses ACES filmic tone mapping, so check colour management before attributing a brightness difference to the material.
