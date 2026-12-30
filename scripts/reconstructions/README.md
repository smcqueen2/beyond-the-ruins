# Welsh castle studies

[Compare all 22 castles on GitHub](../../docs/realism/welsh-castles/README.md) · [Run the interactive review](#rebuild-and-review)

Conwy, Caernarfon and Beaumaris join Harlech to complete the set of castles in the [Gwynedd World Heritage inscription](https://whc.unesco.org/en/list/374/). Dolbadarn, Caerphilly and Pembroke follow different Welsh princely and Marcher households. Harlech and the 27 other founding tours retain their own viewers. Each new tour is an interpretation in progress, subject to independent review.

| Research and controls | Reconstruction | Details to compare with the surviving fabric |
| --- | --- | --- |
| [Conwy](../../sites/conwy/README.md) | Around 1350 | The turn through the west barbican, the hall arches, stairs in the higher court and the lost approach from the river |
| [Caernarfon](../../sites/caernarfon/README.md) | Around 1325 | Earlier and later quays, polygonal towers, the King’s Gate and the galleries beside a conjectural hall |
| [Beaumaris](../../sites/beaumaris/README.md) | Around 1330 | A trader imagined at the dock, the disputed mill, the gatehouse hall and chapel in a castle left incomplete |
| [Dolbadarn](../../sites/dolbadarn/README.md) | Around 1260 | The ridge between the lakes, an elevated entrance, two winding stair flights and evidence for the lost floors |
| [Caerphilly](../../sites/caerphilly/README.md) | Around 1326 | Two dams, the mill, island bridges and the great hall, including the disputed date of the alterations |
| [Pembroke](../../sites/pembroke/README.md) | Around 1310 | The angled entry, the keep’s stone dome, two halls and the cavern beneath the limestone headland |
| [Carew](../../sites/carew/README.md) | Around 1592 | The two halls, the uncertain extent of Perrot’s north range, the tidal setting and the modern roof over the Lesser Hall |
| [Dryslwyn](../../sites/dryslwyn/README.md) | Before the siege of 1287 | The winding climb from the Tywi valley, the terraced town, limewashed walls and the chapel |
| [Ewloe](../../sites/ewloe/README.md) | Around 1270 | The wooded ditch, D-shaped Welsh Tower and two courts, with disputed builders and an uncertain route between levels |
| [Castell Dinas Brân](../../sites/dinas-bran/README.md) | Around 1270 | A castle inside an earlier hillfort, two separate crossings and a pair of windows that might belong to a hall or a chapel |
| [Llansteffan](../../sites/llansteffan/README.md) | Around 1300 | The estuary and earlier banks, two rows of openings in the vault and a new way in after the main passage was blocked |
| [Oystermouth](../../sites/oystermouth/README.md) | Around 1350 | The disputed gate towers, a hall built behind an older one and a chapel with surviving paint, repaired tracery and a modern glass walk |
| [Aberystwyth](../../sites/aberystwyth/README.md) | Around 1290 | Two ways through the walls, a buttress found by excavation, a fallen tower and the Gorsedd stones in the later park |
| [Tretower](../../sites/tretower/README.md) | Around 1250 | A round keep cuts into an earlier hall, a stair runs through a window recess and the upper doorway opens onto a drop |
| [Weobley](../../sites/weobley/README.md) | Around 1500 | The solar and guest chambers, the kitchen below the hall, the disputed chapel and the tidal creeks below the house |
| [Holt](../../sites/holt/README.md) | Around 1495 | The Chequers between two bridges, a lion above the gate, the pentagonal court and a steep stair towards the Dee |
| [Abergavenny](../../sites/abergavenny/README.md) | Around 1420 | The short drawbridge, a disputed hall date, three links between the western towers and the later lodge on the mound |
| [Llawhaden](../../sites/llawhaden/README.md) | Around 1405 | The striped gate, cellar vault, guest rooms and an octagonal tower with separate approaches to chapel and prison |
| [Llandovery](../../sites/llandovery/README.md) | Around 1300 | A rock under a small stone summit, a disputed way through the wall, a well and the market below |
| [Loughor](../../sites/loughor/README.md) | Around 1300 | A tidal crossing, an earlier pitcher repaired with lead and a spiral stair brought down with the corner of a tower |
| [Newcastle Emlyn](../../sites/newcastle-emlyn/README.md) | Around 1532 | A covered passage into a cellar, a stair of thirteen steps and a glazed gallery above the stable on the Teifi |
| [Newport · Castell Casnewydd](../../sites/newport/README.md) | Around 1450 | A dock beneath a vaulted chamber on the Usk, a gallery inside the wall and the duke’s private rooms |

## Rebuild and review

Work from the repository root with Node 24. On a fresh checkout run `npm run setup`. The browser checks use Edge by default. For an installed Chrome on Linux use `export CHANNEL=chrome` before running the commands.

For each id run the corresponding script. Without `--check`, it writes the site’s scene and terrain. Keep the resulting JSON with the source so a contributor can build the site without running a generator from a fork. The static build validates site data. It does not execute site scripts.

```sh
node scripts/reconstructions/conwy.mjs --check
node scripts/reconstructions/caernarfon.mjs --check
node scripts/reconstructions/beaumaris.mjs --check
node scripts/reconstructions/dolbadarn.mjs --check
node scripts/reconstructions/caerphilly.mjs --check
node scripts/reconstructions/pembroke.mjs --check
node scripts/reconstructions/carew.mjs --check
node scripts/reconstructions/dryslwyn.mjs --check
node scripts/reconstructions/ewloe.mjs --check
node scripts/reconstructions/dinas-bran.mjs --check
node scripts/reconstructions/llansteffan.mjs --check
node scripts/reconstructions/oystermouth.mjs --check
node scripts/reconstructions/aberystwyth.mjs --check
node scripts/reconstructions/tretower.mjs --check
node scripts/reconstructions/weobley.mjs --check
node scripts/reconstructions/holt.mjs --check
node scripts/reconstructions/abergavenny.mjs --check
node scripts/reconstructions/llawhaden.mjs --check
node scripts/reconstructions/llandovery.mjs --check
node scripts/reconstructions/loughor.mjs --check
node scripts/reconstructions/newcastle-emlyn.mjs --check
node scripts/reconstructions/newport.mjs --check
npm run check
npm run build
node scripts/heritage/test.mjs --browser
node scripts/heritage/tour-test.mjs --pages
node scripts/heritage/household-test.mjs --browser
node scripts/community/browser.mjs
node scripts/reconstructions/review.mjs
node scripts/reconstructions/compare/build.mjs
node scripts/reconstructions/compare/test.mjs
node scripts/reconstructions/compare/serve.mjs
```

Open [the comparison](http://127.0.0.1:8920/castle-review/compare.html) while the last command runs. Drag the divider or use the arrow keys. Choose a stop to see its sources and switch between browser sizes. The 3D and guide links use the same stop. Press Ctrl+C to stop. The server binds to this computer only.

[The Ogmore comparison](../../docs/realism/welsh-tours.md) lists the household visits and evidence limits. The review runs both sizes for one castle before opening the next. It also captures the visit button’s close view and checks that the people and objects disappear on returning to the ruin. For an interrupted run on the same build, `node scripts/reconstructions/review.mjs --resume` checks timestamps for each completed site and viewport. Start a fresh review after changing shared assets.

The comparison build takes a complete capture set and copies the staged site to `_build/overnight-preview`. It leaves the deployable output unchanged. Rebuild the site and run the entire capture again after changing the shared renderer or to update the interactive comparison. To refresh all GitHub plates after reviewing the local comparison, run `node scripts/reconstructions/compare/plates.mjs` and inspect the diff under `docs/realism/welsh-castles/`. Keep the full browser captures in `_build/`.

For changes confined to individual castles, run `npm run build`, then capture just those castles. Inspect `_build/castle-review/index.html` before running the second command.

```sh
node scripts/reconstructions/review.mjs dolbadarn newport
node scripts/reconstructions/compare/plates.mjs dolbadarn newport
```

Use the same site ids in both commands. The first replaces the local capture index with just the selected castles. The second checks those captures against the staged models and stop keys, requires existing plates for the other castles and refreshes the GitHub gallery index and links. The interactive comparison still needs a complete capture.

Open the local `_build/castle-review/index.html`. The script captures the stage at every stop under the same light in both eras, with browser sizes of 1280 × 800 and 390 × 844, pixel ratio 1 and reduced motion. It also checks the lighter model, chapter keys, control activation and free flight. These are repeatable study views. Browser emulation leaves physical phone speed, battery and touch feel open. Check each gate at eye height. Inspect the other side of every facade before extending it.

## Limits and credits

### Interior and path checks

At Dolbadarn’s `turn` stop the lower stair lost its outline against the wall. The viewer now measures shelter at the eye using the roof field for the selected era. The field changes when the ceiling disappears. There is no timer, animation or change of lamp positions. A high arch, overhang or upper floor can count as cover, so check the view when passing a threshold.

These desktop readings are from a local Edge software-rendering trial against revision `2b2e32d`. Each pair used the same camera, materials and light direction. The figures show the percentage of very dark pixels in the central scene, before and after exposure adjustment.

| Reconstruction | Original | With adjustment |
| --- | ---: | ---: |
| Dolbadarn · turn | 69.1% | 9.3% |
| Caernarfon · trestles | 41.3% | 13.0% |
| Pembroke · high-table | 36.3% | 11.3% |
| Caerphilly · constable, open court | 1.0% | 1.0% |

To compare, run the review above in separate checkouts. For the numerical samples use lossless canvas captures at 1280 × 800, scale 1, with 40 pixels trimmed at the sides and 80 at the top and bottom. Count pixels with 0.2126 R + 0.7152 G + 0.0722 B below 32 on the eight-bit display values. The test also checked the stair and open court with a lower sun and repeated the original exposures for comparison. These are legibility checks. They cannot establish historical light levels.

Caerphilly, Pembroke and Caernarfon use the `path` finish within the existing earth footprints. Check worn verges at Caerphilly’s `constable` and Pembroke’s `oblique-gate`, particularly in raking light. Check the joins from a low angle in free flight. The edges and state of wear are artistic choices. No archaeological road widths or layers are implied.

### Weathering at ground level

Compare Dinas Brân’s `bow` and Llansteffan’s `wicket` with revision `6bf4549`, first straight on, then looking back along the wall. In the detailed viewer a strip of darker stone now follows the ground beneath the building, even on a hill. The same triangles mark where a track disappears into the grass. Roof cover softens the effect on walls. Only the ruin receives a trace of green. Check Conwy’s `arches` in the reconstruction, particularly the chimney behind the tables. The ground, shading and growth are visual cues. They provide no evidence of damp or vegetation at any specific point.

### Riverbanks and verges

From `9970a52`, compare the Beaumaris dock and Conwy river stairs under the same sun and a low sun. Check the shallow water and contact with the bank. In the early Beaumaris view, look underneath the dock. Switch to the ruins and check that the grass in the dry ditch is free of the earlier wet margin. At Carew, compare the slope below the north wing. At Dolbadarn the lower stair should be unaffected. The shoreline calculation and its synthetic tests concern intersections of the authored surfaces only.

For the ground detail, use Conwy’s service yard, Ewloe’s well and the outer gate at Dryslwyn. Check near the posts and on both sides of the path, then move the camera along the surface. The small grass clumps and fragments use Ogmore’s drawing code. Their presence in the same place in both eras makes the comparisons easier to read. It implies no continuity of use or survival of particular stones.

### Masonry and ground clearance

Compare the King’s Gate at Caernarfon (`kings-gate`), the Beaumaris bridge (`bridge`) and Conwy’s entrance (`passage`) with revision `9561cf4`. Use the same cameras in both eras. Repeat at an angle to each wall. The trial used the default sun direction `(-1.15, 1.7, 1.1)` and a lower sun `(0.63, 0.78, -1.67)`. Look for the change from irregular rubble to worked stone at the openings, in particular the pink dressings at Conwy. The seeded colour and normal maps share one relief. Joint widths, heights and weathering are illustrative. The pair added 1,269,562 bytes on desktop and 356,604 bytes on the emulated phone where selected. Check the lighter view separately. It uses the ordinary stone finish.

From the present-day King’s Gate, drag 73 pixels left and 20 up at each test size. The earlier camera dropped below the approach. Check the bridge and arch stay in view, zoom out, then reset. Guided orbit and zoom now allow clearance over the terrain grid. The calculation includes any outer terrain rings. It ignores walls, water, separate floors and the space beyond the terrain. It leaves the authored starting views and free flight unchanged.

At Conwy use `hall` and `court` to check the effect of subtle colour and roughness variations across the metal roofs. Orbit to see the raised rolls at an angle, then check the distant view at `rock`. The marks are illustrative. The model determines the positions of the joints. The lighter mode retains the plain finish.

### Wall tops and the wider setting

At Oystermouth compare `hall` and `porch` before and after the present-day rubble treatment. Keep the same cameras, drag off axis and check both lighting directions and light mode. The 33 exposed courses contain 472 individual stones in the trial. The positions of those stones are conjectural. The roofed phase uses the original fabric.

Use `rock` and `river` at Conwy, `seiont` at Caernarfon, `marsh` and `rings` at Beaumaris and `ridge` at Oystermouth. Check that the shore extends beyond the close grid. The waterway from the Beaumaris dock should open out into the strait in the earlier view. Keep the later dry portion of the moat clear of the sea. Compare these slopes with revision `f137a6a`. The positions of the near trees should stay fixed as the new groups follow the relief behind them. Check the contact shade on the steepest slopes at both sizes.

At Dolbadarn use `pass` to check the ridge against the slopes beyond the lakes. These five studies use the [DataMapWales ground model](https://datamap.gov.wales/maps/lidar-data-download/) beyond their interpreted local levels. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Welsh Government and Natural Resources Wales. See the [extracts and adjustments](relief/README.md) for coordinates, scale and limitations.

### Scope

The dates are representative. Check individual feature notes before interpreting a roof line, window, stair, arch joint, colour or level. In particular the artistic terrain grids and distant groups of trees suggest scale. Their elevation, position, species, shorelines and the absence of surrounding buildings do not record a surveyed landscape. Conwy and Caernarfon show only portions of the adjoining town. Conwy omits the modern bridges and Beaumaris leaves the infilled moat as a depression. The water and lighting are illustrative. Close openings, circulation beyond the tour, archaeological registration and inhabited spaces need further work. Do not infer photographic or historical accuracy from automated checks.

The [viewer notes](../heritage/README.md#castle-studies) cover the shared CC0 surface maps and derived images. Each photograph has its own Wikimedia Commons record, author, licence, changes and descriptive text in `site.json` and the relevant evidence note.

- The first six studies, Carew, Llansteffan, Aberystwyth, Holt, Abergavenny, Newcastle Emlyn and Newport use photographs under CC BY-SA 4.0.
- Ewloe, Oystermouth, Llawhaden, Llandovery and Loughor use CC BY-SA 2.0.
- Dryslwyn uses CC BY 2.0 for the castle and CC BY-SA 4.0 for the valley.
- At Dinas Brân the photograph by Ultimax retains CC BY-SA 3.0 and the mist view by Simon Harrod retains CC BY 2.0.
- Tretower uses Ben Salter’s photograph under CC BY 2.0. Weobley uses a crop of RobinLeicester’s photograph under CC BY-SA 3.0.

No reference plans are distributed. The generators and renderer use the project’s MIT code terms. Eligible original guide and model content follows CC BY-SA 4.0. OpenAI Codex assisted with research, interpretation, writing, programming and visual tests. A human must verify the evidence, rights and results before submission.
