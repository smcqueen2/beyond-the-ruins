# Coity Castle · The next six passes

Beyond the Ruins · Visual assessment and production plan · 18 December 2026

**Start with both faces of the north-east gate.** Coity already has the right ingredients for a convincing reconstruction. Walk from the shadowed bridge through the arch, then turn round. From outside, the passage loses much of its stonework in shadow. From the ward, sunlight exposes smooth stone faces, deep outlines and awkward meetings with the corner blocks. Solving both in one place will teach us more than applying another texture to every wall.

The target is the quality of the **interactive Ogmore model** in stills and motion. Keep Coity recognisable as a maintained castle around 1500, with two wards, a prominent ditch and its own sandstone. Use Ogmore to judge light, scale, construction and ground contact. Its river, architecture and furnishings belong to its own setting.

[Open Coity](Coity.html#portal) · [View from the ward](Coity.html#gate-reverse) · [Ogmore gallery](../../ogmore/threejs/Review.html) · [Earlier passes](Photorealism-plan.md)

**First assignment for a contributor.** Read the [contributor brief](../../../docs/realism/brief.md) and [Coity evidence](../evidence/README.md). Start with Pass 11 below, using the Pass 10 viewer at `76e5024` as the visual baseline. Make a reversible north-east gate study and leave the other buildings unchanged. Return the changed files, original, candidate and restored frames under diffuse and raking light, a daylight check, a sideways motion clip, measured costs and any unverified checks. Review the result against the Pass 11 criteria before extending it to other areas.

Open [the illustrated report](Visual-plan.html) from a local checkout to enlarge the comparison images. The Markdown plan is the working brief.

## Where Coity stands

**Pass 10 is the baseline.** The existing model has survey-based building envelopes, four gate routes, real openings, coursed stonework, overlapping slates, two keep vaults, selectable chapel roofs, LiDAR terrain, procedural planting and a 22-second west approach. Keep these. The weakest areas are surface detail under different lighting, the transitions between materials and the landscape beyond the walls.

![Coity · West gate and worn approach](review/release/west.webp)
![Ogmore · Entrance and bank](../../ogmore/threejs/review/entrance-new.webp)

**Approach.** Coity’s passage reads clearly. The wall has a regular pale finish, the path meets the sill abruptly and the grass clumps sit apart on a fairly even surface. At Ogmore, varied masonry, the shadow below projections and broken colour across the bank hold together from the approach. The priority here is the wall base, passage and track. The lost upper chamber remains uncertain.

![Coity · Inner ward, looking down on the domestic range](review/release/inner.webp)
![Ogmore · Hall at courtyard level](../../ogmore/threejs/review/hall-new.webp)

**Domestic range.** In Coity’s inner ward, small dark openings, similar roof tones and broad wall planes make the buildings hard to read individually. Ogmore’s layered window surrounds, eaves and thresholds explain how the hall was built and used. Add an eye-level camera inside Coity’s ward before judging finer work. These two images compare architectural detail at different distances.

![Coity · Both wards and the ditch](review/release/overview.webp)
![Ogmore · Aerial view of the castle and river](../../ogmore/threejs/review/aerial-new.webp)

**Landscape.** Coity’s ditch and ward plan are legible. The row of separate tree crowns and broad yellow-green ground make the land look empty beyond the perimeter. Ogmore has clusters, openings, canopy shadows and changes of ground cover across several distances. This is the largest opportunity in the aerial view.

These are reference views from the repository galleries. The castles have different cameras and lighting. Use same-camera Coity pairs for actual before and after decisions.

## Why the gate comes first

![Church side · Shaded entrance](review/visual-plan/portal.png)
![Ward side · Sunlit face and dressed corners](review/visual-plan/gate-reverse.png)

Local Edge captures from the Pass 10 viewer in default daylight. Inspect the stone faces and the wall returns at either end of the sunlit façade.

![Coity · Gate passage with the default bake](review/release/gate-passage.webp)
![Coity · Same passage with live lighting](review/release/gate-passage-live.webp)

**One view isolates the lighting question.** The bake adds depth but the lining almost disappears. Live light reveals large smooth panels with little surface variation. Look for a middle ground where the arch still shelters the passage, the lining can be followed into shade and the sunlit exit holds detail. Check the lighting and the material separately.

![Existing live-light trial · Original left, mineral finish right, raking sun](../../../docs/realism/Coity-portal-raking-pair.webp)

**One experiment already exists.** The [mineral trial](../../../docs/realism/studies.md) adds variation within the rubble and keeps the reddish bands. The rectangular recess and lining remain conspicuously smooth. The trial covers a broad material selection and omits the bake. Treat it as one candidate. Compare a lighter version using the existing grain map before accepting extra download and shader cost.

## Pass 11 · Establish the gate standard

**First review package · North-east gate, short curtain return, sill and first bridge boards.** Freeze the working 1.82 m outer opening, approximately 1.66 m inner opening and 0.29 m recess. Keep the modern terrain, wall line and timber interpretation fixed. Use the [gate study](review/pass-5/README.md) and [survey sheet](../evidence/pass-4-north-east-gate.md).

1. In a disposable build, reproduce the released appearance. On Windows, use `fileURLToPath(here("src/app.js"))` for the [build entry](build.mjs), as the [preview builder](../../../tools/realism/preview.mjs) does. The existing URL pathname failed a local esbuild resolution test. Check the unmodified scene and embedded bake before artistic changes.
2. Take a plain grey render and a slow sideways move on the ward side. Inspect the apparent overlap at both corner strips, stone depth, joint width and arch returns. Correct confirmed intersections and excessive projection locally. Recheck the same frame before changing materials.
3. Keep the geometry fixed for the finish comparison. Compare existing grain, the [diffuse trial](../../../docs/realism/Coity-portal-diffuse-pair.webp) and a restrained variant. Give rubble fractured faces, dressed sandstone finer tool marks and the lining a quieter grain. Vary roughness independently of colour. Keep mortar recessed and the red bedding local to the church face.
4. Replace the fixed local-height damp band with one terrain-relative treatment wherever exposed stone meets earth. Exclude interior paving and the bridge. Isolate the pilot before batching because the keep and chapel also use the gate rubble material. Start in [facing.js](src/facing.js), [app.js](src/app.js), [surveyed-buildings.js](src/surveyed-buildings.js) and [north-east-gate.js](src/north-east-gate.js).

**Approve when** the corners interlock in motion, dressed blocks remain distinct from rubble in diffuse light, joints do not become black outlines in raking sun and the bridge still meets the sill. Compare [front](Coity.html#portal), [passage](Coity.html#gate-passage), [reverse](Coity.html#gate-reverse) and [ditch](Coity.html#bank). Stop here if texture only hides a construction problem.

## Pass 12 · Balance shade and sunlight

**Use the accepted gate as the lighting test.** The current Cycles atlas contains 569 close gate charts, a continuous terrain chart and 1,130 directional samples at two heights. Most exterior walls get broad fill. The gate has more local detail. The vaults use local lights.

1. Inspect the [light mapping](src/gate-light.js) at the recess, arch underside, lining, sill and deck. Visualise chart coverage and the transition to exterior samples. Compare live, indirect-only and combined light with the same sun and exposure. Check the blend and surface response before increasing bake resolution.
2. Trial a local change to indirect light only where the courses disappear. Compare both directions and the bright yard in the same frame. Keep direct shadows live. Avoid lifting the entire scene to repair one dark passage.
3. Regenerate the [export](tools/export-gate.mjs) and [bake](tools/bake-gate.py) for changed geometry or bounce inputs. Check material colours used by the exporter against the rendered finish. Record new dependencies, verify chart assignments and keep live fallback.

**Approve when** the lining, threshold and portcullis remain distinguishable without flattening the shade, the yard retains detail, and no seam or brightness jump follows the camera through the arch. Retain only the additional lighting data that makes a visible difference.

## Pass 13 · Ground the castle in its landscape

![Coity · North-east ditch and bridge](review/release/bank.webp)
![Ogmore · Wall foot and planted bank](../../ogmore/threejs/review/bendbank-new.webp)

**Begin at the ditch, then widen to both wards.** This is the first high-impact change for distant views. A separate planting study can start after the baseline captures. Integrate it after the gate lighting review.

1. In [ground.js](src/ground.js), break the hard line at the foot of the curtain with interrupted patches of grit, exposed earth and short turf. Vary the mix by slope, shelter and foot traffic. Blend the approach from compacted earth to stone. Preserve the original survey heights.
2. In [landscape-detail.js](src/landscape-detail.js), replace the regular outer spacing with asymmetric groups, clearings, mixed heights and stronger contact beneath crowns. Root sparse tufts and low scrub on the ditch slopes. Leave travelled routes, openings and the two ward outlines clear.
3. Carry the treatment to the west track, barn apron, south crossing and inner paving. Give distant fields broad variation before adding more leaf geometry. Check the skyline and haze from ground level. Keep planting and surface wear explicitly illustrative.

**Approve when** the change improves both [bank](Coity.html#bank) and [overview](Coity.html#overview), the ditch still reads continuously, roots meet the slope and plants stay out of masonry and paths. Repeat the moving approach with breeze off and on. Reject visible detail changes or flicker as the camera advances.

## Pass 14 · Carry the finish through the west approach

![Middle gate · Passage beside the keep](review/visual-plan/middle.png)
![Keep · Corner, parapet and annexe](review/visual-plan/keep.png)

**Follow the visitor’s route.** Work in sections from [west gate](Coity.html#west) to [middle gate](Coity.html#middle), [keep and annexe](Coity.html#keep), then [south gate](Coity.html#south) and remaining curtains. Review each section before copying its settings.

1. Fit stones into corners and arches. Vary bed depth, block size and edge wear by wall type. Check projecting courses, copings, the keep batter and roof-to-wall junctions from a side angle. Reserve fine geometry for silhouettes and near shadows.
2. Check that narrow openings widen through the wall and remain clear from both sides. Inspect timber end grain, iron fittings, deck bearing and doorway levels at walking height. Add local light charts only where the broad exterior light misses important contacts.
3. Preserve Coity’s existing [opening-aware facing](src/facing.js). Its [course generator](../../newcastle/threejs/src/facing.js) is shared with Newcastle. Prefer local parameters. If the shared file changes, preserve defaults, rebuild both sites and compare geometry, bake compatibility and views.

**Approve when** the 22-second walk shows continuous detail through both gates, no abrupt change of stone scale and no hovering sills. Repeat eye-height clearance checks on the centreline and 0.28 m to either side, routes through all four gates and rays through the documented openings.

## Pass 15 · Give the domestic range and vaults their own character

![Coity · South gate, wall and roof junctions](review/release/south.webp)
![Coity · Upper vault, pier and floor](review/release/upper-vault.webp)

**Use construction details to distinguish the buildings.** Review the [architecture register](../evidence/pass-7-architecture.md) before changing any opening, gable or roof.

1. At the new eye-level ward camera, refine the hall doorway, window reveals, worn paving and eave shadows. Continue round the [garderobe](Coity.html#hall-south) and [chapel](Coity.html#chapel). Break up repeated slate colour in groups, refine ridge and verge thickness and check both chapel profiles. Keep the three hall lancets clear.
2. At the [barn](Coity.html#barn), show traffic through threshold wear and grounded timber. Keep supplies optional. Add furnishings or fittings only where supported or explicitly labelled as inferred.
3. In the [undercroft](Coity.html#vault) and [upper vault](Coity.html#upper-vault), vary flag joints, pier beds and rib-to-web contact. Preserve the heavy lower ribs and narrower chamfered upper ones. Compare aperture-led light with a small local bounce test, inspection light off.

**Approve when** the hall, chapel and barn are distinguishable with props hidden, openings have visible depth, and both vault profiles read without inspection light. Check that evidence highlighting, earlier gable and roof removal leave no phantom shadows.

## Pass 16 · Decide whether the whole model holds up

**Review the weakest remaining view first.** Repeat the [capture sequence](review/release/capture.json) and add the reverse gate, ward eye-level and both vaults. Review the portal traverse, complete west approach and a slow aerial descent. Check full resolution at rest and normal travel resolution in motion.

- **Visual review.** Compare each Coity frame with its baseline, then use the [Ogmore gallery](../../ogmore/threejs/Review.html) for the same subject. Record pass, revise or unverified for construction, material scale, shadow detail, ground contact and motion. Name the visible defect and its camera for every revision. A strong aerial cannot compensate for a failing gate.
- **Performance.** Measure cold first draw, file bytes, resolution, draw calls and median and p95 frame intervals on the same devices before and after. Retain the existing provisional p95 goals of 33 ms on desktop and 50 ms on a physical phone. Use spatial batching, distance detail and smaller maps where profiling supports them. Restore full still quality after motion.
- **Release.** Test the offline file, missing or stale bake, all three lights, evidence, chapel, roof, supplies and breeze controls. Verify a hosted subpath, update the gallery, asset credits, evidence notes, hashes and catalogue. Record any untested device explicitly. Keep the previous viewer available for rollback.

**Release decision** requires matched evidence from the approach, close gate, domestic range, vaults and aerial view. If a result only works at one sun angle, send that area back for revision. Publish only after review.

## Reproducibility and limits

**Current check.** At repository revision `76e5024`, the 3,459,440-byte Coity viewer matches the [Pass 10 release hash](review/release/README.md). The source key differs from the atlas key, but the re-exported scene SHA-256 matches the manifest and the matching PNG is embedded. Local Edge loaded ten named views in default daylight. Raking sun, the earlier chapel, hidden roofs, evidence and supplies each switched to live light and restored the bake on return to defaults.

**Measurement limits.** The release recorded 1,182 ms median first draw and up to 16.8 ms p95 frame intervals on an M4 Pro. Touch layout was simulated on that Mac. These historical figures are context for a new baseline. Physical-phone speed and the proposed changes remain untested.

**Comparison rules.** Lock camera, lens, light, exposure, output size, seeds and layer state. Freeze wind for stills. Save original, candidate and restored frames, one short sideways move, a cost comparison and the decision for each pass. Use the [contributor brief](../../../docs/realism/brief.md). Compare like lighting modes, especially when a switch forces live light.

**Evidence limits.** The [registration check](../evidence/pass-4-north-east-gate.md) found a roughly 2 m discrepancy beside the east curtain. It does not establish a corrected wall line. Leave that alignment, medieval ground levels and lost upper fabric provisional. Keep both chapel profiles, the inferred-detail controls and the [landscape qualifications](../evidence/pass-8-10-landscape-and-light.md). The reconstruction should look convincing without implying new survey evidence.
