# Newcastle Castle, Bridgend · Visual plan for passes 12–17

**18 December 2026 · c. 1190 reconstruction · Planned work for 6.2 Sol XHigh**

Start with **one face of the west tower and its battered base**. It puts ordinary rubble, pale cut stone, a narrow opening and the slope in one frame. If those materials read convincingly in both sun and cloud, the result gives the rest of Newcastle a standard to work to. Keep the south gate as an unchanged control during this first trial.

[Open Newcastle](Newcastle.html#west) · [Passes 5–11](Photorealism-plan.md) · [Site evidence](../evidence/README.md) · [Ogmore gallery](../../ogmore/threejs/Review.html) · [First assignment](#first-assignment)

## 26 December update · The hill in both eras

The south entrance, west tower, ward and bluff now share [stone weathering and ground detail](src/finish.js). Patches of lime, rain streaks, changes in grass cover, wheel wear, the equipment shadows and the [woodland](src/hillside.js) are illustrative. The work used AI assistance and the existing credited maps. It leaves the registered plan, heights, recorded breaks, ground survey and both Cycles exports unchanged.

[Shelter](src/shelter.js) samples the wall cores once as the viewer starts. Two filtered volumes in a single texture describe the sky screened by neighbouring walls in each era. This approximation affects diffuse fill around openings, corners and wall bases. It does not count individual stones or reproduce a full light simulation. [Detail selection](src/detail.js) groups rigid carved fittings by material, keeps the dressing and arch profile, and omits small bevel faces at a distance. Shadow maps retain the full surfaces.

The merged cinematic viewer is **4,497,533 bytes** under Node 24.22.3. Both presets still cover 79,036 mapped stone triangles. The seven camera movements cleared the architecture in both directions at four screen sizes. Checks included a separate pass against the new trees. The gallery and starting measurements below document earlier versions.

On the Intel HD 4600, Edge 159 at 1600 × 1000, the ten-second gateway journey submitted 114–116 frames over three uncapped runs. With a 1024 × 810 maximum drawing buffer during automatic travel, it submitted 125–152 frames. Median frame times improved from 99.8–99.9 ms to 66.7–83.4 ms. The slowest frames varied with concurrent work, with p95 rising from 116.7–116.8 ms to 116.5–183.3 ms. This machine still misses the 33 ms target. The cap applies only to older Intel HD 4000/5000-series or software rendering during automatic camera moves. Stationary views, skipped destinations, free flight and other GPUs keep their original resolution. Physical handset timing remains open.

Run `node tools/check-shelter.mjs`, `node tools/tour-path-test.mjs` and `node tools/visitor-test.mjs` here. To verify live fallback, also run `node build.mjs --live ../../../_build/newcastle-live.html` and `node tools/check-gate-light.mjs Newcastle.html ../../../_build/newcastle-live.html`. For the gate benchmark use `node tools/review-baseline.mjs Newcastle.html ../../../_build/newcastle-timing --gate-timing --with-bake`. Set `BROWSER_CHANNEL` to `msedge` for the last two browser checks.

## What is already working

The [Pass 11 release](review/completion/README.md) has a registered ward, individual masonry courses, a carved south entrance, splayed openings, LiDAR terrain, a guided walk and switchable archaeological layers. Live lighting is the default. Both Raking sun and Overcast have optional Cycles daylight. The strongest work is the shape of the gateway and the distinction between surviving and reconstructed stonework.

The target is the **interactive Ogmore viewer** at rest and in motion. Look for relief that survives a sideways move, subtle differences between neighbouring stones, detail inside shade and convincing contact with the land. Ogmore provides a standard of finish. Newcastle’s evidence controls its buildings, materials and date.

![Newcastle on the left and Ogmore on the right. Compare the gateway, slit, wall base and aerial landscape.](review/completion/ogmore-comparison.webp)

These are different sites, cameras and light directions. Use the sheet to identify problems. Judge an improvement with matched Newcastle frames.

| Priority and view | What to improve | What to look for at Ogmore |
| --- | --- | --- |
| 1 · [West tower](Newcastle.html#west) | The pale quoins and slit are legible. The intervening rubble looks evenly outlined, with broad flat centres. Larger stones at the foot form a conspicuously regular skirt. | [Stair slit](../../ogmore/threejs/review/stair-new.webp) shows how uneven faces catch light without competing with the opening. |
| 2 · [East bluff](Newcastle.html#bluff) and [south approach](Newcastle.html#south) | Turf meets the batter along a sharp edge. A pronounced grass peak cuts into the east wall outline. At the gate the worn track climbs to a very clean paving edge. Check the actual intersections before adding cover. | [South curtain](../../ogmore/threejs/review/defences-new.webp) and [entrance](../../ogmore/threejs/review/entrance-new.webp) show a broken transition from stone to soil to grass. |
| 3 · [South gateway](Newcastle.html#gateway) and [west doorway](Newcastle.html#west-ward) | The portal’s cut stones read well head-on. The boundary with the rubble forms a strong stepped outline. The shaded reverse and jambs lose much of the variation in the wall. | [Gate return](../../ogmore/threejs/review/gate-return-new.webp) shows fitted corners, recess depth and gentle reflected light under projections. |
| 4 · [Ward](Newcastle.html#ward), [foundations](Newcastle.html#foundations) and [overview](Newcastle.html#overview) | A broad green surface, isolated crowns and a soft horizon flatten the hill. The later gravel areas read as uniform patches. Preserve the gaps that make the plan legible. | [Aerial](../../ogmore/threejs/review/aerial-new.webp) shows groups of trees, gaps, canopy shadows and ground colour at several scales. |

### Verified starting point

- Inspected repository revision `4dc79be`. [Newcastle.html](Newcastle.html) matches the [release report](review/completion/review.json) at **4,429,417 bytes** and SHA-256 `5a4fa2a17b29e85b2ff27c280e5f4bc4fae1bec637c7ed1dd782dd62bff355ff`. That leaves **70,583 bytes** under 4,500,000.
- Both embedded 1024 × 672 PNGs match the [sun](bake/raking-sun.json) and [overcast](bake/overcast.json) manifests. On Windows, Chrome 159.0.8154.108 passed the lighting checks with 79,036 mapped stone triangles. I checked 17 matched live and bake-requested camera pairs. Thirteen switched to baked light. The two exposed east views and two foundation views correctly stayed live.
- Node 24.22.3 reproduced the recorded export hash with 14 charts and 376,966 context triangles. Node 22.23.4 changed two numeric values by at most 1.12 × 10⁻¹⁶ and produced a different hash. Record runtime versions before diagnosing drift.
- The [recorded timings](review/completion/README.md#pass-11--performance-and-acceptance) come from an M4 Pro. Desktop p95 was 16.7–16.8 ms and the first local desktop frame took 1,126 ms. The phone-sized run used the same GPU. This assessment did not repeat performance profiling or test a physical phone.

### Evidence boundaries

Keep [Layout.json](src/Layout.json), the 1949 plan registration and the modern DTM fixed during finish work. The roughly 46 × 48 m model spans and the published 42.5 × 38 m enclosure still need reconciliation. Keep the illustrative approach grade, lost east facing, upper levels and parapets identified as interpretations. Preserve the stripped core, west wall cuts and all three multi-period foundation groups. Show modern gravel only with recorded foundations. Leave the possible keep, ditch profile, Tudor windows and conjectural courtyard buildings out of this programme. Record new claims and AI-assisted choices under the [contribution rules](../../../CONTRIBUTING.md).

## Pass 12 · West tower material trial

![Existing live overcast comparison. The left side uses the original finish. The right side adds mineral variation across several walls.](../../../docs/realism/Newcastle-west-overcast-pair.webp)

The [existing material study](../../../docs/realism/studies.md) and its [sun pair](../../../docs/realism/Newcastle-west-sun-pair.webp) show the same trade-off. The trial breaks up flat faces but also marks the adjoining curtain and makes the foot quite dark. Neither side tests baked light. The [trial mask](../../../tools/realism/mineral-mask.webp) alone exceeds the remaining download budget before base64 encoding.

1. Freeze a close slit view, an oblique view across the batter, the reverse and the full tower. Inspect clay first. If continuous dark joints come from excessive projection or missing backing, record the locations for a separate geometry correction. Keep this experiment material-only.
2. In [architecture.js](src/architecture.js), isolate the slit face (`westTower`, side 3), its lower and upper `towerCourseBands` and the corresponding `towerPlinth`. Pass separate materials into those calls. The default `wardRubble` and `plinth` are shared. Leave quoins, dressing, core, coping, adjacent walls and foundations unchanged.
3. Compare the original with a restrained, wall-scale variation using the existing rock and pore maps in [gate-materials.js](src/gate-materials.js). Use [Ogmore’s projection](../../ogmore/threejs/src/facing.js) as a reference for scale and corners. Test colour, then roughness separately. Retain the existing fine normal detail and lower-stone tint. Avoid a second damp band. Preserve shader hooks and distinct cache keys through [gate-light.js](src/gate-light.js).
4. Keep [facing.js](src/facing.js) unchanged. [Coity imports its courses](../../coity/threejs/src/facing.js). If later geometry work genuinely needs a shared change, preserve defaults and seeds, then rebuild and compare both sites.

**Accept** when the slit stays crisp, rubble has visible relief in cloud without black outlines in sun, and no repeating stain, upper/lower seam or sliding grain appears during a short sideways move. The control walls must match the original. If the result only looks better when darker, restore the original and report the cause.

## Pass 13 · Set stone into the ground

Start with the west plinth, then the [east batter](Newcastle.html#bluff). Keep the accepted wall finish fixed.

1. Sample the actual masonry foot and rendered terrain along each run, including both sides of the peak visible in the east view. Log the largest gap or penetration and its coordinates. Check clay from below and along the slope. Correct confirmed mesh faults locally before adding detail. Preserve the surveyed profile.
2. [site.js](src/site.js) uses curtain centre lines and tower-centre distances for cover and clearance. Derive a separate narrow mask from the outer toe, including returns. Break up the contact with exposed earth, sparse grit and short, slope-rooted tufts in [habitat.js](src/habitat.js). Leave bare stretches. Retain exclusions for paths, doorways, foundation gaps and gravel.
3. Repeat on the approach only after the batter works. Blend compacted earth into the threshold stones, keeping the passage clear. Compare [landscape history](review/completion/landscape.webp) and the [Ogmore bank](../../ogmore/threejs/review/bendbank-new.webp) for edge scale.

**Accept** when low and high angles show continuous support, no floating grass, buried entrances or uniform border. Orbit the bluff with reconstructed masonry on and off. Verify the exposed core and the foundation plan remain readable.

## Pass 14 · Finish the gate and tune shade

![Live and baked light at the ward arch and west doorway](review/completion/daylight.webp)

1. Use the [gateway sheet](../evidence/south-gateway-reference.md) and [Pass 6 views](review/pass6/README.md). Check the outer arch, pellet ribs, returns, joints, lining and threshold in clay from both directions. Improve the fit of confirmed problem joints first. Keep Sutton stone finer and quieter than the adjacent rubble. Preserve the blind tympanum and plain ward-side arch.
2. Lock the geometry. Compare live, indirect-only diagnostic and combined frames looking from shade into the bright ward and back out. Inspect [gate receivers](src/gate-light-surfaces.js), [ward receivers](src/ward-light-surfaces.js) and [blend weights](src/gate-light.js) before altering energy. Test the west slit and doorway too. The reveal charts do not cover the whole exterior tower.
3. Check the [exporter’s](tools/export-gate-light.js) simplified bounce colours and distant backing geometry. Correct local coverage or reflected light only where the comparisons justify it. Keep direct shadows live and exposure fixed. Regenerate both presets after input changes.

**Accept** when the lining remains legible beside a bright exit, jambs retain depth, carved details survive overcast and the walk shows no bleeding, abrupt chart edges or disappearing sill. Verify the 2.36 m clear span and 0.14 m model threshold against the unchanged layout.

## Pass 15 · Extend the finish around the enclosure

Apply the accepted work in three reviewable steps. Compare [Pass 8](review/pass8/README.md) and [Ogmore’s construction notes](../../ogmore/threejs/Rollout.md#construction).

1. Complete the west returns and curtain, then the south tower. Check corner bonds and wall junctions obliquely. Vary bedding depth and the occasional chipped edge only where clay shows a repeated profile. Keep dressed quoins and slit linings separate.
2. Continue to the [north curtain](Newcastle.html#north) and east bluff. Break up long, regular runs at middle distance. Retain the larger reconstructed facing, rougher exposed core, stepped crest and wall thickness. Inspect coping and merlon shadows in silhouette.
3. Review the [low footings](Newcastle.html#foundations) independently. Vary broken crown texture and the gravel edge without closing the north-east entrance, joining separate runs or losing the rounded south-east corner.

**Accept** each section from outside, inside and above. No material seam should reveal the split between lower and upper meshes. Switching layers must expose the correct wall cuts, foundations and gaps without stray caps, shadows or vegetation. Repeat the geometry checks below before moving to the next section.

## Pass 16 · Give Newcastle Hill depth

Work from the [landscape comparisons](review/completion/landscape.webp) at eye level and from above. Keep the ward intentionally open.

- **Near** · Vary the wear and width of the existing route where it turns inside the gate. Use sparse grit and flattened grass along traffic edges. Check the ground from a walking height as well as the aerial camera.
- **Middle** · Break broad green areas into restrained patches related to gradient, exposure and traffic. Vary tuft density and orientation. Preserve the east fall and sightlines to both towers.
- **Far** · Group trees with uneven crown heights, gaps, grounded trunks and clear canopy shadows. Inspect the skyline before tuning haze in [app.js](src/app.js). Keep the seeded planting, spatial batches and distance culling. Avoid visible crop edges or a ring of trees.

**Accept** when the approach remains traceable at [overview](Newcastle.html#overview), the bluff reads as a slope under both lights and orbiting shows no floating roots, flashing leaves, obvious tile repeats or sudden changes in density.

## Pass 17 · Decide visual parity and release readiness

Revisit the four rows of the comparison table with the **original Pass 11**, **final candidate** and **Ogmore reference** together. For each row record *meets target*, *needs revision* or *unverified*, with one visible reason and a linked frame or clip. Require visual review at full size and in motion. Reopen the smallest failing area. Keep technical readiness and visual judgement separate.

- Run the gate walk, reverse approach, portal orbit, west traverse and bluff orbit. Look for moving texture, shimmer, clipping, contact shadows and detail loss when stopping. Use [Ogmore’s motion review](../../ogmore/threejs/Performance.md) for comparison.
- On named hardware, warm each timed route once, then measure three runs each of the walk and bluff orbit with live and baked light. Report resolution, GPU, browser, median and p95 frame intervals, draws, triangles, cold first frame and total standalone bytes against a same-device baseline.
- Retain the Pass 11 budgets of **4.5 MB**, **1.5 s** to first local desktop frame, **33 ms** desktop and **50 ms** physical phone p95. If over budget, identify the costly asset or batch, reduce it and repeat the visual checks. Record any proposed trade-off explicitly. Leave the phone result open until measured on a handset.
- Check the offline file with network blocked and the catalogue under a Pages-style subpath. Test all nine viewpoint hashes, both layer switches, both lights, orbit, zoom, keyboard, touch, guided walk and reduced motion. Verify the gallery, credits and evidence links. Run `node scripts/check-catalogue.mjs` from the repository root.

## How to run each pass

**Baseline first.** Use a disposable checkout, Node 24.22.3 for the recorded export, the pinned Ogmore dependencies and Chrome. Run from the repository root in PowerShell. The normal build writes over the viewer, so preserve the baseline outside the candidate output.

```powershell
$n = 'castles/newcastle/threejs'
$r = '_build/newcastle/pass12'
New-Item -ItemType Directory -Force -Path $r | Out-Null
npm --prefix castles/ogmore/threejs ci
Copy-Item "$n/Newcastle.html" "$r/before.html"
node "$n/tools/export-gate-light.mjs" "$r/before.json"
node "$n/build.mjs" --live "$r/live.html"
node "$n/build.mjs" --clay "$r/clay.html"
node "$n/tools/check-gate-light.mjs" "$r/before.html" "$r/live.html"
node "$n/tools/review-baseline.mjs" "$r/before.html" "$r/before-live" --daylight-stills
node "$n/tools/review-baseline.mjs" "$r/before.html" "$r/before-baked" --daylight-stills --with-bake
```

**Candidate.** A change to a file listed in [gate-bake-files.mjs](tools/gate-bake-files.mjs) invalidates the source key, even for some material edits. A successful build can silently omit one or both maps. Use live-only builds for early trials. For an accepted change affecting the key, receivers, geometry or bounce inputs, use Blender 4.5 in the disposable checkout and regenerate both sets. Keep the manifest checks intact.

```powershell
node "$n/tools/export-gate-light.mjs" "$r/candidate.json"
if ($LASTEXITCODE) { throw 'Scene export failed' }
foreach ($preset in 'sun','overcast') {
  blender --background --factory-startup --python-exit-code 1 --python "$n/tools/bake-gate-light.py" -- "$r/candidate.json" "$n/bake" 56 192 4 $preset
  if ($LASTEXITCODE) { throw "Bake failed for $preset" }
}
node "$n/build.mjs"
node "$n/build.mjs" --live "$r/candidate-live.html"
node "$n/tools/check-gate-light.mjs" "$n/Newcastle.html" "$r/candidate-live.html"
node "$n/tools/review-baseline.mjs" "$n/Newcastle.html" "$r/after-live" --daylight-stills
node "$n/tools/review-baseline.mjs" "$n/Newcastle.html" "$r/after-baked" --daylight-stills --with-bake
```

Stop on a failed command. Compare the two manifests, export hashes, chart layout, mapped triangle count and actual lighting state. Hiding reconstruction or showing foundations must use live light. Restoring compatible layers must restore the selected bake. Keep the stale, missing and damaged atlas tests. Explain any deliberate change to the 14-chart layout and update its tests together.

**Capture discipline.** Run [review-baseline.mjs](tools/review-baseline.mjs) with a different output directory per build and mode. Use `--ward-stills` for 15 context views, `--gate-stills` for portal details, `--clips-only` for four clips, and no mode flag for both timing routes. Add `--with-bake` for the baked run. Save extra west reverse and sideways cameras separately. Lock matrices, field of view, drawing buffer, seeds, layers, time and [preset exposure](src/daylight.json) (1.12 sun, 1.08 overcast). Capture original → trial → restored original. Check framing and compare restored pixels before accepting a difference.

**Geometry checks.** The earlier reviews describe rays. The lighting test does not run them. Save a reproducible scene probe with the first relevant pass, using [the exporter’s scene setup](tools/export-gate-light.js) and [Ogmore’s opening tests](../../ogmore/threejs/tools/openings.mjs) as examples. Check the centre, both sides, sill and head of each opening against the baseline. Verify the west slit’s 0.24 m throat and 1.23 m splay width, the 1.24 m ward doorway, both curtain joins, the gate walk clearance, east toe samples and foundation breaks. Log expected and actual hits in metres for each applicable layer.

## First assignment

```text
6.2 Sol XHigh — Newcastle Castle, Bridgend, c. 1190
Read castles/newcastle/threejs/Visual-plan.md, docs/realism/README.md,
docs/realism/studies.md and the Newcastle evidence. Check the current
revision against the Pass 11 viewer. Work on Pass 12 only.

Make one reversible material trial on the west tower slit face and batter.
Keep the rest of the scene fixed. Compare west, west-ward, gateway and
bluff under sun and overcast. Include the reverse slit, sideways motion,
unchanged controls, restored frame, lighting status and full size cost.
Return the review record, evidence and smallest next step. Flag any
missing bake, handset or visual check. Stop before extending the finish.
```

For each pass, use the [review record](../../../docs/realism/brief.md) in `review/passNN/README.md`. Include the base and candidate revisions, changed paths, commands, matched images, short motion clip, measurements, remaining uncertainty, rollback and verdict. Begin the next pass from the accepted revision. Keep deployment separate from visual review.
