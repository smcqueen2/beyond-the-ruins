# Newcastle Castle photorealism plan

Proposed 2026-12-17 · Passes 5–11

Bring the interactive c. 1190 reconstruction up to the visual standard of **Ogmore Phase 5C++**. Review the Norman portal at arm’s length, the approach through the gate into the ward, and the whole enclosure on Newcastle Hill. The deliverables are the standalone browser viewer and a gallery of matched stills and short motion comparisons.

Newcastle’s fourth pass has a surveyed working layout, bevelled stone courses, two daylight presets and switchable masonry and foundation layers. The main gaps visible in the current renders are the regularity of the blocks and deep joints at the gate, flat light in the passage, and the uniform turf and faceted trees at castle scale. Ogmore’s reference views show uneven bedding, coherent masonry around openings, light reflected into shade and terrain detail that holds up during travel. The local viewers weigh 2.73 MB and 39.85 MB respectively. Use Newcastle’s own measurements to set a download and rendering budget. [Newcastle fourth pass](Newcastle.html) · [Ogmore gallery](../../ogmore/threejs/Review.html) · [Ogmore construction and lighting](../../ogmore/threejs/Rollout.md) · [Ogmore motion results](../../ogmore/threejs/Performance.md)

## Review views

For each Newcastle view, record the camera position, target, field of view, output size, daylight, exposure and layer state. Match these settings for before-and-after captures. Keep one repeatable clip of the full south-gate walk and one sideways move at the portal and batter. Use Ogmore’s views to judge image quality and Newcastle’s survey and photographs to judge the fabric.

