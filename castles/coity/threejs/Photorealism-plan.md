# Coity Castle photorealism plan

**18 December 2026** · Passes 4–10 are archived below. Continue with the [current visual assessment and plan for Passes 11–16](Visual-plan.md), starting with both sides of the north-east gate.

Proposed **2026-12-17**

Aim for the still and interactive image quality of Ogmore Phase 5C++ while depicting Coity as a maintained castle around **1500**. Coity’s ditch, two wards, gate approaches and domestic range give the reconstruction its own setting. The primary deliverable is the existing standalone Three.js viewer, with a small gallery of fixed comparison views.

## Starting point

- **Coity third pass** has measured working envelopes, coursed facing on selected façades, slate laps, articulated keep vaults and three live light settings. The close-ups show where detailed facing meets simpler wall surfaces. The aerial view still reads as relatively uniform turf with stylised tree crowns. The vault uses a local inspection light. The committed standalone viewer is **2.2 MB**. [Coity third pass](https://github.com/smcqueen2/beyond-the-ruins/commit/170fd6984a8fedacdca43ea3d0e87c8eeab2fb05) · [Live verification run](https://github.com/smcqueen2/beyond-the-ruins/actions/runs/50106664714) · [Coity evidence](../evidence/README.md)
- **Ogmore Phase 5C++** gives the quality reference for masonry relief on straight and curved walls, true openings, bounced light, roots and ground contact, and clear detail both at rest and during motion. Its standalone viewer is **39.9 MB**. Use its documented stills, camera method and measured trade-offs as references. Set Coity’s download and rendering budgets from its own measurements. [Ogmore comparison gallery](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html) · [Construction and light bake](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Rollout.md) · [Performance results](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Performance.md)

Use the north-east gate, its passage and the adjoining ditch as the first area to bring to finished quality. It offers photographed masonry, a measured entrance, timber and soil at close range, and a natural transition from daylight into shade. Use the west approach through the middle gate and the keep as the main route for checking that the same standard carries across the castle.

## Fixed review views

Save the Coity third-pass camera position, target, lens, exposure, light preset, roof selection, evidence layers and output size for each view. Use the same settings for before-and-after captures. Add a short sideways move at the north-east gateway and record the existing full west approach. Freeze vegetation motion and other timed effects for still comparisons.

| Coity view | What it needs to show | Ogmore reference |
| --- | --- | --- |
| [Church-facing gate](Coity.html#northeast), [portal](Coity.html#portal) and a reverse passage view | Sandstone, mortar, deep jambs, bridge contact and the light falloff through the arch | [Gate junction](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html#gate-return) |
| [West gate](Coity.html#west), [middle gate](Coity.html#middle) and [keep](Coity.html#keep) | Continuous wall courses at corners and between buildings, believable thresholds, and clear openings during the approach | [South curtain](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html#defences) · [Stair turret](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html#stair) |
| [Keep undercroft](Coity.html#vault) and [upper vault](Coity.html#upper-vault) | Readable rib profiles and piers, with plausible light from openings and the route behind the camera | [Ogmore lighting review](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Performance.md#offline-illumination-experiment) |
| [Inner ward](Coity.html#inner), [south gate](Coity.html#south) and [chapel](Coity.html#chapel) | Distinct domestic and defensive surfaces, convincing roof edges, and clearly recorded roof alternatives | [Hall](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html#hall) · [Curtain](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html#curtain) |
| [Both wards from above](Coity.html#overview) | A continuous landscape at castle scale, with clear paths, rooted vegetation and a readable ditch profile | [Castle bend](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html#bendbank) · [Aerial still](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/review/aerial-new.webp) |

## Iterations

### Pass 4 · Capture the baseline and check the survey

**2026-12-17** · The archive, fixed stills, two camera moves, hardware desktop timings and survey check are recorded. Physical-phone timing is still open. [Baseline gallery](Review.html) · [Desktop measurement and reproduction](review/pass-4/README.md) · [Survey check and gate reference sheet](../evidence/pass-4-north-east-gate.md)

- Archive the third-pass viewer and matched captures. Start a small comparison gallery. Record viewer size, time to first render, graphics adapter, internal canvas resolution, draw calls and frame times on the west approach and at the north-east gate. Include an actual phone and a desktop running with hardware acceleration.
- Check the Royal Commission plan and sections against the existing Cadw and LiDAR registration. Prioritise the north-east gate, the keep and middle-gate junction, and the approach thresholds. Record discrepancies and confidence per feature. Use published photographs for relative levels and stone character. Seek original sheets or permission-cleared survey data where a discrepancy affects a silhouette or crossing.
- Assemble the north-east gate reference sheet with scale anchors, image viewpoints and rights. Keep the existing documented, inferred and speculative classifications and the chapel alternatives visible in reviews. [Coity terrain and registration](../evidence/README.md#terrain-and-plan-registration)

**Review checkpoint** — a repeatable set of captures and a short list of modelling decisions for the gate study. Proceed using the current working registration where the evidence is sufficient. Carry unresolved dimensions forward explicitly.

### Pass 5 · Finish the north-east gate sample

**2026-12-17** · The sample is ready for review in the local viewer. It includes a recessed outer portal, stone-lined passage, modelled sill and timber crossing, and tapered curtain facing. [Matched stills and motion](Review.html#gate-study) · [Gate dimensions, interpretations and measurements](review/pass-5/README.md)

- Work on the entrance, passage, a short curtain return and the first few metres of the timber crossing. Refine the true splay and depth of the openings, arch voussoirs, quoin returns, corbels, mortar setbacks, and the junction of threshold, sill and deck.
- Build a Coity sandstone palette from the documented rubble and ashlar and the grey and reddish beds visible in site photographs. Give mortar, dressed stone, timber and iron separate colour, roughness and relief. Use explicit geometry where it affects the silhouette or close shadows. Address repeated courses, exaggerated mortar contrast and the boundary between detailed and simpler walls.
- Review a plain geometry render, diffuse daylight and raking sun at matched settings. Then orbit sideways across the reveal and travel into the passage. Keep reconstructed timber fittings highlighted as inferred. [North-east gate survey and photographs](../evidence/README.md#second-3d-pass--2026-12-17) · [Ogmore’s facing study](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Rollout.md#construction)

**Review checkpoint** — the arch has credible thickness and contact, materials remain distinct in diffuse light, and the detailed return blends into the adjoining curtain. Approve this small sample before repeating its materials across other buildings.

### Pass 6 · Prove bounced light in the same sample

**2026-12-17** · The Daylight pilot is available as an optional comparison in the local viewer. The atlas covers the passage, sills and first part of the deck. Live lighting remains the default. [Matched lighting views](Review.html#lighting-study) · [Bake, fallback and timing results](review/pass-6/README.md)

- Hold the approved gate geometry, materials, lens, sun and exposure fixed. Compare the current live lighting with a pilot Blender Cycles bake of indirect skylight and bounce. Include enough of the adjoining curtain, ground and crossing to produce credible contact and reflected light. Start with the default daylight preset.
- Reuse Ogmore’s exporter and bake workflow where practical. Assign stable surface IDs before batching, keep material UVs and padded lightmap UVs separate, and record chart mappings, source hashes and bake settings. Keep direct sunlight and shadows live in Three.js. Use matching baked data for a preset and live lighting when the bake is absent, stale or incompatible with the selected layer visibility.
- Compare the shaded portal and reverse passage with and without the bake. Check for leaks at jambs, visible atlas seams, flattened contrast, and shadows left behind by hidden structures. Record bake time, atlas size and interactive cost. [Ogmore exporter](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/tools/export.mjs) · [Cycles baker](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/tools/cycles.py) · [Ogmore lighting trial](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Cinematic-plan.md#1b-prove-the-lighting-on-the-unchanged-gatehouse--lighting-trial-complete)

**Review checkpoint** — the eye adjusts convincingly from daylight to the passage and shadowed surfaces retain material detail. Verify that the offline viewer still opens with the live fallback. Approve the bake method before investing in scene-wide atlases.

### Pass 7 · Extend the architecture along the route

**2026-12-17** · All three architecture iterations are ready for review in the local viewer. The captured 22-second route, vault interiors, chapel alternatives and evidence overlay are in the gallery. The gate daylight bake was refreshed against the revised surroundings. [Architecture comparison](Review.html#architecture-study) · [Capture settings and performance](review/pass-7/README.md) · [Evidence and interpretations](../evidence/pass-7-architecture.md)

- **Iteration 1** applies the approved detail to the west gate, middle gate, keep and annexe. Refine junctions, plinths and copings, use real aperture returns where they will be seen, and vary block size and mortar across repairs. Work through the existing west approach in order.
- **Iteration 2** covers the hall, chapel, garderobe, south gate, barn and the remaining visible curtain. Develop courses around curved and battered surfaces. Finish roof abutments, eaves, slates and ridge caps. Keep the chapel options and show where appearance depends on reconstructed upper masonry or roofing.
- **Iteration 3** brings the two keep vault views up to the exterior standard. Preserve the distinction between heavy plain ribs and chamfered ribs. Use plausible light from the visible openings and allow restrained inspection lighting as a viewer option.
- Reuse a small common material library. Vary stone and workmanship according to location and phase evidence. Keep finer geometry for the silhouettes, architectural cuts and surfaces seen from nearby cameras.

**Review checkpoint** — the full west approach holds up from the outer gate to the inner ward. The two wards use a coherent palette, corners have credible joins, and the roof selector and evidence highlighting still work. Recheck clearance through both gates and depth through the principal openings.

### Pass 8 · Give the buildings a convincing landscape

**2026-12-17** · Added finer terrain triangles at the approaches, connected worn tracks and local paving treatments, and replaced the placeholder crowns with layered vegetation. [Matched west gate, wards and ditch views](Review.html#release-review) · [Landscape evidence and interpretations](../evidence/pass-8-10-landscape-and-light.md)

- Start with a short strip of ditch, bank, path and bridge contact at the north-east gate. Use the modern LiDAR for the surviving landform. Put finer terrain near the approaches and around footings. Label the reconstructed ditch profiles, surfaces and crossing levels separately.
- Extend the approved ground treatment to the western approaches, outer ward, inner ward and southern bridge. Add compacted earth, local paving and gravel, turf edges and changes in grass height where the route or terrain supports them. Blend shade and dampness around wall bases and hollows.
- Replace the round placeholder tree crowns in the agreed views with layered, branched vegetation. Cluster grass and shrubs by terrain, drainage and footfall. Use simpler foliage and stronger atmospheric separation towards the horizon. Ground small features at their actual surface height.

**Review checkpoint** — a low approach view and the aerial overview both read as the same site. Look for floating roots, visible terrain tiles, hard foliage transitions and gaps under walls or bridge supports. Verify the walk surface and camera clearance with the final terrain.

### Pass 9 · Unify light, weather and signs of use

**2026-12-17** · Added compatible baked daylight across the ward and ditch, matched the sky to the light presets, and made the inferred barn supplies and breeze optional. [Live and baked comparison](Review.html#release-light) · [Motion reviews](Review.html#release-motion)

- Extend the gate bake to the approved architecture and ground in groups, with source dependencies for nearby shadow and bounce contributors. Match the default sky to the sun through the whole scene. Compare sunny and diffuse conditions with fixed exposure. Keep the current Raking sun preset useful for inspecting stone relief.
- Use a restrained damp-weather treatment appropriate to Coity’s slopes and shaded ditches. Test distance haze and contact at transitions between stone, earth and timber. Review a clean exposure before applying a final grade.
- Add only a few readable signs of a working castle where the evidence and view support them. A worn approach to the barn or a small cluster of materials beside a doorway can indicate use. Keep conjectural props switchable. Evaluate restrained wind in leaves and grass with a locked shot and a moving camera.

**Review checkpoint** — the light and palette are coherent from both sides of the gate, from the wards into the vaults, and in the aerial view. A roof or uncertain-layer change clears the associated shadows. The final grade preserves detail in both shade and sun.

### Pass 10 · Verify interactive quality and release the viewer

**2026-12-17** · Packaged the standalone viewer and comparison gallery. Repeated the fixed cameras and route timings on the M4 Pro and checked a simulated touch viewport. Physical-handset performance remains open. [Build, measurements and playback](review/release/README.md)

- Measure the same camera moves on the Pass 4 devices. Record median and 95th-percentile frame time, internal resolution, first render, download size and visible draw work. Aim for **33 ms or less at the 95th percentile on the desktop** and **50 ms or less on the phone** in the default travel setting. Confirm these provisional targets and the test devices at baseline review.
- Introduce spatial batching, visibility culling, distant detail levels, compressed maps and adaptive resolution where profiling identifies a bottleneck. Preserve full-quality stills on pause. Trial additional anti-aliasing only where motion shows objectionable shimmer and check it for trails. [Ogmore motion measurements and trade-offs](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Performance.md)
- Package the standalone viewer and comparison gallery. Verify the full west approach, camera presets, lighting, both chapel roofs, evidence layers and controls on desktop and touch. Test offline and from a Pages-style subpath. Record final build hashes, credits, bake settings, coverage and unresolved evidence. Verify the live catalogue link after the Pages release.

**Release checkpoint** — review the gate close-up, full west approach, keep vaults, inner ward and aerial. The final pass should sustain believable materials, construction depth, light and grounded scenery across these views in stills and motion. Use Ogmore’s equivalent views to judge the visual standard and Coity’s matched captures to diagnose regressions.

## First review package

Start with the published third-pass capture, a plain-geometry gate view, a finished gate candidate under diffuse and raking light, and a short sideways move through the entrance. Add the inverse view back to the bridge, the photo and survey references, and the first file-size and frame-time comparison. The first decision is whether Coity’s north-east gate holds up close enough to justify carrying the same treatment across the two wards.
