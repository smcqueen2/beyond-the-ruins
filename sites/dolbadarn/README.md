# Dolbadarn Castle · Castell Dolbadarn

A study of the Welsh princely castle around 1260. The central question is how a household could live on two raised floors inside one round tower. The surviving stone tells us more about the climb from room to room than about the lost roof. This is an in-progress model for historical and visual review.

## Ground and scale

Use the north arrow, 10 m bar, 30 ft bar and coloured key in [Cadw’s ground plan, fig. 62, printed p. 176 in Charles Ryder’s 2011 thesis](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=185). The [1954 HMSO plan by St J. O’Neill](https://commons.wikimedia.org/wiki/File:Dolbardarn_castle_plan.png) provides a second visual check of the irregular outline and stair position. The reproduction is rotated and lacks scale and north. Neither drawing has been traced or reproduced here.

Local coordinates are metres east, north, elevation. The keep centre is (0, 0), with the courtyard at an illustrative 24 m above model datum. The terrain uses National Grid 258603, 359793 from [Cadw 21854, Location](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) as a nominal origin. That record lies 12 m east and 13 m south of the scheduled monument point at 258591, 359806. Neither is demonstrably the centre of the tower. The approximate public map marker follows [CN066 as converted by Ancient Monuments](https://ancientmonuments.uk/129403-dolbadarn-castle-llanberis). For the point data see [the project’s Cadw attribution](../../docs/ruin-locations.md).

| Check relative to the keep | Visual reading of fig. 62 in metres | Working centre in metres |
| --- | --- | --- |
| Hall | −11, 38 | −10.85, 37.92 |
| West tower | −16, 18 | −16.45, 18.47 |
| South tower | −18, −21 | −18.36, −21.34 |
| Later eastern building | 8, 18 | 8.22, 17.38 |

These are drawing estimates within several metres. Decimal detail supports construction, with no claim to survey accuracy. A measured third control and independent residuals remain outstanding. The hall is modelled on 16 × 8.6 m centrelines. The 12.5 m drum and approximately 3.6 m sill are compatible with the plan and [Medieval Heritage, Architecture](https://medievalheritage.eu/en/main-page/heritage/wales/dolbadarn-castle/). The plan scale suggests about 80 m along the summit, substantially more than the 45 m reported there. The plan takes priority. The tower wall is about 2 m thick. Its broken crown ranges around 14–15 m against Cadw’s estimates of 14.5 and 15.2 m.

## Evidence behind the stops

| Stops | Source and interpretation |
| --- | --- |
| pass, slabs | [Cadw visitor account](https://cadw.gov.wales/visit/places-to-visit/castell-dolbadarn?lang=en) and [scheduled monument CN066, Description](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2428&lang=en) support the inland route, grazing and contrasting slate construction. The western break is a possible approach. An opening in the north-east may have led through the hall. A gatehouse cannot be placed confidently. |
| hall, thread | [Fig. 62](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=185) and [Coflein NPRN 93541](https://coflein.gov.uk/en/sites/93541) place the hall and perimeter before the round tower, probably added in the 1230s under Llywelyn ap Iorwerth. [The listing, History](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) reverses this and allows English outer buildings. We follow the phased plan provisionally. The schedule and Coflein share similar wording and should not be counted as independent testimony. The central hearth and single storey follow [Ryder, pp. 179–80](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=188). The roof structure, outer heights and domestic furnishings are conjecture. |
| threshold | [21854, Exterior](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) locates the entrance to the north-west. [Ryder, p. 177](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=186) describes it facing north towards the hall. The model follows the diagram, opening north above curved steps. Ryder describes possible medieval replacement stone steps while the listing calls the wide flight twentieth-century. The earlier timber approach follows CN066. Its duration, rail and exact curve are uncertain. Both arches use the viewer’s simplified arch profile. |
| sockets | [Ryder, p. 178 and fig. 63](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=187) and [Coflein, interior](https://coflein.gov.uk/en/sites/93541) describe sockets, fireplaces and access below the floor. The hatch interrupts the first floor, with shorter beams around it. Dark flush patches stand for sockets in the present view. Furniture, fireplace shape, socket spacing, angular positions and the ladder are interpretations. |
| turn | [Ryder, pp. 178–79, n. 475](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=187) records 19 steps, then two straight steps to a landing. The model uses 0.19 m rises within his observed range. Three steps lead towards the second winding flight. It climbs clockwise for 22 steps to roof access and ten more towards the wall walk. The width changes from about 0.85 to 0.64 m. Individual tread angles, centres and regularised rises remain uncertain, especially where repairs may affect the evidence. |
| seats | [Ryder, p. 179](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=188) describes four upper windows with seats and the projecting latrine. [CN066](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2428&lang=en) treats Owain’s imprisonment in the keep as probable. There is no secure attribution to any room. |
| timber | [21854, History](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) records timber taken to Caernarfon in 1284. [Fig. 62](https://castellscatalans.cat/documents/The_spiral_stair_origins_and_role.pdf#page=185) dates the east building to the late thirteenth or early fourteenth century. Only its low remains appear today. A continuous wall beneath the later building is conjectural. Attribution of individual removed beams to the hall is uncertain. |

## Review, rights and limits

Check `turn` under the same light in both eras. In the first shading trial the upper steps merged into the dark stair pocket, particularly in the present-day model. The two lighter tints on the treads suggest wear and help separate the leading edges. Their colours and the pattern of wear are artistic choices. The change leaves the layout, levels and rise of each step in the interpretation above intact.

From the project root use Node.js 24.

```sh
node scripts/reconstructions/dolbadarn.mjs
node scripts/reconstructions/dolbadarn.mjs --check
npm run site:check -- dolbadarn
npm run site:preview -- dolbadarn
```

The script validates both model files, guide keys and catalogue metadata. It tests camera positions at three distances, plus three parallel eye-height paths through the hall and the raised door in both eras. These are solid-volume checks, not proof of visibility. Check all nine paired cameras, stair contacts, roof supports, window seats, thresholds and skyline by eye. The two winding stairs are schematic. Their turns, overhead clearance and the ruined roof access require a measured section and physical inspection before any walkable route is claimed. The listing refers to RCAHMW, Caernarvonshire II (1960), no. 1132, pp. 165–68. That source has yet to be checked.

The heightfield and groves are original scenery. The surrounding slopes, lake shores, water heights and planting are approximate. Modern quarrying, roads, railways and settlement are outside the model. No terrain survey or image was imported. The viewer reuses the [shared CC0 texture collection](../../castles/ogmore/threejs/assets/credits.json). Illustrations from Cadw, Coflein and the thesis remain with their respective providers. Original content follows [CC BY-SA 4.0](../../LICENSE-CONTENT.md) and code [MIT](../../LICENSE).

OpenAI Codex assisted with research, reading the plans, writing the guide and constructing the model. Source comparison on 28–29 December 2026 was AI-assisted. An AI-assisted review of the first nine matched pairs on desktop and emulated phone informed changes to the skyline, landing supports, sockets and framing. Fresh captures, human verification and real-device testing are still required.

## Catalogue photograph

[Castell Dolbadarn - Welsh built castle near Llanberis, Gwynedd, Wales 30.jpg](https://commons.wikimedia.org/wiki/File:Castell_Dolbadarn_-_Welsh_built_castle_near_Llanberis%2C_Gwynedd%2C_Wales_30.jpg) by Llywelyn2000, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Resized, converted to WebP and stripped of metadata. Display crop varies. The WebP is distributed under the same licence.
