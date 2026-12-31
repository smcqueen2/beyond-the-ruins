# Casting the conversations

The [28 conversations](portraits.mjs) and their participants are imagined.
Both cameras use the same speakers. The [portrait sources and rights](people.md)
remain those of the existing Ogmore household. Codex assisted with the casts,
fitting and tests. No new media are required.

## Recognising each speaker

Six pairs originally shared a base head. The roles below use a different
local head for that conversation, with their existing costume and stance.

| Site | Speaker | Head |
| --- | --- | --- |
| Flint and Newcastle | Archer | Walker |
| Montgomery | Archer | Shepherd |
| Llanblethian and White Castle | Porter | Walker |
| Skenfrith | Merchant | Walker |

The [scene](company.js) passes the site only to the two people in a
conversation. [Casting](people.js) keeps the original seed, facial proportions,
pose clock and clothing draws. If a watchman draws the same profile twice, a
seeded offset chooses a different second profile. The primary and the amount
of blending stay fixed.

## Rest shape and lighting

The watchman's local GLB starts with all morph weights at one. Zero the
private conversation clone before applying the chosen profiles. The guard
is the neutral shape and takes the weight remaining after the displacements
for lookout, archer, bowman and sentry. The blink and expression controls
are driven separately by the clock.

The four GLBs have position targets only. On loading a close head,
[portrait geometry](../../castles/ogmore/threejs/src/portrait-geometry.mjs)
divides long interior edges along curves guided by the two end normals.
Each new point shares its edge's UV midpoint and expression deltas.
The four neutral heads gain about 950 to 1,020 points each. The seam at the
neck, UV borders and eye surfaces retain their original topology. This
uses the existing material and draw call. Compact faces skip the refinement.

The fitter samples normals on each person's blended profile, then again
for every expression. Three.js interpolates the differences with the
same weights as the position targets, including the eyelids, moving eyes
and smile. Static targets have zero normal deltas so their effects apply
only once. The shared skin material also fits the eye reflections of
Ogmore's residents, the heritage households and the gate attendants.

[Face fitting](face-detail.js) shapes the cheeks and chin around the
painted mouth. The lower jaw rotates through a small arc during speech,
with a softer roll at the lip and inward motion at the corners. A smile
lifts the cheeks and deepens the folds beside the mouth. These movements
interpret the scene clock and do not track individual spoken sounds.
The facial choices, swept locks and fitted helmet profiles are artistic
interpretations. No new portraits or textures are distributed.

## Review

Run `node scripts/living/portrait-test.mjs` with Node 24. It loads both
people at every site, checks the selected source meshes, reconstructs
the blended and posed normals and replays the dialogue through a change of
detail. It checks UV preservation, boundary edges, the moving eye masks
and the four source heads through the shared skin hook. It does not
decode the maps or test the lighting in a browser.

Compare the six pairs in the wide and close views. Check the coif at
Skenfrith, both hoods at Flint and Montgomery, and the edge of the helmet
at Chepstow. Look for consistent cheek and nose highlights through a turn,
and for clear eyelids at both extremes of a blink. Review at phone size
and with motion paused. Check the steel cap on Flint's rider and the
plaits and linen on the women in the household. Selecting another source
may load another local head on the first visit to a pair.
