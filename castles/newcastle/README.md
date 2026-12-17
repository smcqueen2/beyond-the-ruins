# Newcastle Castle, Bridgend · c. 1190

[Explore the south front](threejs/Newcastle.html#south) · [Inspect the south gateway](threejs/Newcastle.html#gateway) · [Orbit the castle](threejs/Newcastle.html)

The scene shows the late 12th-century stone ward on Newcastle Hill. Around 1190 is an illustrative date for that phase. The exact date of completion and the patron for each part remain uncertain. [Cadw scheduled monument GM063](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354) · [RCAHMW site record](https://coflein.gov.uk/en/sites/93036)

## Explore the second pass

Open `threejs/Newcastle.html` in a WebGL 2 browser. The viewer works offline. Drag to orbit, and scroll or pinch to zoom. Select a fixed view or choose **Walk through the gate** to move from the south approach into the ward. The walk jumps to the ward when reduced motion is enabled.

Choose **South front** to see the tower base and adjoining gateway together. Use **South gateway** to inspect the recessed arches and carved jambs. Switch between **Raking sun** and **Overcast** to compare the stonework from the same view.

Turn off **Reconstructed masonry** to inspect the lower masonry envelope and gateway. Turn on **Recorded foundations** to see the north and east traces from the plan. The lower envelope generalises surviving fabric and the foundation overlay compares recorded positions across periods.

The second pass checks the south front against the scaled Royal Commission section and surviving fabric. It narrows the portal, revises the arch profiles and strengthens the tower’s battered plinth. The south front uses individual bevelled masonry courses and Ogmore’s stone maps. The tower top, parapets and earth approach remain provisional. [South front survey and proportions](evidence/README.md#second-pass-south-gateway-and-tower) · [Historical confidence](evidence/README.md#historical-confidence)

## Rebuild

From the repository root, use Ogmore’s pinned build dependencies.

```sh
npm --prefix castles/ogmore/threejs ci
node castles/newcastle/threejs/build.mjs
```

The build embeds the Three.js runtime, terrain and material maps in `Newcastle.html`. Edit [Layout.json](threejs/src/Layout.json) to adjust plan points, the gate, towers and terrain bounds. The committed terrain crop is sufficient for the viewer build. To regenerate it from the [source DTM GeoTIFF](https://dmwproductionblob.blob.core.windows.net/lidar-zips/2020-22/dtm/wg_del_21_290180_20220113dtm.tif), install `tifffile`, `numpy` and `imagecodecs` in a Python environment and run `python castles/newcastle/threejs/tools/crop-terrain.py /path/to/SS9080-dtm.tif`.

## Evidence and credits

- [Evidence and modelling notes](evidence/README.md) record phases, historical confidence, sources and survey gaps.
- [Ward schematic](evidence/ward-plan.svg) · [Gateway schematic](evidence/south-gateway.svg) show relationships and the features to measure.
- The working footprint uses B. H. St. J. O’Neil and H. J. Randall’s public-domain Ministry of Works guidebook plan. [1949 plan and reuse terms](https://commons.wikimedia.org/wiki/File:Newcastle_Bridgend_Plan.jpg)
- Terrain contains public sector information from Welsh Government and Natural Resources Wales through DataMapWales, licensed under OGL v3.0. [LiDAR tile catalogue](https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023/metadata_detail) · [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)
- The viewer reuses Ogmore’s CC0 stone, grass, path and sky maps. The close stonework uses the **Rock Pitted Mossy** map with colour adjusted for Sutton stone. [Poly Haven asset credits](../ogmore/threejs/assets/credits.json) · [Three.js and OrbitControls MIT licence](threejs/THREE-LICENSE.txt)
