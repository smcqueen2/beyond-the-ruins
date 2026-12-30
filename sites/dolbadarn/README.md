# Dolbadarn Castle · Castell Dolbadarn

This study follows a visitor through a Welsh princely castle around 1260. The eleven stops ask who could control the route from the hall to the wall walk. The surviving stone tells us more about the climb from room to room than about the lost roof.

## Ground and scale

Use the north arrow, 10 m bar, 30 ft bar and coloured key in [Cadw’s ground plan, fig. 62, printed p. 176 in Charles Ryder’s 2011 thesis](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=185). The [1954 HMSO plan by St J. O’Neill](https://commons.wikimedia.org/wiki/File:Dolbardarn_castle_plan.png) provides a second visual check of the irregular outline and stair position. The reproduction is rotated and lacks scale and north. Neither drawing has been traced or reproduced here.

Local coordinates are metres east, north, elevation. The keep centre is (0, 0), with the courtyard at an illustrative 33.4 m above model datum. The catalogue pin and the terrain’s nominal origin both use National Grid 258603, 359793 from [Cadw listing 21854, Location](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en). This point lies 12 m east and 13 m south of the [scheduled monument point, CN066](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2428&lang=en) at 258591, 359806. Both locate the castle. Neither is demonstrably the centre of the tower. See [coordinate conversion and Cadw attribution](../../docs/ruin-locations.md).

| Check relative to the keep | Visual reading of fig. 62 in metres | Working centre in metres |
| --- | --- | --- |
| Hall | −11, 38 | −10.85, 37.92 |
| West tower | −16, 18 | −16.45, 18.47 |
| South tower | −18, −21 | −18.36, −21.34 |
| Later eastern building | 8, 18 | 8.22, 17.38 |

These are drawing estimates within several metres. Decimal detail supports construction, with no claim to survey accuracy. A measured third control and independent residuals remain outstanding. The hall is modelled on 16 × 8.6 m centrelines. The 12.5 m drum and approximately 3.6 m sill are compatible with the plan and [Medieval Heritage, Architecture](https://medievalheritage.eu/en/main-page/heritage/wales/dolbadarn-castle/). The plan scale suggests about 80 m along the summit, substantially more than the 45 m reported there. The plan takes priority. The tower wall is about 2 m thick. Its broken crown ranges around 14–15 m against Cadw’s estimates of 14.5 and 15.2 m.

### The crag and the lakes

The [modern ground model](https://datamap.gov.wales/maps/lidar-data-download/) comes from Welsh Government and Natural Resources Wales via DataMapWales. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). The [sample and extraction notes](../../scripts/reconstructions/relief/README.md) give the source, version, licence and local adjustments. To repeat the optional extraction run `node scripts/reconstructions/relief/extract.mjs dolbadarn`. The checked-in [301 × 301 extract](../../scripts/reconstructions/relief/dolbadarn-dtm.json) has 90,601 valid samples on an 8 m grid. The centre sample is 2 m east and 3 m north of the nominal origin.

The 257 × 257 working grid has 1.26 m spacing. The model holds a flat shelf under the buildings and blends the shoulder into the modern ground. The 104 m shift places the visible water at a nominal 103.75 m. The crest at 137.4 m is close to the local modern returns. These choices are illustrative. Modern engineering and quarrying may survive in the relief. The shared outer rings carry the slopes out to 1,140 m. Both eras omit the modern roads, railway, settlement and quarry structures. The model makes no claim to reconstruct medieval water levels, pasture boundaries, rock exposures or the distribution of trees.

## Evidence behind the stops

| Stops | Source and interpretation |
| --- | --- |
| pass, slabs | [Cadw visitor account](https://cadw.gov.wales/visit/places-to-visit/castell-dolbadarn?lang=en) and [scheduled monument CN066, Description](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2428&lang=en) support the inland route, grazing and contrasting slate construction. The western break is a possible approach. An opening in the north-east may have led through the hall. A gatehouse cannot be placed confidently. The track, scatter of exposed rock and arrangement of the broken wall heads are speculative. [Cadw 21854, Exterior](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) describes the drum’s closely laid slate. Course pattern, individual blocks and edge wear are illustrative. |
| hall, thread | [Fig. 62](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=185) and [Coflein NPRN 93541](https://coflein.gov.uk/en/sites/93541) place the hall and perimeter before the round tower, probably added in the 1230s under Llywelyn ap Iorwerth. [The listing, History](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) reverses this and allows English outer buildings. We follow the phased plan provisionally. The schedule and Coflein share similar wording and should not be counted as independent testimony. The central hearth and single storey follow [Ryder, pp. 179–80](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=188). The trusses, benches, serving board, pottery and pot on a tripod suggest a meal in preparation. No inventory supports this arrangement. The upper openings in the small rectangular towers are conjectural, as are the heights and roofs. |
| threshold | [21854, Exterior](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) locates the entrance to the north-west. [Ryder, p. 177](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=186) describes it facing north towards the hall. The model follows the diagram, opening north above curved steps. Ryder describes possible medieval replacement stone steps while the listing calls the wide flight twentieth-century. The earlier timber approach follows CN066. Its duration, rail and exact curve are uncertain. Both arches use the viewer’s simplified arch profile. |
| drawbar | [Ryder, p. 177](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=186) describes a lifting mechanism above, with a barred door behind the portcullis. He does not establish the shape of the grille or its guides, the beam and straps, the design of the door or where the bar was put when the entrance was open. The model proposes one static position. |
| sockets | [Ryder, p. 178 and fig. 63](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=187) and [Coflein, interior](https://coflein.gov.uk/en/sites/93541) describe sockets, fireplaces and access below the floor. The hatch interrupts the first floor, with shorter beams around it. Dark flush patches stand for sockets in the present view. Furniture, fireplace shape, socket spacing, angular positions and the ladder are interpretations. |
| turn | [Ryder, pp. 178–79, n. 475](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=187) records 19 steps, then two straight steps to a landing. The model uses 0.19 m rises within his observed range. Three steps lead towards the second winding flight. It climbs clockwise for 22 steps to roof access and ten more towards the wall walk. The width changes from about 0.85 to 0.64 m. Individual tread angles, centres and regularised rises remain uncertain, especially where repairs may affect the evidence. |
| seats | [Ryder, p. 179](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=188) describes four upper windows with seats and the projecting latrine. [CN066](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2428&lang=en) treats Owain’s imprisonment in the keep as probable. There is no secure attribution to any room. |
| watch | [Ryder, pp. 179–80 and n. 478](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=188) traces the last ten steps above roof access to a ruined end and suggests crenellations. We end the surviving flight at the broken wall, omitting the last seven treads in that view. The number lost, stair hood, wall walk, battlements and shallow roof are conjectural. The elevated camera shows their relationship to the lake. |
| timber | [21854, History](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) records timber taken to Caernarfon in 1284. [Fig. 62](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=185) dates the east building to the late thirteenth or early fourteenth century. Only its low remains appear today. A continuous wall beneath the later building is conjectural. [Ryder, p. 177 and n. 474](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=186) points to the hall but individual beams remain unidentified. |

## Review, rights and limits

At `turn` the tread edges used to disappear in the shade. Two lighter tints suggest wear in both eras. These colours are illustrative. The upper seven treads appear only in the reconstruction. Check the break in the shell with the missing steps switched off.

From the project root use Node.js 24.

```sh
node scripts/reconstructions/dolbadarn.mjs
node scripts/reconstructions/dolbadarn.mjs --check
npm run site:check -- dolbadarn
npm run site:preview -- dolbadarn
```

The script validates both model files, guide keys and catalogue metadata. It samples the terrain under wall bases and tracks, tests each camera at three distances, and checks three parallel lines at three heights through the hall, raised door and stair entrance in both eras. It also checks for both jambs and tests the openings through the reconstructed western faces of the rectangular towers. These checks cannot establish accessibility. Inspect the eleven paired cameras, stair contacts, roof supports, window seats, thresholds and skyline by eye. The two winding stairs are schematic. Their turns, overhead clearance and the ruined roof access require a measured section and physical inspection before any walkable route is claimed. The listing refers to RCAHMW, Caernarvonshire II (1960), no. 1132, pp. 165–68. That source has yet to be checked.

The groves and the crest are original scenery. The wider ground is credited above. The viewer reuses the [shared CC0 texture collection](../../castles/ogmore/threejs/assets/credits.json). Illustrations from Cadw, Coflein and the thesis remain with their respective providers. Original content follows [CC BY-SA 4.0](../../LICENSE-CONTENT.md) and code [MIT](../../LICENSE).

OpenAI Codex assisted with research, reading the plans, writing the guide, construction and review. On 30 December 2026 it checked the updated interpretation against Cadw, Coflein, Ryder’s pp. 176–80 and the terrain and photo records. Against the nine-stop model at `d2ff435`, inspect the two new views inside the doorway and above the wall walk, then repeat the lower stair and cross-passage checks. Early trials put the loose bar across the stair and left a path edge above the turf. The revised positions are included in the clearance tests. See [matched desktop and emulated phone views](../../docs/realism/welsh-castles/dolbadarn/README.md). Human verification and real-device testing are still required.

## Catalogue photograph

[Castell Dolbadarn - Welsh built castle near Llanberis, Gwynedd, Wales 30.jpg](https://commons.wikimedia.org/wiki/File:Castell_Dolbadarn_-_Welsh_built_castle_near_Llanberis%2C_Gwynedd%2C_Wales_30.jpg) by Llywelyn2000, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Resized, converted to WebP and stripped of metadata. Display crop varies. The WebP is distributed under the same licence.
