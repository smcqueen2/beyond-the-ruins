# Ogmore Castle in its prime

## Three.js production plan · 17 December 2026

**Steady motion.** The interactive viewer now holds its animated resolution while turning, keeps the lens centred and culls smaller terrain and masonry groups outside the field of view. See the [motion review](Motion.html) for the measured trade-off at the river and the [hardware results](Performance.md) for details.

**South range study.** The optional [inner-ward offices](South-range.md) extend 5C++ with seven viewpoints, a north-up plan and four building states. The historical setting remains around 1280. The later date remains possible. Film production is still deferred.

**Agreed direction.** Calculate indirect light offline with a path tracer. Save the results with the scene and let Three.js draw the direct sunlight, shadows, reflections and movement in real time. The primary deliverable is a photorealistic interactive scene with a gallery of starting positions. Keep the option of producing a film from that scene.

Phase 5C+ is published at [8977bf2](https://github.com/smcqueen2/beyond-the-ruins/commit/8977bf232971bf5b94183df0a16406e2dc13ab05). The local 5C west wall and riverbank study is approved. [Compare the expanded scene with that study](Review.html) or [fly from the river front](Ogmore.html?fly=1#riverfront). [Production notes](Rollout.md) describe coverage, testing and limitations. [5C++ performance results](Performance.md) cover two Windows graphics adapters. Mac testing, walking and film remain outstanding.

**Aim.** Make a viewer feel the distance across the Ewenny, the weight of the gatehouse and the change from the open valley to the enclosed ward. Keep Ogmore in its prime around 1280, with the researched layout, independent art direction and offline viewer. Use [Afterlight](https://afterlight-piscine-des-ormes.openai.chatgpt.site/) as the benchmark for browser realism. Use the Blender film for matched camera comparisons. Afterlight's assets, abandoned setting and camera style stay out of this reconstruction.

**Proposed visual direction.** A bright interval after rain in the Vale of Glamorgan. Broken cloud gives soft light in the passage and a shaft of warm sun across the keep. The timber is drying on top, the lower courses are damp and the grass along the bank catches the light. The castle is maintained and occupied. Wear follows water, footfall and repairs. Avoid collapsed masonry and indiscriminate distressing. This is an artistic weather and season choice.

## How to tell whether the new version is better

| Fixed view | Current limitation | What to look for |
| --- | --- | --- |
| Bridge | Dark surface windows, repeated masonry and sharp edges | Sideways movement reveals real depth. The arch and bridge read as structures that could bear weight. |
| Crossing | Similar blocks and foliage clumps, uniform water surface | Wet stone, shallow water and local wakes read separately. Near leaves hold up as the camera moves. |
| Great hall | Repeated timber pattern and deep, uniform shade | The eye can distinguish timber, iron, pottery and cloth under the awning. Furniture has weight. |
| Stronghold and aerial | Repetition over long walls and in tree groups | The site reads at landscape scale, without obvious tiles, cutout silhouettes or abrupt transitions. |
| Inner ward | Flat openings and little visible wall thickness | The camera can turn from the gate to the keep without revealing a false facade. |

At each phase keep the last accepted build, show matched before and after images, test motion in the viewer, record the cost and pause for review. Change one major variable at a time. If a change only works at one angle, fix it or confine it to the film and document that choice.

## How the lighting will work

| Component | Offline preparation | Browser responsibility |
| --- | --- | --- |
| Static masonry, timber and ground | Trace diffuse sky light and light reflected from nearby surfaces. Store illumination in lightmaps, separate from surface colour. | Combine the maps with the material once. Calculate direct sun, shadowing and highlights from the current view. |
| Moving objects and small props | Sample directional illumination at points in space, called light probes. Start near the gate. | Interpolate probes as objects move between daylight and shade. Avoid blending through solid walls. |
| Water, reflective surfaces and atmosphere | Prepare local reflection data where tests justify it. Keep moving ripples and mist out of static maps. | Update water reflections, surface detail, haze and wind-driven motion. |
| Lighting presets | Start with one afternoon bake. Track sky and sun contributions separately where practical. | Use matching data for each preset. Retain the original lighting for unsupported presets so the morning sun cannot inherit afternoon bounce. |

## Phases and review decisions

### 1. Preserve the comparison baseline · built

- Keep the original HTML, source, six cameras, exposure, independent seeds and fixed clock. Work in sibling versions. Preserve the survey datum, footprints and 41 crossing centres.
- Keep the Phase 1 comparison with Blender frame 529 for reference. The original Phase 1B gallery and bridge move remain in the separate comparison projects.
- GPU comparisons are deferred. The Phase 1 folder retains the baseline measurements.

### 1B. Prove the lighting on the unchanged gatehouse · lighting trial complete

**Question.** Can we see the arch's thickness and reflected light on its shaded stonework while moving, at a cost the laptop can sustain?

1. **Choose a baker.** First assess an existing open-source lightmap baker and a scripted Cycles bake of the exported Three.js mesh. Check licence, headless operation, UV support, indirect-only output, repeatability and bake cost. Keep the original Blender artwork separate. Consider a custom tracer only if a measured limitation justifies it.
2. **Export a small test area.** Give surfaces stable identifiers before the current material batching step. Export the gate, inner passage, bridge and enough adjacent wall and ground to cast shadows and reflect light. Add a second, non-overlapping UV layout with padded islands for the lightmap. Preserve the existing repeating material UVs.
3. **Bake and validate.** Start with a low-cost test. Increase resolution, samples and bounces independently until another increase produces little visible improvement. Record settings, bake time, source hashes, colour space, atlas dimensions and chart assignments. Check for light leaks, seams and stale data after a rebuild.
4. **Integrate in Three.js.** Replace the hemisphere fill on mapped surfaces with the baked contribution in linear colour space. Exclude direct sun from the bake. Avoid counting surface colour or contact darkening twice. Keep existing direct shadows and provide a switch back to Phase 1. Test a movable neutral object under the arch to decide whether probes are needed immediately.
5. **Isolate the result.** At camera 09, frame 529, compare the original lighting (A) with baked indirect lighting (B). Keep geometry, textures, sun, exposure, framing and finishing passes fixed. Add a lightmap-only inspection view. Export both versions at 1920 × 960 and replay the same 1.1 m move over 48 frames at 24 fps. Check the result from inside the ward too.
6. **Measure the tradeoff.** Record bake time, package size, estimated texture and UV memory, and draw calls. Verify the offline viewer with lighting data present, absent and outdated. Defer hardware and frame timing comparisons.

**Review** — deliver an A/B slider, matched motion clips, the lighting-only view, bake settings and a cost table. Proceed when the shaded passage shows more believable depth without bright seams, washed-out highlights, obvious leaks or flicker. If the benefit is small, inspect the bake and the simplified wall openings first. If performance suffers, reduce map coverage or resolution and retest. Agree the browser budget from measurements before extending coverage.

**Follow-up.** The Phase 1B update checked the outside approach after grading the path to the first plank. The viewer also previews moving reflections, the pennant and hanging banners. For still comparisons, Capture fixes the water and fabric at their rest pose.

### 2. Rebuild the gatehouse for close views · ready for review

- Concentrate the first detailed work on the arch, a strip of adjoining curtain, one window and the first few metres of bridge. Repeat the frontal still and the same two-second sideways move, then add a slow walk under the arch.
- Model deep jambs, splayed openings, sill returns, stone wedges, slight edge wear and believable timber joints. Give the underside of the arch actual depth and variation. Start with a plain grey render to check shape and shadows.
- Calibrate stone and wood to physical scale. Use individual stones where they affect the outline, with varied surface colour, roughness and relief elsewhere. Vary grain direction by timber member and place fixings at joints.
- Rebuild the lightmaps after the geometry changes. Compare Phase 1B with the detailed gatehouse under the same light. Inspect grazing highlights on stone edges, mortar depth, iron roughness and damp timber before adding custom material shaders.

**Review** — compare the original, shape-only, textured daylight and finished frames at full size. The opening should reveal thickness as the camera passes, and the shaded arch should retain detail. Resolve this small area before rebuilding the rest.

### 3. Carry the construction detail across the castle · built

- Apply the approved treatment to the keep, turret, curtain, hall, lodging and palisade in order of screen time. Add coping, timber supports, roof edges, ridge pieces, gutters or drip marks where justified, shutter hardware and thresholds. Use partial interior spaces only through visible openings.
- Vary mortar, tooling, repairs and staining across metres as well as individual stones. Keep roof courses aligned to the pitch. Review plausible lime finishes and avoid assuming that every wall was bare stone.
- Distinguish documented footprints from inferred upper floors, outer house, banners and furnishings. Keep uncertain details switchable.
- Divide the bake into building groups. Prioritise the gate, keep and hall. Use more map detail where the camera gets close. Include neighbouring surfaces when calculating bounce. Track dependencies so changing a wall also invalidates affected neighbours. Check that hiding an optional structure removes its baked shadow.
- Extend probes to the ward and covered areas if the gate test warrants them. Check transitions with the same neutral object. Use local reflections only where they improve moving highlights.

**Review** — inspect all six fixed views plus a close pass along the keep. Check silhouettes, ground contact, repetitive patterns and clearance through the gate.

### 4. Rebuild the river edge and landscape · ready for review

- Retain the surveyed landform. Add small bank irregularities, gravel bars, exposed soil, damp margins, worn paths and grass of different heights.
- Give the crossing stones different profiles, worn edges and wet bands. Drive water colour by depth and bed visibility. Refine the preview ripples with a flow field, sheltered water downstream and small wakes at individual stones. Check these in motion at river level.
- Replace near-camera crossed foliage planes with branching trees, leaf clusters and grouped grasses. Reserve cheaper silhouettes for the distance. Test transitions along the camera route.
- Spend the lighting budget on the banks and stone contact points. Test lower-resolution terrain lighting and distance-based detail for the valley. Keep moving vegetation separate from baked contact shadows. Check the outdoor cost from above and the waterline.

**Review** — deliver a low crossing shot and a high overview. Reflections must track camera movement. Look for floating vegetation, shimmering leaves, repeated stone shapes and sudden detail changes.

### 5. Unify daylight, atmosphere and signs of life · built

- Align sky brightness and sun direction. Test the same frame in diffuse daylight and a break in the clouds. Improve bounced light under the awning and gate. Control distant contrast with height-dependent haze.
- Extend the approved bake to the other sun positions. Compare separate preset maps with a shared sky contribution and smaller sun-dependent maps. Check the shadowed face of the keep in each preset. Retain fixed exposure for comparisons.
- Test subtle volumetric light in the passage, softer sun shadows and temporal anti-aliasing individually. Reject effects that obscure detail or leave trails on flags, leaves and ripples. Clear temporal history on cuts and lighting changes.
- Group tools, firewood, baskets, the cart and trestles around plausible tasks. Add wheel marks and foot traffic. Keep the main sightlines open.
- Keep the single Chaworth banner switchable. Give cloth, foliage, wind ripples and a thin chimney plume a common wind field. Keep river current independent of wind. Make motion deterministic. Defer people and animals until a close movement test shows they improve the shot.

**Review** — a locked six-second shot should feel alive without distracting from the building. Check a clean, ungraded image before choosing the final colour treatment.

### 5B. Refine the interactive scene · built

- Keep the gallery as the entry point. Carry the selected camera and light into orbit or free flight. Allow quick changes of view, reset and optional higher moving resolution.
- Add surface relief derived from the existing scans, contact shading, varied timber and roof finishes, irregular foliage and rooted vegetation. Check in motion from any heading.
- Hold the researched layout, four lighting conditions and corrected crossing fixed. Review matched views at the keep, roof, banks and ward.
- Free flight is an inspection tool. A colliding eye-level walking mode is a separate deferred project.

### 5C. Test materials against photographs of Ogmore · approved

Build a sample wall, cut through the lower arrow slits and model one stretch of eroded bank. Compare matched views against Phase 5B. Check whether the sample holds up from the crossing, at arm's length and at a grazing angle. Record render cost and image measurements to guide later work.

### 5C expanded. Carry the trial across the site · ready for review

Adapt the courses to straight and curved walls, the two faces of the defences, housings, battlements, wing walls and bridge supports. Replace the remaining flat slits. Trace turf, soil, roots and fine grass along the waterline. Preserve the original trial and compare at 18 positions, including new close and aerial views.

### 5C+ · Interactive performance · published

Keep the 5C expanded model, light bake and reference images. Remove the animation interval, measure the active graphics adapter and reduce work in motion. Cache stationary scenery with depth, reuse fixed shadows and reduce distant geometry. Check the crossing, ward and free flight on both adapters, then repeat on the MacBook Pro. Preserve full-quality pause, PNG and capture paths.

### 5C++ · Reflections and motion quality · ready for review

Retain WebGL 2 compatibility. Reuse valid river visibility checks while travelling. Scale the mirror and simplify its reflected geometry and reduce shadow cost on older Intel hardware. Compare temporal anti-aliasing during travel. Test higher sample counts on a representative light bake before considering a full rebake. Keep all fixed views and the gallery at 5C+ quality.

### Further interactive work · proposed

- **5D. Vegetation.** Start at the cut bank. Vary plant species, leaf silhouettes, density and wind response. Rebuild one foreground tree before extending the approach into the valley.
- **5E. Architecture.** Review transitions between fine facing, dressed surrounds, roof edges and thresholds. The curved turret and defences are now included in 5C expanded.
- **5F. Light.** Test the brightness of the sky, indirect light inside openings, contact shade and atmospheric depth across the four skies.
- **5G. Signs of occupation.** Improve the handles, hinges, shutters, tools and worn paths visible from ground level. Record the basis for each addition.
- **5H. River.** Bring the moving current, wet stones, reflected bank and shallows together at eye height.
- **5I. Whole scene.** Review consistency during flight, detail at distance, memory use and the transition back to still quality.

Keep a matched gallery, offline viewer and reproducible source at each review. Use the preceding approved version for comparison.

### 6. Test first-person exploration and compose the film · deferred

Keep free orbit and fixed capture. Add an eye-level walking route from the bridge through the gate into the ward, with collision, ground clearance and a reset. Check the view looking back towards daylight. If automatic exposure helps the walk, limit its speed and range and keep it disabled for the benchmark cameras.

Prepare a low-resolution edit before spending time on full-quality frames. A proposed 36-second sequence at 24 fps follows the site geography.

| Time | Shot | Purpose |
| --- | --- | --- |
| 0–7 s | Low along the stepping stones | Establish the river and reveal the keep above its reflection. |
| 7–14 s | Cut to a sideways move across the outer bailey | Separate the wall, turret and gate through parallax. |
| 14–23 s | Cross the bridge at walking height | Let the arch fill the frame and pass from sun into shade. |
| 23–31 s | Turn towards the hall and cart | Show the scale and daily use of the courtyard. |
| 31–36 s | Settle on the keep from inside the ward | End with a stable composition and a moment of stillness. |

Use measured camera paths, restrained acceleration and a level horizon. Check clearance at every frame. Use a cut between the river and bailey instead of forcing a high-speed flight. Keep most of the architecture sharp. Use focus changes only when they direct attention.

**Review** — watch the whole edit at playback speed, then inspect the gate transition frame by frame for clipping, shimmer, exposure jumps and abrupt speed changes.

### 7. Produce the master and preserve the viewer · film deferred

- Keep one scene with two outputs. The interactive viewer can reduce reflection resolution, distant detail and shadows during motion. The film renderer advances by fixed time steps, with higher detail, subpixel sampling, stable shadows and controlled motion blur. Benchmark a short section before committing to the whole sequence.
- Package the baked data with the offline viewer. Test a cold start, constrained graphics settings, all presets, missing-map fallback and repeated transitions between walking, orbit and capture. Record memory and frame times on each available adapter. Keep the last approved version available for comparison.
- Start with 1920 × 1080 at 24 fps. For direct comparison with a 2:1 Blender frame use a matched 1920 × 960 export with documented framing. Consider 4K only after a small crop test demonstrates useful extra detail.
- Save numbered frames and a resume manifest. Check free disk space, output dimensions and samples before capture. A 36-second cut requires 864 frames. Estimate runtime from representative river, gate and courtyard samples.
- Verify frame sequence, playback, first and last frames, missing textures, temporal artefacts and colour against the approved stills. Retest offline loading, orbit, lighting, camera reset and PNG export.

**Deliverables** — offline viewer, matched comparison gallery, high-resolution stills, film, editable source, credits, performance notes and a short account of the visual tradeoffs between the two approaches. Keep publication separate.

## Next review

Start with [the river front](Review.html#riverfront), [stair slit](Review.html#stair) and [south curtain](Review.html#defences). Check distance and shadow changes from the [wall walk](Review.html#curtain). Look along the [far bank](Review.html#shallows) at water level. Check the [aerial view](Review.html#aerial) and fly back down to the crossing.
