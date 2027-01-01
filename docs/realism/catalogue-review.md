# Reviewing every castle against Ogmore

Use this checklist for a catalogue sweep and for a single castle after an edit. Start with the [Ogmore reconstruction brief](brief.md), the site's evidence and the [worked Abergavenny comparison](../review/abergavenny/README.md). Open the [January 2027 audit](../review/catalogue/README.md) for examples.

## What to require

A castle should make its own surviving fabric, setting and history as legible as Ogmore makes its bridge, gate and keep. A distant establishing view can succeed. A tower with a documented level parapet should stay level. Use the evidence for this site to decide what belongs in the scene.

| Check | Requirement | Evidence to retain |
| --- | --- | --- |
| 1. Coverage | Resolve each catalogue entry once. Match IDs, guide order, destinations and source notes. Explicitly account for missing or new viewer types. | Revision, inventory, route keys and site evidence link. |
| 2. Historical confidence | Distinguish surviving, inferred and conjectural details. Check the specific record or figure before changing a feature. Retain alternatives and credits. | Source, locator, interpretation, confidence and rights. A link check alone leaves human verification open. |
| 3. Framing | With the normal panels visible, the visitor can see what the prompt asks them to find or compare. Check the opening and the first reconstruction separately. A standing prompt needs plausible footing. An elevated view needs a legible landmark. | Phone and desktop introductions, aim depth, eye above ground and effective field of view. Check actual deck or floor before reporting a floating camera. |
| 4. Silhouette | Wall tops, gaps, returns, arches and roof lines read against the sky and structures behind them. Surviving breaks agree with the record at a credible scale. | Both eras, a near detail and the same outline from an oblique angle for repairs. |
| 5. Masonry | At a normal approach distance, rubble, dressed stone, timber, plaster and roof surfaces can be distinguished. Reveals have depth, courses wrap corners and repeated patterns do not dominate. | Inspect gate, room or wall junction. Isolate materials under two lights. |
| 6. Ground and setting | Paths meet thresholds. Bridges bear on their ends. Banks, water and vegetation meet masonry without floating, penetrating the route or obscuring the subject. Distant land supports the composition. | Check low and wide views, both ends of a crossing and the waterline where present. |
| 7. Lighting | Recesses retain readable detail, bright faces retain texture, structures cast coherent shadows and distant haze stays behind the subject. | Record default light, another preset, return to default, brightness spread and any drift. |
| 8. Eras | Today's remains are distinct from reconstruction where fabric changes. Era choices work at the same guided stop and the visitor can return. A view facing an unchanged landscape may legitimately be identical. | Record first reconstruction separately from same-stop pairs. Retain nearly identical pairs for explanation. |
| 9. Controls | Test touch, keyboard activation, focus, reduced motion, labels, unobstructed controls and horizontal fit with the normal guide visible. Check first, middle and final positions. | Full screenshots, hit tests and active stop/era. Verify free flight, normal motion, sources, audio and replay by hand before acceptance. |
| 10. Geometry | Keep the viewer clear of ground, doors, walls and roofs in both phases. Preserve walkable transitions or deliberate fades. | Site generator and route checks, plus eye proximity where supported. Follow a suspect transition in motion. |
| 11. Resilience | Deliver a nonblank standard view and a usable lightweight view. Handle missing WebGL with reading access or a working recovery path. | Actual drawing buffers, canvas samples without panels, errors, lite and WebGL-disabled results. |
| 12. Cost | Record work and download size before increasing detail. A change should preserve usable response on target devices. | Compare like-for-like before and after under the same renderer, including timings, device and loading conditions. Check the slowest affected phone separately. |

## Use the same visual judgement

Keep the five visual columns in the order **framing, silhouette, masonry, ground, lighting**. For each column enter one of the following in the review file.

- **A** means comparable legibility in the inspected views. Retain the feature.
- **B** means a visible but local weakness. Identify one repair or a check that would settle it.
- **C** means a conspicuous loss of clarity or plausibility. Identify the obstructed feature, break in the structure, missing contrast or repeated surface.
- **?** means the comparison is unresolved. Identify the missing evidence.

The five letters are review judgements. Do not average them or use triangle count, texture count, darkness, camera height or a small projected span as a substitute for looking. Ogmore is labelled **Reference** and goes through the same checks. Record its limitations too.

**High** means a confirmed blocker, a misleading era or at least two C ratings. **Medium** means one C or two or more B ratings. **Low** means at most one B and no C. Use **Review** for incomplete evidence. Technical flags require a written disposition. A confirmed blocker takes precedence over the visual ratings. This order is for planning work. All results await human review.

## Repeat the run

Use a clean worktree, record its revision, and run Node 24 from the root. Read the scripts first. Keep other builds and foreground GPU work out of timing comparisons. Allow space for the production build and review captures. Preserve the previous output before rebuilding.

```sh
npm run setup
npm run check
npm run build
node scripts/quality/inventory-test.mjs
node scripts/quality/ratings-test.mjs
node scripts/quality/sources.mjs
node scripts/quality/capture.mjs
node scripts/quality/fallback.mjs
node scripts/quality/bookmarks.mjs
```

The harness serves the staged site on loopback. It uses Edge by default. Set `CHANNEL=chrome` for a separate Chrome pass. Capture all sites or pass one or more IDs, for example `node scripts/quality/capture.mjs ogmore abergavenny`. Use `--phone`, `--desktop` or `--lite` for a single mode. Use `--resume` only for an interrupted run of the same unmodified build and test harness. The HTML check cannot detect every changed dependency. Start a fresh capture after a rebuild. A nonzero status calls for inspection of the logged cases. Rerun a timed-out case in isolation. Preserve reproducible defects and explain discrepancies.

