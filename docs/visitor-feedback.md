# Beyond the Ruins · visitor feedback and release plan

Work in order. Apply shared changes to all three published viewers. Use Ogmore for the first complete living scene and guided experience. Keep existing review views, offline files and baked lighting working.

- [x] 1. Route all 12 cards through the relevant history page. Move credits and confidence there, refresh the opening invitation and write a separate About page.
- [x] 2. Connect Ogmore to the Stepping Stones outlook and add the return link to that site. Test both directions.
- [x] 3. Give each viewer a visible way home, a loading indicator with honest status, accessible vertical flight keys and simpler controls. Keep baked lighting and motion as defaults where supported. Respect reduced motion.
- [x] 4. Introduce the household, add points on the 3D scene, offer optional narration and give the tour a conclusion with replay, flight, reading and all ruins.
- [x] 5. Animate an illustrative high tide at Ogmore. Verify the river, moat, bridge and yard at both levels.
- [x] 6. Add lightweight period activity, check paths and motion controls and document the conjecture.
- [x] 7. Build a replayable transition from a simplified 3D ruin to the reconstructed castle. Reuse the scene and check the static and reduced-motion paths.
- [x] 8. Polish desktop and phone layouts. Document authoring, evidence, accessibility and review. Run regression checks, rebuild standalone viewers, commit, push, publish and verify both sites.

## Review route

Start at [Ogmore Castle](https://smcqueen2.github.io/beyond-the-ruins/ruin.html?castle=ogmore). Choose **Take the 3D tour**. Check that the clock reads **Present day**, then choose **Step beyond the ruins**. Watch the walls rise and the year rewind to **c. 1280**. Try the four entrance markers, **Listen**, **High tide** and **Raise bridge**. Jump to the stepping stones with **All stops** and choose **Finish tour**. In free flight, use ↑ and ↓ or Space and Shift + Space.

## Release checks and limits

- Run the catalogue validator at the repository root. In the Ogmore viewer directory run the catalogue, tour and visitor tests under **tools**, followed by the snapshot check. The catalogue test also takes a deployed homepage URL.
- The first release uses browser speech. A recording can be added per stop with the speaker’s permission. Installed voices and pronunciations vary.
- The ruin uses the same 3D geometry with a height profile based on [Cadw’s listing](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793&lang=en). Broken edges are approximate. The landscape retains the reconstruction’s setting. The [tidal ditch](https://archwilio.org.uk/her/chi3/report/page.php?watprn=GGAT00234m) is documented. The water level, timing, people and animals are illustrative.
- The 3D file grew by about 16 KB. Browser layout checks cover widths from 320 to 1366 pixels. Physical handset speed and on-device voice quality remain unmeasured.
- The reciprocal [crossing page](https://ogmore-stepping-stones.github.io/) uses Stepping Stones revision 96d0a86. The existing river model and warning logic are unchanged.
