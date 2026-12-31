# Stone, timber and roofs

[Back to the review](README.md) · [Evidence for all 21 models](../../../scripts/reconstructions/README.md)

## Compare the same view

Open either image at full size. Both use the same site, eye, target, era, weather preset and lens. **Before** uses the existing finishes inside the new daylight rig. **After** enables the Welsh detail pass, including the turf and shoreline treatments visible around the buildings. The separate tour review covers the original interface.

| Look here | Before | After |
| --- | --- | --- |
| **Dolbadarn, raised entrance.** Follow a course from the doorway around the two narrow lights. The large, mottled surrounds now read as smaller pieces. The turn between modelled wall segments is still visible in raking light. | [![Earlier threshold](masonry/dolbadarn-threshold-desktop-before.webp)](masonry/dolbadarn-threshold-desktop-before.webp) | [![Revised threshold](masonry/dolbadarn-threshold-desktop-after.webp)](masonry/dolbadarn-threshold-desktop-after.webp) |
| **Dolbadarn, stair today.** Compare the lower treads with the jamb in open shade. The cuts leave the gap to the sky and the lighter treads visible. The winding flight remains schematic. | [![Earlier stair](masonry/dolbadarn-turn-phone-before.webp)](masonry/dolbadarn-turn-phone-before.webp) | [![Revised stair](masonry/dolbadarn-turn-phone-after.webp)](masonry/dolbadarn-turn-phone-after.webp) |
| **Dolbadarn, hall.** Light catches the cut edges of braces. The dark underside of the roof removes the repeated exterior slates above the rafters. | [![Earlier hall](masonry/dolbadarn-hall-desktop-before.webp)](masonry/dolbadarn-hall-desktop-before.webp) | [![Revised hall](masonry/dolbadarn-hall-desktop-after.webp)](masonry/dolbadarn-hall-desktop-after.webp) |
| **Carew, eastern gates.** Check the irregular rubble around the opening on the left and the cut stones of the blocked arch on the right. The change is subtle from this distance. | [![Earlier gate](masonry/carew-wrong-door-desktop-before.webp)](masonry/carew-wrong-door-desktop-before.webp) | [![Revised gate](masonry/carew-wrong-door-desktop-after.webp)](masonry/carew-wrong-door-desktop-after.webp) |
| **Tretower, roof.** The upper cone now has overlapping slate courses narrowing towards its tip. The lower pitch keeps its existing profile. | [![Earlier roof](masonry/tretower-crown-desktop-before.webp)](masonry/tretower-crown-desktop-before.webp) | [![Revised roof](masonry/tretower-crown-desktop-after.webp)](masonry/tretower-crown-desktop-after.webp) |

## What the evidence supports

- [Dolbadarn](../../../sites/dolbadarn/README.md#evidence-behind-the-stops) cites Cadw 21854, Exterior, for closely laid slate, CN066 for a timber approach and Ryder pp. 178–80 for the stair and hall. The earlier route, framing, course pattern and wear remain interpretations.
- [Carew](../../../sites/carew/README.md#modelling-controls-and-disagreements) uses Cobb pp. 32–33 and Thorstad pp. 27–30 for the eastern approach. Individual stones and the state of the upper windows in 1592 remain uncertain.
- [Tretower](../../../sites/tretower/README.md) records Radford p. 29 and Clark pp. 500–503. The model retains the proposed slate cone. Roof form and covering are disputed.

These are checks against the existing site notes. No fresh survey or independent inspection of the underlying publications took place. No guide, part position, footprint, camera or era assignment changed in this pass.

## Geometry and cost

[Facing](../../../scripts/heritage/facing.js) ranks rectangular wall faces by sightlines from the recorded stops in both eras. Selected coursed faces use the same seeded bed elevations as the six-metre map, with individually cut stones in a 23 mm recess. [Rubble](../../../scripts/heritage/rubble.js) uses the brightness of pointing in the existing stone scan to estimate a recess up to 29 mm. Both values are artistic limits. Edges stay inside the authored wall. The choice is fixed at load, so a move cannot swap the stones. Less visible faces, rings and distant stretches rely on textures.

A local geometry check across 21 scenes found relief in all 42 desktop and compact builds. Added wall triangles stayed within 72,000 on desktop and 28,500 on compact displays. The full-detail path also shapes substantial timbers and steeper slate cones. The lighter viewer omits the extra geometry. The generated colour and normal maps both retained their original SHA-256 digests in a 512-pixel comparison.

| View | Final draw calls, before → after | Final triangles, before → after |
| --- | ---: | ---: |
| Dolbadarn entrance | 34 → 36 | 391,192 → 471,840 |
| Dolbadarn stair | 25 → 26 | 321,432 → 350,842 |
| Dolbadarn hall | 24 → 24 | 375,340 → 399,952 |
| Carew gates | 44 → 44 | 347,342 → 412,776 |
| Tretower roof | 34 → 33 | 336,295 → 395,443 |

The final colour pass includes the setting. It excludes the separate shadow, reflection and contact passes. Elapsed capture time includes compilation, data loading and WebP encoding. Measure interaction separately on a real phone.

## Repeat the check

From the repository root after setup, use Node.js 24.

```sh
node scripts/heritage/facing-test.mjs
node scripts/heritage/carpentry-test.mjs
node scripts/heritage/newport-environment-test.mjs
node scripts/heritage/detail-review.mjs masonry
```

On 31 December 2026 these checks passed, including opening rays in both directions, bounds, winding, phase reversal, low roof exclusions and Newport’s tide. Edge 159.0.4402.78 rendered the centred cameras with reduced motion, the water clock at zero and no residents or controls. Desktop uses 1280 × 800 at 48° vertical field of view and light 1. The present-day stair uses touch emulation at 390 × 844, 80° and light 3. Exposure is 1.1 plus 1.1 times the local roof coverage. The ten WebP files are reconstruction renders, 2,646,676 bytes in total.

OpenAI Codex assisted with coding, visual comparison and these notes. The [CC0 Poly Haven scans](../../../castles/ogmore/threejs/assets/credits.json) are reused through the [existing packer](../../../scripts/heritage/surfaces.mjs). See the site records for model and terrain credits, including the [Welsh elevation data](../../../scripts/reconstructions/relief/README.md). Original content follows [CC BY-SA 4.0](../../../LICENSE-CONTENT.md) and code follows [MIT](../../../LICENSE). Human review of the appearance, interpretation and rights remains open, along with a physical phone check.