| Newcastle view | What to inspect | Ogmore reference |
| --- | --- | --- |
| [South front](Newcastle.html#south), [South gateway](Newcastle.html#gateway), plus a reverse view from the passage | Sutton stone against wall rubble, carved profiles, depth of the portal, threshold contact and reflected light | [Gate return](../../ogmore/threejs/Review.html#gate-return) |
| [West tower](Newcastle.html#west) and [west curtain from the ward](Newcastle.html#west-ward) | Splayed slit, reveal shadows, dressed corners and tower-to-curtain joints | [Stair slit](../../ogmore/threejs/Review.html#stair) · [South curtain](../../ogmore/threejs/Review.html#defences) |
| [North curtain](Newcastle.html#north) and [east bluff](Newcastle.html#bluff), with both masonry states | Wall thickness and skyline, masonry meeting the bluff, and the exposed east rubble core | [South curtain](../../ogmore/threejs/Review.html#defences) · [Castle bend](../../ogmore/threejs/Review.html#bendbank) for ground contact |
| [Ward](Newcastle.html#ward), [foundations](Newcastle.html#foundations) and [overview](Newcastle.html#overview) | Paths and scale, phases of the courtyard traces, vegetation and the hilltop silhouette | [Aerial still](../../ogmore/threejs/review/aerial-new.webp) |

## Iterations

### Pass 5 · Capture the baseline and check the gateway survey

- Archive the fourth-pass viewer with its build hash and capture settings. Record cold time to first visible frame, file size, canvas resolution, draw calls, triangles and median and 95th-percentile frame time on the gate walk and east-bluff orbit. Test a named hardware-accelerated desktop and a physical phone, recording device, browser and viewport. Repeat the routes after a warm-up at each later checkpoint.
- Make a gateway reference sheet with the exterior and ward faces, surveyed section and a few scale anchors. Recheck the working 2.36 m clear span, shallow segmental head, the outer carved arch, and the adjoining tower batter. Record the threshold and medieval approach grade as working interpretations. Use the present-day steps and door for comparison with the photographs. [South gateway survey and interpretation](../evidence/README.md#second-pass-south-gateway-and-tower)

**Review** — repeatable captures and timings, and a reference sheet precise enough to finish one small area. Keep the existing registration wherever the evidence supports it.

**2026-12-17** · The fourth-pass archive, fixed views, desktop timings and gateway survey check are recorded. The mobile viewport was run on the desktop GPU. The physical phone comparison remains open. [Pass 5 baseline](review/pass5/README.md) · [South gateway reference sheet](../evidence/south-gateway-reference.md)

### Pass 6 · Finish a south-gateway sample

- Limit the first sample to the south portal, its passage and rear face, the adjoining tower return, and the ground at the threshold. Refine the profiles of the moulding, shafts, voussoirs and pellet carving using the published survey and photographs. Improve the fit of jambs, voussoirs and corner stones. Vary the bed joints while preserving the surveyed clear opening.
- Build a Newcastle palette for pale Sutton stone dressings, wall rubble and mortar. Use reference crops for colour range, joint widths and surface scale. Use block geometry for silhouettes, openings and deep relief. Use colour, roughness and normal maps for granular detail. Vary course height and bed depth, and concentrate subtle dampness at the plinth. Record the sources and reuse terms for any new maps. [Ogmore facing method](../../ogmore/threejs/Rollout.md#construction)

**Review** — compare plain geometry and textured stills in **Overcast** and **Raking sun**, then move sideways through the reveal. The arch must read at both distances, the materials must stay distinct in diffuse light, and the detailed patch must join the tower return convincingly. Check passage clearance before extending the masonry treatment.

**2026-12-17** · The south gateway sample includes the worked portal, the bonded passage and ward head, the adjoining returns and the fitted threshold. The matched baseline, plain-geometry and textured views use the existing live daylight presets. [Pass 6 review](review/pass6/README.md)

### Pass 7 · Prove reflected light in the same sample

- Hold geometry, materials, camera, exposure and direct sunlight fixed. Compare Newcastle’s live fill with an indirect skylight and bounce bake in Blender Cycles. Include the ground and neighbouring walls that affect light entering the passage. Start with **Raking sun**. Keep direct light and moving shadows live in Three.js.
- Adapt Ogmore’s exporter and bake workflow. Use stable surface IDs, separate padded lightmap UVs and recorded source hashes. Measure bake time, atlas weight and browser cost. Test the live-light fallback when the lighting preset or visible masonry lacks a matching bake. [Ogmore exporter](../../ogmore/threejs/tools/export.mjs) · [Cycles baker](../../ogmore/threejs/tools/cycles.py) · [Ogmore lighting trial](../../ogmore/threejs/Cinematic-plan.md#1b-prove-the-lighting-on-the-unchanged-gatehouse--lighting-trial-complete)

**Review** — compare both directions through the passage, including motion. The bake should reveal the shape and material of shaded stone while preserving daylight contrast. Resolve any leaks at the jambs, visible atlas joins, or shadows from hidden masonry before expanding bake coverage.

**2026-12-17** · The Raking sun pilot uses four padded charts for the passage jambs, soffit and threshold. The viewer has an optional baked-light comparison and falls back to live light for other presets and layer combinations. [Pass 7 review and measurements](review/pass7/README.md)

### Pass 8 · Extend the construction detail across the ward

1. Finish the south tower and south curtain, then the west tower, doorway, slit and adjoining curtain. Carry courses around quoins and across the battered plinths. Check opening depth, wall joins and walking clearance from the normal viewer routes.
2. Finish the north and east runs, including the mitred corner, the grounded east batter and the transition between dressed facing and exposed core. Fit coping and parapets to the documented profile and record the inferred upper silhouette in the evidence notes.
3. Refine the three courtyard foundation groups where the camera can get close. Preserve the open breaks and low, irregular crowns, and keep their phase caption and comparison controls. [Fourth-pass evidence](../evidence/README.md#fourth-pass-north-and-east-curtains-and-courtyard-foundations)

**Review** — all viewpoints show convincing wall depth, construction joints and legible material differences. Compare the inferred c. 1190 completion and surviving-masonry view from the same camera. The optional foundations should still read clearly as traces from several periods.

**2026-12-17** · The towers, curtains and three foundation groups use the shared masonry finish. The gateway-only bake was refreshed against the current geometry. [Pass 8 review](review/pass8/README.md)

### Pass 9 · Finish Newcastle Hill from ground level to overview

- Start with the south path and threshold, the ward floor and a representative strip at the east batter. Keep the surviving landform tied to LiDAR. Refine ground contact with graded earth, worn turf, exposed soil and restrained gravel, with placement driven by slope, drainage and footfall. Record where historic surfacing and grades are inferred. Keep the modern gravel with the recorded-foundations comparison.
- Extend the treatment around the bluff and across the ward. Replace the geometric tree crowns in close views with varied trees and shrubs, blend roots into the terrain and grade detail down with distance. Treat the wider hill setting as an interpretation. [Terrain registration and sources](../evidence/README.md) · [Ogmore terrain-edge method](../../ogmore/threejs/Rollout.md#riverbanks)

**Review** — the threshold, wall toes and footing crowns meet the ground convincingly at eye level. The aerial shows a continuous hill and distinct ward and approach surfaces. Inspect the orbit for tiling, hard transitions and grass or foliage shimmer.

**2026-12-17** · The LiDAR ground now has worn paths, slope-sensitive soils, turf, roots and woodland. The approach remains an interpretation and modern gravel follows the foundation comparison. [Pass 9 landscape review](review/completion/README.md#pass-9--newcastle-hill)

### Pass 10 · Unify daylight and bake the finished architecture

- Extend the validated bake to the gate, shadowed tower reveals, ward walls and ground where there is a visible benefit. Bake after the walls, grade and major shadow casters settle. Match sky, sun direction, colour and exposure across the scene. Use the same fixed cameras in **Raking sun** and **Overcast** and compare per-preset baked or live lighting at those views.
- Check reconstructed masonry on and off and foundations on and off. Where a different layer changes the occlusion, use matching bake data or the live fallback. Verify that a build with stale lighting data falls back cleanly. Judge weathering under both presets and keep variation consistent with a maintained castle.

**Review** — the gate’s transition from sun to shade holds up throughout the walk, and the exposed east curtain and courtyard traces remain readable in both presets. Check for seams, highlight clipping, shadow leaks and persistent shade after switching layers.

**2026-12-17** · Separate Raking sun and Overcast atlases cover the gate, west and south tower reveals, north and east ward faces and the ground. Both comparisons use live direct light and fall back to live fill when layers change the occlusion. [Pass 10 daylight review](review/completion/README.md#pass-10--daylight)

### Pass 11 · Tune interactive quality and package the viewer

- Profile the gate walk and a silhouette-heavy bluff orbit on the baseline devices. Start with provisional 95th-percentile frame time targets of **33 ms on the desktop** and **50 ms on the phone** during default travel. Set the cold-start and download budgets after the baseline and pilot measurements. Apply spatial batching, frustum culling, distance-based detail, texture compression or adaptive travel resolution where the measurements justify them. Preserve full detail on pause. Check any change to anti-aliasing in motion for shimmer and trails. [Ogmore performance method](../../ogmore/threejs/Performance.md)
- Package the offline viewer, before-and-after gallery, editable sources, asset credits and evidence notes. Verify the catalogue route from a Pages-style subpath and the standalone file offline, plus fixed views, shared view links, both daylight settings, both comparison controls, keyboard, touch and reduced motion. Record the measured results and check the live link if published. [Repository contribution checks](../../../CONTRIBUTING.md#preview-and-open-a-pull-request)

**Release review** — compare the south portal and passage, full gate walk, west slit, east bluff, courtyard and aerial against the Pass 5 baseline and the analogous Ogmore views. Sign off on credible materials at close range, reflected light in shade, continuous ground contact, and stable detail in motion. Record any differences that remain visible at the agreed quality setting and keep the phase evidence available from the released viewer.

**2026-12-17** · Packaged the standalone viewer, editable model inputs, and matched stills and clips. Recorded the desktop and emulated mobile results, staged Pages route and offline acceptance. The physical handset benchmark remains open. [Pass 11 results](review/completion/README.md#pass-11--performance-and-acceptance)

## First review package

The first package combines the Pass 5 baseline with the Pass 6 gateway sample. Include the surveyed section, locked before-and-after stills in both daylight presets, a plain-geometry render, and a short clip from the approach through the arch with a sideways view of the reveal. Include file-size and frame-time changes. Use that review to decide whether the masonry treatment is ready for the lighting trial.
