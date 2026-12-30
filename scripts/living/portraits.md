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

Those profile targets contain positions only. [Face fitting](face-detail.js)
computes normals once from the displaced triangles before the first
expression. Restoring the fitted base positions lets the renderer apply
the profile once. The original meshes, textures and shaders are unchanged.

## Review

Run `node scripts/living/portrait-test.mjs` with Node 24. It loads both
people at every site, checks the selected source meshes, reconstructs
the blended normals and replays the dialogue through a change of detail.
It checks the shape of the fitted head and the moving eye masks. It does
not decode the maps or test the lighting in a browser.

Compare the six pairs in the wide and close views. Check the coif at
Skenfrith, both hoods at Flint and Montgomery, and the edge of the helmet
at Chepstow. Look for consistent cheek and nose highlights through a turn,
and for clear eyelids at both extremes of a blink. Review at phone size
and with motion paused. Selecting another source may load another local
head on the first visit to a pair.
