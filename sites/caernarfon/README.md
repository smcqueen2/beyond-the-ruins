# Castell Caernarfon · around 1325

This is a study of the castle at the end of a long campaign, with both great gates still incomplete. The comparison uses standing remains, including work by restorers. It omits most of the surrounding town, visitor buildings, paths and modern quayside. Neither view should be used for navigation or measurement.

## Evidence reviewed on 28 December 2026

| Reference | What it supports | Limits in this model |
| --- | --- | --- |
| [Cadw CN079](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3417&lang=en), Description | Earlier Welsh occupation, the 1283 campaign of conquest and government, interruption and renewal, ward contents, three turrets and the western eagle. | No assertion that the lieutenant lived here at this date. No reconstructed carved programme. |
| [Cadw 3814](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=3814&lang=en), History, Exterior | Building after the 1294 rising, Eagle Tower completion in 1316–17, upper King’s Gate in 1321, unfinished work around 1330. Kitchen cauldron seats, well projection, Queen’s Tower chimney shafts, paired openings, tank over a hexagonal room, exposed bedrock, high Queen’s Gate and modern arched bridge. | The model shares broad restored forms between eras. Window locations, mouldings, parapet rhythm and strips of colour are interpretations. The projecting shaft and turrets are simplified. |
| [Cadw’s bilingual visitor plan](https://cadw.gov.wales/sites/default/files/2019-05/Caernarfonsafetyleaflet2012_EN_CY.pdf#page=2), p. 2 | Relative position of towers, gateways, ditch, ward outlines, the hall site and north arrow. | Used to check topology by eye. No tracing, copied artwork or implied survey registration. |
| [World Heritage management plan](https://coflein.gov.uk/media/310/730/629661.pdf#page=190), CA1.2.1–2, pp. 17–19 and [CA1.2.3](https://coflein.gov.uk/media/310/730/629661.pdf#page=192), pp. 19–20 | Upper ward mound removed in the nineteenth century, repaired tower tops and wall walks, constrained site, wall thickness, defensive galleries, unfinished approach and use of limestone and sandstone. | The suggested outside ramp to the Queen’s Gate and a complete cross-wall are omitted. No reconstruction of the full galleries. |
| [Philip Poucher, Archaeology Wales 1191, January 2014](https://www.walesher1974.org/her/groups/GAT/media/Non_GAT_Reports/AWreport_1191_compressed.pdf#page=2), §§2, 5.2 and 6, figs 2–3 | The alignment of the King’s Gate passage, a groove in the masonry at trench 2, modern disturbance and an incomplete rear. | The excavated approach and the more elaborate design described in the management plan need distinguishing. One raised grille indicates the mechanism, not the historical total. The indexed report was readable, but a direct request encountered an expired certificate. The public guide relies on Cadw and the management plan. |
| [Heneb GAT3095](https://archwilio.org.uk/her/chi3/report/page.php?watprn=GAT3095), hall entries and Taylor’s account (1952) | Caution over construction of the great hall and the traditional association of the Eagle Tower with Edward II’s birth. | The timber lodging is a plausible alternative. The birth room cannot be identified from this model. |
| [Cadw and Salford Archaeology](https://cadw.gov.wales/about-us/news/largest-ever-excavation-castell-caernarfon-offers-new-clues-about-sites-history), 3 February 2021 | Newly identified foundations prompted questions about the lower ward markings. | This announcement records a question, not a definitive redrawing of the hall. |
| [Medieval Heritage](https://medievalheritage.eu/en/main-page/heritage/wales/caernarfon-castle/), Architecture, curtains, Eagle Tower, Well Tower, kitchens and hall | Secondary checks on relative heights, hall length and provision of water to the kitchen. | These dimensions need checking against primary survey records. Where accounts differ on completion of the Queen’s Gate approach, the model follows Cadw’s caution. |
| [Cadw visitor overview](https://cadw.gov.wales/visit/places-to-visit/castell-caernarfon?lang=en) | Castle, town walls and quay built as a connected project. | The timber landing is an illustration. Its site, structure, cargo and shoreline are conjectural. |

## Geometry and uncertainty

The [generator](../../scripts/reconstructions/caernarfon.mjs) uses local metres. The long axis runs approximately 16° north of east. The nominal centre follows the CN079 reference point at 247787, 362663 in British National Grid. The public map pin follows [the listed building coordinates](https://britishlistedbuildings.co.uk/300003814-caernarfon-castle-caernarfon/maps) and is approximate. The relief grid is an original illustration on a 2.5 m sample interval. Its zero is local to the model and has no connection to an Ordnance Datum height.

The management plan’s 175 by 71 m describes the available site, not measured outside faces. The model occupies roughly 160 by 60 m along its own axes. A 4.1 m river curtain allows for the published minimum of 3.7 m. Its parapet reaches about 18 m above the model foreground. The Eagle Tower’s three projections rise to different heights, the tallest reaching about 39 m. The 30.5 m hall length and approximate tower heights follow secondary estimates. No control-point residuals can be reported without a registered survey.

- **seiont, bands, eagle** test the angular silhouette and the turn of the early coloured courses. No claim of a direct copy of Constantinople is needed. The eagle and the statue at the King’s Gate are abbreviated markers.
- **kings-gate, queens-gate, two-wards** contrast a drawbridge with stonework and a high threshold with the later removal of the mound. The bridge deck, fittings, relative ground levels and contours of the lost mound are estimates.
- **kitchens, cistern** distinguish the known cauldron foundations and tank from their suggested contents. Pots, supports, barrels and kitchen cover are artistic choices.
- **hall, trestles** try one deliberately reversible hypothesis. Windows and footings support a planned hall. Its actual completion, roof, interior finish, furnishings and tableware remain uncertain. The alternative is that much of this space never rose beyond foundations.

The passages through the two main gates and the openings on the court side of the hall are modelled gaps. Narrow loops and most tower windows are surface details. The simplified turrets, approximate bank, schematic steps, incomplete rooms and unmodelled town need further work. Verify both sides of every gate against measured elevations before promoting the entry beyond **in-progress**.

## Rebuild and review

From the repository root with Node 24 and the project dependencies installed, use

```sh
node scripts/reconstructions/caernarfon.mjs
node scripts/reconstructions/caernarfon.mjs --check
npm run site:check -- caernarfon
npm run site:preview -- caernarfon
```

Edit the generator to change geometry or cameras. It writes the scene and terrain, checks all ten camera keys against the guide and uses a fixed seed for rock placement. Compare the same chapter in both eras. Review the bridge and arch junction, contrast between the kitchen seats and vessels, views through the hall, and the edge of the landscape at desktop and phone sizes. Keyboard, touch, reduced motion, lightweight mode and a real phone all need consideration. Passing the code checks cannot establish historical or photographic accuracy.

## Credits

OpenAI Codex assisted with research comparison, writing, geometry, camera choices and automated checks. Human historical, visual and rights review is outstanding. Original writing and model design are offered under [CC BY-SA 4.0](../../LICENSE-CONTENT.md) and source code under [MIT](../../LICENSE). The castle finish uses the project’s existing credited surfaces. No drawings, scans or downloaded terrain are embedded.

[Caernarfon Castle 20160826-4.jpg](https://commons.wikimedia.org/wiki/File:Caernarfon_Castle_20160826-4.jpg) by Suicasmo, photographed 26 August 2016 and uploaded 28 June 2020, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The project cropped the image to exclude visitors, resized it, removed metadata and converted it to WebP. The derivative retains the same licence. See [site.json](site.json) for the display credit.
