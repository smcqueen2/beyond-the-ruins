# Where the map pins come from

Each pin identifies a ruin. The catalogue labels generalised locations as approximate. Entrances, parking and public access can be elsewhere.

## Adding a ruin

Set `location` in [the site record](authoring.md) at `sites/<id>/site.json` or, for the founding tours, in [the catalogue](../assets/ruins.js). Use WGS 84 decimal degrees (EPSG:4326), with negative values south of the equator or west of Greenwich. For example, Ogmore Castle has `location: { lat: 51.48059, lng: -3.61151 }`. The map reads this field directly.

Check the monument name and locality against a reliable source and record the source and any attribution here. If the source uses a local grid, convert it to WGS 84 first. Check the pin at close zoom, then run `npm run site:check -- <id>` for a site folder or `node scripts/check-catalogue.mjs` for a founding tour.

The optional `catalogue.overview` sets the opening extent, currently Wales. Its two corners are `[[south, west], [north, east]]` in degrees. As soon as a site falls outside that extent, the map fits the whole collection automatically. Selecting an area always fits its own results.

## Wales

Designated Historic Asset GIS Data, The Welsh Historic Environment Service (Cadw), 27 December 2026, licensed under the [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). See the metadata for [listed buildings](https://datamap.gov.wales/layers/inspire-wg%3ACadw_ListedBuildings/metadata_detail) and [scheduled monuments](https://datamap.gov.wales/layers/inspire-wg%3ACadw_SAM/metadata_detail).

The table gives British National Grid metres (EPSG:27700). The conversion used PROJ with the OSTN15 grid and rounded the result to five decimal places. This preserves the reference points without implying survey accuracy. The Dolbadarn and Newport points come from the Location sections of Cadw’s listed building records, checked on 30 December 2026.

Cadw lists [Kenfig Castle and the medieval town together](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2235&lang=en). The pin uses the castle's own grid reference, about 125 metres north of the combined record. It agrees with [Coflein's entry for the castle](https://coflein.gov.uk/en/sites/300455) to within eight metres and with [GeoNames](https://www.geonames.org/6287065/kenfig-castle.html).

| Ruin | Easting | Northing | Source |
| --- | ---: | ---: | --- |
| Candleston Castle | 287136 | 177252 | [Cadw listing 11230](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11230&lang=en) |
| Carreg Cennen Castle | 266814 | 219093 | [Cadw listing 20923](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=20923&lang=en) |
| Castell y Bere | 266779 | 308550 | [Cadw monument 2458](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2458&lang=en) |
| Chepstow Castle | 353330 | 194113 | [Cadw listing 2475](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2475&lang=en) |
| Cilgerran Castle | 219498 | 243135 | [Cadw listing 14491](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=14491&lang=en) |
| Coity Castle | 292310 | 181503 | [Cadw listing 11254](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254&lang=en) |
| Criccieth Castle | 249988 | 337731 | [Cadw listing 4396](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=4396&lang=en) |
| Denbigh Castle | 305163 | 365811 | [Cadw listing 968](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=968&lang=en) |
| Dinefwr Castle | 261149 | 221730 | [Cadw listing 11117](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11117&lang=en) |
| Dolbadarn Castle | 258603 | 359793 | [Cadw listing 21854](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21854&lang=en) |
| Dolforwyn Castle | 315194 | 295030 | [Cadw listing 7550](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=7550&lang=en) |
| Dolwyddelan Castle | 272194 | 352329 | [Cadw listing 18253](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=18253&lang=en) |
| Flint Castle | 324708 | 373344 | [Cadw listing 16403](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=16403&lang=en) |
| Grosmont Castle | 340532 | 224454 | [Cadw listing 1949](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=1949&lang=en) |
| Harlech Castle | 258110 | 331240 | [Cadw listing 25500](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=25500&lang=en) |
| Kenfig Castle | 280090 | 182690 | [Gatehouse SS80098269](https://gatehouse-gazetteer.info/Welshsites/406.html) |
| Kidwelly Castle | 240897 | 207049 | [Cadw listing 11876](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11876&lang=en) |
| Laugharne Castle | 230217 | 210752 | [Cadw listing 9653](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=9653&lang=en) |
| Llanblethian Castle | 298910 | 174177 | [Cadw listing 13146](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=13146&lang=en) |
| Montgomery Castle | 322152 | 296800 | [Cadw listing 7947](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=7947&lang=en) |
| Newcastle Castle | 290224 | 180078 | [Cadw listing 11313](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11313&lang=en) |
| Newport Castle | 331162 | 188449 | [Cadw listing 2997](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2997&lang=en) |
| Ogmore Castle | 288191 | 176969 | [Cadw listing 21793](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793&lang=en) |
| Pennard Castle | 254403 | 188505 | [Cadw listing 11539](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11539&lang=en) |
| Raglan Castle | 341433 | 208324 | [Cadw listing 2101](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2101&lang=en) |
| Rhuddlan Castle | 302489 | 377913 | [Cadw listing 14977](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=14977&lang=en) |
| Skenfrith Castle | 345700 | 220262 | [Cadw listing 2083](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2083&lang=en) |
| Swansea Castle | 265716 | 193067 | [Cadw listing 11568](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11568&lang=en) |
| Tenby Castle | 213777 | 200526 | [Cadw listing 6111](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=6111&lang=en) |
| White Castle | 337956 | 216754 | [Cadw listing 2079](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2079&lang=en) |
