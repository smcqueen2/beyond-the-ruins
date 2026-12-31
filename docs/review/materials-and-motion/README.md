# Materials and motion on Three.js r188

Start with Flint. The earlier watchman inherited an extra facial profile from the shared model. Compare his cheeks and jaw in the first pair, then look at the direction of his gaze when he takes up the reins. At Conwy, the light finish now softens the relief of the pale stone. At Ewloe, compare the tree line across the hollow and the broken strip where the grass meets the cliff.

All images are rendered interpretations. Open either image to inspect the full frame. The left column of images uses [the merged r188 build](https://github.com/smcqueen2/beyond-the-ruins/commit/9a18411eeedcb7e97ec73e775012f948e075c089). The right column uses this change. No lens, site layout, camera path, authored colour or light preset was changed for these comparisons.

| View | Before | After |
| --- | --- | --- |
| Flint · `daily-meeting` · phone | ![Earlier mounted encounter](flint-daily-meeting-phone-before.webp) | ![Fitted face and mantle](flint-daily-meeting-phone-after.webp) |
| Flint · same scene at 3.7 s · desktop | ![Rider looking up](flint-reins-desktop-before.webp) | ![Rider glancing at the reins](flint-reins-desktop-after.webp) |
| [Ewloe](../../../sites/ewloe/README.md) · `hollow` · desktop | ![Earlier woodland](ewloe-hollow-desktop-before.webp) | ![Varied crowns and backlit sprays](ewloe-hollow-desktop-after.webp) |
| [Conwy](../../../sites/conwy/README.md) · `approach` · phone | ![Earlier gate finish](conwy-approach-phone-before.webp) | ![Pale render with exposed stone](conwy-approach-phone-after.webp) |
| [Newport](../../../sites/newport/README.md) · `dock` · 2.8 s into docking | ![Skiff midway in](newport-inbound-desktop-before.webp) | ![Small wake in the reflection](newport-inbound-desktop-after.webp) |
| [Dolbadarn](../../../sites/dolbadarn/README.md) · `pass` · desktop | ![Earlier slope and distant bank](dolbadarn-pass-desktop-before.webp) | ![Broken turf edge and low haze](dolbadarn-pass-desktop-after.webp) |
| Harlech · `restored` · desktop | ![Earlier bridge and gateway](harlech-restored-desktop-before.webp) | ![Timber grain and masonry in raking light](harlech-restored-desktop-after.webp) |
| Coity · `daily-portrait` · desktop | ![Earlier collar and sleeve](coity-daily-portrait-desktop-before.webp) | ![Cloth supported at the shoulders](coity-daily-portrait-desktop-after.webp) |
| Newcastle · `west` · phone | ![Earlier tower and bank](newcastle-west-phone-before.webp) | ![Weathered wall base and hillside](newcastle-west-phone-after.webp) |
| Ogmore · `daily-life` · phone | ![Earlier foreground figure](ogmore-daily-life-phone-before.webp) | ![Cloth and leather in the courtyard](ogmore-daily-life-phone-after.webp) |

## What to look for

- **People.** The gaze leads the head. A wrist movement transfers to the shoulder while the grip and fastenings stay attached. The court mantle uses weighted joints. There is no cloth collision solver. The gestures and people are illustrative.
- **Woodland and ground.** Crown shape and light through leaves should vary without changing root positions. Check the foreground against the wooded gullies in the [Ewloe evidence](../../../sites/ewloe/README.md). The vegetation uses existing scene time. Dry heritage views stay still. Small movements at leaf tips retain the existing cached shadows.
- **Walls and openings.** The [Conwy evidence](../../../sites/conwy/README.md) distinguishes traces of lime from the inferred extent and colour of the render around 1350. The pink trim should remain distinct. Only detailed desktop Welsh heritage mineral finishes use r188 rough diffuse shading. Existing glazing catches light without adding panes, lead patterns or stained glass.
- **Water.** At Newport, press **Dock boat**, reverse halfway and try both tides. The wake follows the signed speed. It stops at rest and on reduced-motion jumps. The skiff is the existing illustrative scale cue. Its passage at low tide remains conjectural. See the site's water gate and landing notes, especially Knight's figure 2 and Morgan's plan key S.

## Repeat the inspection

Use Node 24. Run `npm run setup`, `npm run check` and `npm run build` from the repository root. Use `npm run dev` for a local tour. To reach the two action examples open `/castles/flint/threejs/Explore.html?explore=1#daily-meeting` and `/sites/newport/Explore.html#dock`. Choose **Beyond the ruins** if the present day is showing. Use the same named views in both revisions. Keep the default lens and light. Use the era controls to check both directions and the pause control to inspect moving details.

Codex and three subagents implemented the changes and ran the checks. Playwright captured the rendered canvas with controls hidden in Edge 159 on Windows, Intel HD Graphics 4600, device scale 1. Desktop used 1280 × 800 and touch emulation used 390 × 844. The canvas can be smaller inside the viewer, especially at Coity. The static pairs use reduced motion. The two action pairs use the same scene times in each revision. Flint advanced in 100 ms steps. Newport used the eased crossing with ambient motion paused. WebP compression was applied equally to both sides.

| Check | Result |
| --- | --- |
| `node scripts/heritage/pointing-reference.mjs` | Both 192² fields matched the previous Edge canvas samples byte for byte. Each detailed client that needs rubble requests one 36 KiB field. |
| `node scripts/heritage/facing-test.mjs` | Both resolutions preserved bounds, opening rays and matching vertex positions under recolour. Existing limits of 72,000 and 28,500 extra facing triangles remain. |
| `node scripts/wards/sampler-test.mjs` | Harlech linked the full terrain shader with 16 active samplers on a 16-unit GPU and drew a nonblank frame. There is no spare sampler on that device. |
| `node scripts/heritage/newport-environment-test.mjs` | Tide alignment, partial reveal, reflection, reversal and reduced motion passed. The live WebGL uniform changed from −3.63 to +3.63 m/s in the reversal test and reached zero at rest. |
| `node scripts/living/portrait-test.mjs`, `rider-test.mjs`, `saddle-test.mjs`, `court-dress-test.mjs` and `shoulder-test.mjs` in the same directory | Checked individual watchman profiles, 11 mounted encounters, 28 dialogue pairs, shoulder and pin alignment and hand contact. |
| Production build | Passed, including checks for the 25 distinct Cycles bakes and local routing. Bakes and survey inputs were unchanged. The generated offline HTML files were compared byte for byte with the build. |

The shared ward script grew by 6,069 bytes before compression, the Conwy script by 8,755 and Newport by 9,106. The three offline files grew by 3,916 to 4,409 bytes each. No new package, remote service or paid resource was added. The review files are outside the published site.

The two [mortar fields](../../../scripts/heritage/pointing/README.md) derive from Charlotte Baglioni’s [Old Stone Wall](https://polyhaven.com/a/old_stone_wall), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The captures retain the [project terms](../../../LICENSE-CONTENT.md), [source credits](../../../castles/ogmore/threejs/assets/credits.json) and [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt). Existing attribution and historical evidence remain in place.

Human review is required. In particular, judge the extent of the pale render, the silhouettes at walking height and the appearance of the hands and hems in motion. These checks do not establish frame times on a physical phone, Safari compatibility or collision-free clothing at every possible pose. To roll back, revert the source and generated viewer commits together and rebuild.