| Pass | Conditions | Required coverage |
| --- | --- | --- |
| Phone | 412 × 763 CSS pixels, device scale 1.5, coarse pointer, touch | Present introduction, first reconstruction, same-stop return, light cycle and every guided stop in both eras. |
| Desktop | 1280 × 800 CSS pixels, scale 1, keyboard | Same captures and route coverage. |
| Lightweight | 390 × 844 CSS pixels, scale 1, touch, `?lite=1` | Introduction, first reconstruction and return. |
| WebGL off | 390 × 844 CSS pixels, touch, WebGL denied | Visible text and correct chapter order, or follow the history or guide route and test any recovery stills. |

The two main runs use reduced motion for settled views. On the opening use the real era control, then activate it again on the next view. Subsequent stops use their normal shortcuts or selectors and invoke the two era buttons. The ward walkthrough also checks the inside landing. The optional Life views outside the narrated route are listed separately in the raw results. The intro can move the visitor to a different place. Compare the two states of the resulting **same stop** when judging what was rebuilt.

Run `node scripts/quality/sources.mjs --list` to inspect the additional checks before running them. They include the scene-file generators, eye proximity, shared Welsh approaches, routes and the three individual camera suites. Keep the command log. A test of a specific gate, path or fixture establishes only what it exercises.

For check 9, compare guide fragment names with element IDs in each viewer template. A browser can automatically open a closed Settings panel to reveal a matching element. The bookmark test loads these particular matches in fresh desktop and phone tabs. Confirm the stop is correct and the scene remains visible. A picker-based test can miss this problem. Inspect other overlaps and dynamic elements separately. Keep `bookmarks.json` alongside the matrix.

The CLI stores full opening images, small canvas-only contact images for each pair, the browser version, per-view statistics and flags in `_build/quality/`. Look at the pictures in addition to the numbers. The following thresholds prompt investigation.

- On a 64 × 40 luminance sample, a standard deviation below 8 flags a possibly flat frame. It can also catch a genuinely dark room.
- Mean absolute luminance change below 0.5 on a 0–255 scale flags almost identical eras or lighting. Restoring a light should return to the original key, era and preset, with a difference no larger than 2. Confirm any discrepancy at full size with fixed motion.
- A control whose centre cannot be hit, a page more than one CSS pixel wider than the viewport, a missing stop, wrong era, context loss, shader failure or failed local request requires investigation.
- On the scene-file tours, flag any sampled camera closer than 0.12 m to the original terrain or a tested part. This uses actual part triangles within a 1 m search, excluding added vegetation, people and other detailing. It cannot establish continuous clearance. Use the corresponding camera and geometry suites for the other viewers.

For framing, project an imaginary 3 m horizontal span perpendicular to the camera at the aim distance. Its width in CSS pixels is 1.5 times viewport height divided by distance and by the tangent of half the effective vertical field of view. It describes scale at that depth. It does not measure the gate. Camera clearance over the model terrain differs from clearance over a bridge, water, path or wall.

The instrumentation preserves the drawing buffer and counts WebGL triangle submissions, including instances and offscreen passes in the sampled render. The separate screen count can be only a compositing quad. Bytes are encoded resource bodies visible to Resource Timing at the settled opening, excluding the main document. These measurements depend on rendering strategy and load order. Neither instrumented startup time nor submitted triangles predict device frame rate. For a repair, repeat the uninstrumented before/after timing separately with the same path and idle conditions.

For the shared ward tours, also project the centre of the actual entrance threshold at the front of the passage. Compare its CSS y coordinate with the top of the reading sheet in the first reconstruction. The image check looks for the first six consecutive dark green rows across at least 90% of the central 84% of the frame. The expected edge is near 398 CSS pixels in this layout. Recalibrate on a design change. A hidden threshold can coexist with a clearly visible window or upper room. Check the feature named by the guide before assigning priority.

## Record and recheck

```sh
node scripts/quality/report.mjs --template
# Fill out a copy of _build/quality/review-template.json and save as _build/review.json
node scripts/quality/report.mjs _build/review.json
node scripts/quality/gallery.mjs
node scripts/quality/gallery-test.mjs
```

Each `reviews` entry is an array containing the five letters, a concrete observation and a next action. List ids with a confirmed blocker in `blockers`. Under `dispositions` give one explanation per site with an automated warning, keyed by id. The report refuses missing captures, mismatched keys, incomplete pairs or unexplained flags. A failed run stays visible in its individual JSON and log. Resolve or document those failures before issuing a complete report.

The report writes `matrix.md`, `measurements.csv`, `pairs.csv`, `report.json` and `frames/` inside `_build/quality/`. The gallery contains the opening images and all small paired frames in one local HTML file. Archive the review input, matrix, CSVs and comparison images together under `docs/review/<review-name>/` so the relative links work. Git ignores directories named `frames`. Explicitly stage only the reviewed comparisons with `git add -f -- "docs/review/<review-name>/frames/*.webp"` and check that the number of tracked images matches the inventory. Preserve each dated study.

Follow the report workflow in [the audit](../review/catalogue/README.md). Use a current review record for every id, including Ogmore. Explain each observed gap and identify a specific next view or edit. Require a second person to check the evidence, rights, ratings and a real phone. Preserve original images and rerun any affected viewer after a shared change.

For training or repairing a single feature, follow the [feature brief](brief.md). Match the old camera and the new visitor view separately. Capture original, trial and restored frames under two lights, then inspect the approach, oblique, reverse and context views in motion. Check the claimed feature against its own sources, rerun the site checks and test all affected fallbacks. Leave unresolved history and device behaviour explicit.
