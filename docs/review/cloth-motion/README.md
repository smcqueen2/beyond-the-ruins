# Cloth in motion

The earlier captures use the same source tree as [cc83fd3](https://github.com/smcqueen2/beyond-the-ruins/commit/cc83fd32f5d00f459c23109a714dee12e248c422). Open either image at full size. Watch the inside of the elbow as the hand comes up, the resting palm on the lap and the line of the embroidered hem.

| Scene | Before | After |
| --- | --- | --- |
| Llanblethian · hammer arm, frame 9 | ![Hammer raised at the forge](llanblethian-close-movement-9-before.webp) | ![Fabric bends around the elbow at the forge](llanblethian-close-movement-9-after.webp) |
| Kidwelly · greeting, frame 20 | ![The seated traveller gestures in blue](kidwelly-close-movement-20-before.webp) | ![The traveller’s bent sleeve and resting hand](kidwelly-close-movement-20-after.webp) |
| Flint · archer, 22 steps | ![Archer with his bow in the courtyard](flint-daily-portrait-late-desktop-before.webp) | ![Gathered sleeves above the archer’s fixed cuffs](flint-daily-portrait-late-desktop-after.webp) |
| Chepstow · letter, 22 steps | ![Seated passenger lifting a sealed letter](chepstow-daily-passenger-late-desktop-before.webp) | ![Passenger’s bent sleeve and draped lap](chepstow-daily-passenger-late-desktop-after.webp) |
| Raglan · embroidery, 22 steps | ![Embroidered coat over the guest’s knees](raglan-daily-passenger-late-phone-before.webp) | ![Moving hem and embroidery follow the same folds](raglan-daily-passenger-late-phone-after.webp) |
| Kidwelly · seated, paused | ![Seated traveller beside the baggage](kidwelly-daily-passenger-phone-before.webp) | ![Traveller with fitted sleeve and supported skirt](kidwelly-daily-passenger-phone-after.webp) |

## Repeat the comparison

1. Use Node 24 and run `npm run build` in each checkout. Serve each `_build/pages` locally. Use the same lighting, reconstruction and camera on both versions.
2. Open `/castles/<id>/threejs/Explore.html?explore=1#daily-passenger`. For Flint use `#daily-portrait`, and for Llanblethian use `#daily-craft`. These captures use Edge 159 on Windows with Three.js r188, device scale 1 and reduced motion. Desktop is 1280 × 800. Portrait is a 390 × 844 touch emulation. The controls are hidden for the pictures.
3. Start paused. The first two views use one wheel event of −610 at the centre before motion starts. Their frame numbers count animation callbacks at 1/15 second intervals after enabling motion. The remaining moving views use the default camera and 22 callbacks at 100 ms intervals. The solver advances in 1/60 second steps. The captures do not measure rendering speed.
4. For a manual check, switch motion on and off, leave the scene, return to it and try the lightweight viewer. Look for a detached cuff, a sudden jump in the lap, a sleeve passing through the luggage or a visible separation of the trim.

## What the tests measure

- [Self-contact](../../../scripts/living/cloth-contact-test.mjs) folds a strip across itself. At an 8 mm target, the minimum signed separation over the test is +7.70 mm. Disabling contact gives −59.16 mm. The test also covers wraparound, free edges and pinned seams.
- [Sleeves](../../../scripts/living/sleeve-cloth-test.mjs) sample seven roles. The narrowest tested elbow diameter exceeds 102 mm. The Kidwelly sleeve clears the case by 3 mm in the 60 Hz sweep. [Ogmore’s residents](../../../castles/ogmore/threejs/tools/civilian-test.mjs) use their original meshes, including each vertex’s blend between upper arm and forearm.
- [Seated garments](../../../scripts/living/seated-cloth-test.mjs) sample 65 poses across Chepstow, Denbigh, Kidwelly, Laugharne and Raglan. They check the belt, edging and nearby surfaces. The [passenger test](../../../scripts/living/passenger-test.mjs) checks 6,250 frames and 790 fits.

The solver tests a vertex against other parts of its own panel. A body, prop or attachment can take priority in a tight fold. Separate garments can intersect, and the samples cannot rule out a crossing between edges or between frames. Mail and distant sleeves retain their rigged motion.

The [characters and clothing](../../../scripts/living/people.md) remain artistic interpretations. The captures come from the project’s viewers. Existing [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) and [material credits](../../../castles/ogmore/threejs/assets/credits.json) apply. Codex assisted with the implementation, tests and captures. Human review and testing on physical phones remain outstanding.
