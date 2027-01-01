# In the trees at Ewloe

Stand on the reconstructed bridge at Ewloe and turn a little to the left. Look just beyond the right parapet. Two strips of leaves once rose above a flat green edge, almost like a second roof. You can now pick out the crowns behind the stone.

| Earlier | Revised |
| --- | --- |
| ![Two diagonal strips above the wall to the right of Ewloe’s bridge](bridge-before.webp) | ![Overlapping sprays of leaves rise behind the same parapet](bridge-after.webp) |

## Looking back from the ruins

Switch to the present at `#gutter`. Watch the gap to the right of the masonry. A long, almost straight branch used to reach across much of it. Compare the gap between the trees on a phone too.

| Earlier | Revised |
| --- | --- |
| ![A thin green strip crosses the gap on the right of the ridge](ridge-before.webp) | ![More of the hollow shows between the two trees](ridge-after.webp) |
| ![Ewloe seen in portrait with a blade of foliage above the arch](phone-before.webp) | ![The same portrait crop with smaller clusters beside the gap](phone-after.webp) |

## Distance and close detail

At Ewloe’s opening stop, follow the upper slope through the mist. At Newcastle Emlyn, look down the bank at the tree just below the house. The outline has more depth here, though individual flat sprays can still be seen close up.

| Earlier | Revised |
| --- | --- |
| ![The forest behind Ewloe seen from above on a phone](hollow-before.webp) | ![More open tree crowns along the same ridge](hollow-after.webp) |
| ![A low folded canopy beneath the house at Newcastle Emlyn](emlyn-before.webp) | ![Overlapping leaves beneath the same rock face](emlyn-after.webp) |

At Llawhaden the trees recede across several slopes. At Weobley a much closer group frames the tower. Check the outline against the sky and the amount of ground between the trunks.

| Earlier | Revised |
| --- | --- |
| ![Distant trees on the hills at Llawhaden](llawhaden-before.webp) | ![The same hills with more space between groups of leaves](llawhaden-after.webp) |
| ![Leaves beside the tower at Weobley](weobley-before.webp) | ![The same tower against the revised canopy](weobley-after.webp) |

## What changed

The [woodland model](../../../scripts/heritage/woodland.js) now crosses three sprays of leaves at a branch tip. They share an outward lighting direction and a fixed centre for the wind. The outer leaves fade when seen edge-on or become too small to resolve. A more upright cluster sits over the trunk. Each cluster still has six triangles. A nearby tree uses seven clusters on desktop and five on a smaller screen. A distant tree uses four. These counts stay fixed during a turn.

The 21 tours that use this woodland keep their existing trees, trunks, ground shadows, movement controls and [leaf texture](../../../scripts/wards/sprig.js). Shadow cutouts remain an approximation. Lighter 3D omits these crowns. Newport’s ship, the 25 shared castle tours and the three individual viewers use other settings or vegetation.

## Checks and tradeoffs

Compared `fa9e967` with `146499c` in local Edge 159 on Windows, Three.js r188. Reduced motion was on and the controls were hidden. The images are WebP crops of the viewer at 1280 × 800 or 390 × 844 with emulated touch. Ewloe’s desktop ruin uses the alternate light. The phone view uses the initial light. Compare each pair horizontally.

- Checked 15 stops at six sites, including both eras, in 75 matched pairs. Loughor and Beaumaris were also in the sample. Fourteen pairs matched pixel for pixel, including the interior controls at Ewloe’s `#change` and Loughor’s `#privy`.
- Compared 80 more pairs during short turns at Ewloe’s `#crossing`, `#gutter` and `#hollow`, and Newcastle Emlyn’s `#roof`. Start, move eight times and retrace. Drag left at the bridge and right elsewhere. Each step is one pixel at 1152 × 720 or two pixels on the emulated phone. All 16 returns matched their starting pixels exactly in the captured regions. On the phone the tree by the bridge sits outside the frame and all ten samples matched across builds.
- The [geometry test](../../../scripts/heritage/meadow-test.mjs) checks the fork, normals, counts and projected faces over 128 directions per instance after scaling. This checks the geometry before transparency.

The following times measure the interval between scene clock updates sent to the vegetation shader, in milliseconds. Each cell gives the median and 95th percentile over 84 intervals. The browser tested the builds in the order earlier, revised, revised, earlier. Each run used the same stationary view and 42 intervals after warm-up. The bundles tested matched production byte for byte. Motion started with Enter or a tap, then paused. The plant clock stayed still for the 480 ms idle check.

| Scene | Desktop earlier | Desktop revised | Phone earlier | Phone revised |
| --- | ---: | ---: | ---: | ---: |
| Ewloe, hollow | 56.0 / 119.7 | 57.0 / 123.0 | 22.0 / 47.6 | 22.4 / 49.2 |
| Ewloe, ruins | 57.0 / 62.2 | 57.8 / 63.8 | 19.1 / 22.1 | 19.8 / 21.6 |
| Newcastle Emlyn, roof | 39.0 / 83.1 | 39.2 / 84.8 | 16.8 / 21.4 | 16.7 / 18.9 |

The desktop median rose by up to 1 ms. The long intervals at the hollow remain a concern. Ewloe now draws 4,886 crown instances in place of 7,574 on desktop and 2,892 in place of 3,636 on the emulated phone. Each cluster has 12 vertices, up from seven, and overlapping leaves can cost more to shade. This is a short comparison on Intel HD Graphics 4600 at the turn sizes above. It cannot establish sustained frame rate or physical phone performance. Safari and real handsets still need review.

## Evidence and limits

The project’s site notes give the following evidence for the settings. Individual trees, species, spacing and density are illustrative in both eras.

- [Ewloe](../../../sites/ewloe/README.md) cites FL002 and Hemp, pp. 11–12, fig. 16 for the hollow. The 1311 account in the Chester Plea Rolls, 29/23, membrane 48, transcribed by Hemp, associates a castle with this wood. The claim concerns title to the manor. For the bridge and the position above the ruined wall see Hemp, pp. 12–14, figs. 5–6, and Ryder, pp. 187–188, fig. 67.
- [Llawhaden](../../../sites/llawhaden/README.md) cites Murphy, Dyfed Archaeological Trust 2021-28, printed pp. 1–3 for the steep wooded slope to the east.
- [Newcastle Emlyn](../../../sites/newcastle-emlyn/README.md) cites Murphy, report 2021-31, p. 2 and figs. 2, 3 and 7 for the spur and river bend.
- [Weobley](../../../sites/weobley/README.md) cites Heneb, Gower 020 for woodland on early Ordnance Survey mapping. The medieval extent is unknown.

These images come from the project viewers. The work adds no external media. See the [project terms](../../../LICENSE-CONTENT.md), [surface credits](../../../castles/ogmore/threejs/assets/credits.json) and [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt). Codex agents prepared the code, tests, comparisons and notes. Human visual, historical and rights review is still needed.
