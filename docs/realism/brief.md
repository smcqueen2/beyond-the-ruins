# A task for one contributor or language model

Copy the block into a new session with access to this checkout. Replace the first four lines. For an existing castle, pick one assignment from [the studies](studies.md). For a new ruin, start at the plan and plain geometry.

```text
Site and period = <castle ID and phase>
Base revision = <commit or saved viewer hash>
One feature = <specific wall, portal, bank or terrain area>
Review views = <near, oblique, reverse and context camera IDs>

Read CONTRIBUTING.md, docs/realism/README.md and this site's evidence
and build notes. Read the relevant section of docs/realism/studies.md.
Check git status and the existing viewer, source, reviews and tests.
Keep other contributors' work intact. Work in a separate build copy.
Report what already exists, the evidence for the proposed change and
one visible problem you can reproduce. Reuse the existing tools.

If registration or phasing is unresolved, mark it in the model and notes.
Do not invent dimensions or use another castle's layout to fill the gap.
Make one reversible pilot. Freeze cameras, lens, exposure, time, layers,
seeds and drawing buffer first. Compare the original, trial and restored
original under two lights. Change only one variable in each comparison.
Include an oblique motion check and a wider context view. Check geometry
in clay and with rays when changing a wall, opening or route.

Return a rebuild command, the completed record below, matched images,
measured checks, failures and uncertainty. If you cannot see the renders,
provide the captures for human inspection and say what is unverified.
Do not declare visual parity from a passing script. Preserve the baseline.
Leave the full rollout, publication and deployment for separate approval
unless expressly included in the task.
```

## Review record

Copy into `castles/<id>/threejs/review/<pass>/README.md`. Use relative links to the evidence, paired frames, motion clip and measurement output. Record any inapplicable test with a reason.

| Field | Entry |
| --- | --- |
| Site, phase, contributor and AI-assisted decisions | |
| Revision, baseline hash, test machine and date | |
| Claim, feature ID, evidence link, confidence and competing interpretation | |
| Survey controls, units, residuals and terrain adjustments | |
| One problem, hypothesis and success condition | |
| Files, asset transforms, rights and dependencies affected | |
| Rebuild, capture command, tool versions and seeds | |
| Camera, lens, drawing size, light, exposure, time and layer settings | |
| Near / oblique / reverse / context comparisons | |
| Opening, contact, route and shadow tests | |
| Bake key, coverage, missing/stale maps and alternate states | |
| Motion, median and p95 intervals, GPU, first frame and file size | |
| Offline, subpath, keyboard, reduced motion and device coverage | |
| Remaining faults, untested cases and rollback | |
| Reviewer verdict and smallest next task | |

### Example for the next Coity session

```text
Site and period = coity, around 1500
Base revision = 2badb4b or the current verified successor
One feature = north-east arch lining and neighbouring red-bedded rubble
Review views = portal, gate-passage, gate-reverse, bank

Use the local material study as a starting point. Test a quieter grain
on the cut stones. Preserve the red beds and the existing portal outline.
Return fixed raking and diffuse pairs, a sideways traverse, and a sill
clearance result. Leave the chapel roof, ward layout and tree line alone.
```

### Example for the next Newcastle session

```text
Site and period = newcastle, around 1190
Base revision = 2badb4b or the current verified successor
One feature = west tower rubble and battered plinth
Review views = west, west-ward, gateway, bluff

Isolate the study on the west tower. Test less modulation at the base
where the existing finish already represents damp. Retain the dressed
slit, exposed core and pale corners. Check both light presets, original
and reconstructed layers, the side view in motion and the file-size cost.
Leave the shared courses generator alone for this material test.
```
