# Light on stone

Start beside the opening at Ogmore. The blocks were already separate pieces. In the new view the upper edge of a stone catches the sky while its underside picks up shade. At Newcastle the differences show up even under an overcast sky, away from a sharp sun shadow.

These are matching crops at the original pixel scale. Open a pair in adjacent tabs at full size to see the changes around the joints. The small changes at Conwy are intentional. The existing lime finish should still soften the stone beneath it.

| View | Earlier | Revised |
|---|---|---|
| Ogmore · `stair` | ![The narrow opening and the flat faces beside it](ogmore-before.webp) | ![Rounded edges on the blocks beside the opening](ogmore-after.webp) |
| Newcastle · `gateway` · overcast | ![Stone on the left side of the carved arch](newcastle-before.webp) | ![Small flakes stand out against the sheltered parts of each block](newcastle-after.webp) |
| Coity · `gate-reverse` | ![The wall and the inner edge of the passage](coity-before.webp) | ![Rougher stone against the dressed blocks under the arch](coity-after.webp) |
| Ewloe · `crescent` | ![Sunlit masonry at the turn of the wall](ewloe-before.webp) | ![A little shade at the edges of the deeper joints](ewloe-after.webp) |
| Conwy · `approach` | ![The pale tower and the edge of the gate](conwy-before.webp) | ![Soft relief in the joints under the lime](conwy-after.webp) |
| Criccieth · `restored` · phone | ![The reconstructed gate in shadow](criccieth-castle-before.webp) | ![Light pointing on the gate towers in shade](criccieth-castle-after.webp) |
| Criccieth · `restored` · present day on phone | ![Rubble beside the present opening](criccieth-before.webp) | ![The same wall with the worn edges catching the light](criccieth-after.webp) |

## What the evidence supports

- [Ogmore, Cadw 21793 and GM037](../../../castles/ogmore/evidence/README.md) distinguish surviving fabric from the reconstructed keep. The rounding follows the model’s existing bevels. The amount of wear is illustrative.
- [Newcastle, Portal and exterior finish](../../../castles/newcastle/evidence/README.md) identifies Sutton stone for the fine portal and dressings. [Coity, masonry finishes C02, C04–C06 and C08](../../../castles/coity/evidence/README.md) distinguishes sandstone rubble from ashlar. The simulation uses the existing surfaces and shading maps. A flake or a patch of grain in these views is an artistic choice.
- [Ewloe, crescent](../../../sites/ewloe/README.md) cites plan figure 66 and Hemp p. 13 for the narrow yard. [Conwy](../../../sites/conwy/README.md) records the uncertainty around how much lime render survived by this period. The existing extent of finish and the profiles of both walls are unchanged.
- [Criccieth, feature 5](../../../castles/criccieth/evidence/README.md) records the rebuilt arch and the uncertainty of its medieval profile. The two pairs compare the same era across builds. They do not use the modern opening as evidence of the earlier form.

## How to check it

Compare the reconstructed views first, then switch back to the surviving structures. At Ogmore turn slowly past the stair and check that the fine edges soften as the camera pulls back. At Coity compare the dressings in the full and compact settings. The latter keeps the broader grain. On the shared castle tours the extra joint shading is confined to full detail. Compare a lit and a shaded tower and inspect glass reflections as the view turns. Correcting the length of the reflected ray after the glass distortion keeps the opening in the clouds aligned with the sun.

The left views use `1519131` and the right views use the production build from `9b5b706`. Local Edge 159 on Windows rendered Three.js r188 at 1280 × 800 and 390 × 844 with touch emulation, reduced motion and hidden controls. The canvas at Coity is smaller than the viewport. These lossless WebP crops preserve the original RGB pixels. They are part of 79 pairs covering 25 viewpoints, including 25 alternate desktop lighting settings and four present-day frames. No model dimensions, UV layouts, light bakes, camera positions or historical claims changed in this pass.

These are local lighting approximations. They cannot change a silhouette or make a stone project into space. Human review in motion, particularly on a physical phone and in Safari, is still needed.

## Assets and review

These are renders of the project viewers. No external media was added. The existing CC0 Poly Haven materials include Old Stone Wall by Charlotte Baglioni, Rock Pitted Mossy by Dimitrios Savva and Rico Cilliers, and White Plaster Rough 01 by Rob Tuytel. See the [asset register](../../../castles/ogmore/threejs/assets/credits.json), [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt), [project terms](../../../LICENSE-CONTENT.md) and [earlier landscape comparisons](../landscape-light/README.md).

Codex agents worked on the materials, tests and review images. The historical interpretation and rights still require human review.
