# The ground, the sky and the view from Newcastle’s ward

Start at Newcastle. The chapter asks visitors to look back at the plain arch. On the earlier route, the camera could pass through someone standing by the bread stall. Moving its eye 2.3 m towards the gate clears the figure in both directions. The arch remains the target. All figures and buildings stay in place.

The other views keep the same camera. Open an image at full size to inspect the edges of the wheel tracks, the bank around the keep or the change from grass to compacted soil.

| View | Before | After |
|---|---|---|
| Newcastle · The other face of the gate | ![A market figure blocks the left side of the camera](newcastle-ward-desktop-before.webp) | ![The visitor can see the courtyard arch past the market](newcastle-ward-desktop-after.webp) |
| Dolbadarn · the crag | ![The earlier grass around the keep](dolbadarn-pass-desktop-before.webp) | ![Warmer high ground and broken shade along the walls](dolbadarn-pass-desktop-after.webp) |
| Ewloe · the hollow | ![The wooded hollow in the earlier build](ewloe-hollow-phone-before.webp) | ![Grass tones follow the shape of the bank](ewloe-hollow-phone-after.webp) |
| Dinefwr · approach | ![The earlier approach in front of the gate](dinefwr-restored-phone-before.webp) | ![Paired ruts with a darker bed and broken edges](dinefwr-restored-phone-after.webp) |
| Coity · west | ![The worn ground approaching the gate](coity-west-desktop-before.webp) | ![Raised turf breaks up the path edge](coity-west-desktop-after.webp) |
| Ogmore · near the bridge | ![The previous soil and grass blend](ogmore-approach-desktop-before.webp) | ![Grass and clods at the foot of the bridge](ogmore-approach-desktop-after.webp) |

## Compare the moving scenes

Open the reconstructed entrance at Ogmore. With the camera still, compare the clouds above the left tower over about 20 seconds. The masonry should stay sharp. Pause, then resume. Try the same check on the Usk at Newport or the approach to Criccieth, looking for consistent cloud direction in reflections.

Clouds move with the existing scene clock. The horizon and the opening around the sun stay in place. The movement follows a four-minute loop. Some scenes sleep when nothing else moves. Static lighting and baked shadows remain fixed. Reduced motion holds the initial pose until the visitor chooses to play.

### Ogmore with the camera still

| Early in playback | About 19 seconds later |
|---|---|
| ![An opening in the clouds to the left of the flag](ogmore-sky-early.webp) | ![The opening has moved and the tower remains sharp](ogmore-sky-late.webp) |

These two frames use the new build with motion enabled at the same stop. In the original 1280 × 800 frames a 153 × 124 sample of the tower at (225, 303) stayed pixel-identical. In a 290 × 90 patch of sky at (30, 30) the mean absolute change was 8.91 levels per colour channel out of 255. Measurements precede WebP compression.

## How to read the ground

- The 22 heritage scenes use the local slope on either side of a point to distinguish a sheltered dip from an exposed bank. The shaded fringe follows the masonry present in the chosen era. It is approximate at the spacing of the terrain vertices.
- The 25 shared castle tours give the existing wheel tracks shaded sides and broken edges. The relief comes from shading. The centre of each rut still catches rain.
- At Ogmore, Coity and Newcastle, the worn paths use local samples from the existing soil and grass. The lighter version reuses values it already reads.

The locations of clods, moisture and plants are artistic choices. The changes leave the terrain geometry and historical claims intact. The [Newcastle chapter](../../../castles/newcastle/threejs/src/chapters.mjs) sets the sightline. See [Dolbadarn’s crag and lakes](../../../sites/dolbadarn/README.md#the-crag-and-the-lakes), [Ewloe’s paired views](../../../sites/ewloe/README.md#evidence-for-each-paired-view), [Dinefwr’s ridge](../../../castles/dinefwr/guide.md#ridge) and [Newport’s river approach](../../../sites/newport/README.md#what-to-look-for-in-the-river-approach) for the underlying interpretations.

## Capture and credits

For the first table the left column is PR #52 at `24022a9`. The right column uses the landscape changes at `e8c12a3`. Both use Three.js r188. These are local renders in Edge 159 on Windows with the controls hidden, motion reduced and matching era and light. The browser viewports were 1280 × 800 on desktop and 390 × 844 with touch emulation. Captures show the canvas, which can be smaller than the viewport. A physical phone and human visual review are still needed.

No new third-party media. The existing Poly Haven assets include Leafy Grass by Charlotte Baglioni, Rocks Ground 08 by Rob Tuytel and Kloppenheim 03 Pure Sky by Greg Zaal and Jarod Guest, all CC0. See the [asset register](../../../castles/ogmore/threejs/assets/credits.json), [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) and [project terms](../../../LICENSE-CONTENT.md). Codex agents assisted with the implementation, checks and capture selection.
