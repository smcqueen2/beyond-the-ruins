# The wider landscape

Conwy, Caernarfon, Beaumaris, Oystermouth and Dolbadarn use the modern [DataMapWales ground model](https://datamap.gov.wales/maps/lidar-data-download/) to place their immediate surroundings in a wider valley, coast or estuary. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Welsh Government and Natural Resources Wales. The data credit applies to the extracts here and to the relief derived from them in each site’s terrain.

Both eras share this broad landform. Even bare-earth data can contain later embankments, quays, roads, reclamation and false returns over water. The water surface, vegetation, buildings, offsets and blends are original interpretations. They cannot establish a medieval tide, a surveyed building level or the safety of a route.

| Study and approximate National Grid origin | Unchanged local field to full regional weighting | Treatment of the modern surface |
| --- | --- | --- |
| [Conwy](../../../sites/conwy/README.md) · 278376, 377455 | 133–285 m | Subtract 2 m, open up a diagonal reach towards the opposite bank where the model omits the modern crossings. |
| [Caernarfon](../../../sites/caernarfon/README.md) · 247787, 362663 | 145–280 m | Subtract 2 m. Preserve the interpretation of the Seiont against the castle in the near field. |
| [Beaumaris](../../../sites/beaumaris/README.md) · 260712, 376238 | 138–268 m | Subtract 2.5 m. Keep the supply channel and two different treatments of the moat. |
| [Oystermouth](../../../sites/oystermouth/README.md) · 261325, 188367 | 72–236 m | Subtract 2.5 m and scale the vertical range by 0.49 to suit the locally modelled knoll. |
| [Dolbadarn](../../../sites/dolbadarn/README.md) · 258603, 359793 | 14–54 m, also constrained by distance from the summit | Subtract 104 m. Keep the interpreted crest beneath the walls. Blend from 1.8 to 17.8 m beyond the crest polygon to retain support at its narrow ends. Both lakes share an illustrative level. |

Distances measure the greater of the absolute easting and northing offsets. Placement assumes grid north for the backdrop. Alignment of the castle to its surroundings remains approximate. Heights use the DTM with a chosen shift and a minimum of −2 model metres. The generator interpolates between samples and takes half the central value with the rest shared between four samples 14 m away. Smooth transitions keep the authored ground underneath masonry, soften narrow modern features and return the far edge to datum between 970 and 1,140 m in the haze. Illustrative woodland and its shade follow the outer relief in both eras. Foam, structure contact and close-up scatter stay on the regular inner grid.

## Check or refresh an extract

Ordinary builds and generator checks are offline. Each `*-dtm.json` records its public source URL, blob version, attribution, 301 × 301 sample centres in EPSG:27700, spacing and integer decimetres in row order from the north-west. Coordinates refer to the first sample centre. The source is the [32-bit DTM mosaic](https://dmwproductionblob.blob.core.windows.net/cogs/lidar/wales_dtm_32bit_cog.tif), last modified 4 October 2024. Its 8 m overview is adequate for the distant slopes. No higher-resolution tiles, imagery, oblique photographs or survey drawings are included.

The optional extractor expects Node 24 and curl with byte ranges. It reads the header, small sections of the tile index and the compressed tiles intersecting the square. It requires partial responses, the same source version and the expected projection and encoding. A revised mosaic needs a new check. **Avoid downloading the complete mosaic**, which exceeds 48 GB.

```sh
node scripts/reconstructions/relief/extract.mjs conwy
git diff --stat -- scripts/reconstructions/relief/conwy-dtm.json
node scripts/reconstructions/conwy.mjs --check
```

Substitute the other site ids one at a time. Recheck the source credit, inner supports, skyline, shoreline and era switch against the previous matched frames before accepting a different extract. The [shared geometry tests](../../heritage/test.mjs) cover ring order, triangle orientation, coverage, interpolation and the grid boundary.
