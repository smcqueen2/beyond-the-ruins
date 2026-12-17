# Newcastle Castle, Bridgend · c. 1190

[Open the first-pass 3D reconstruction](threejs/Newcastle.html) · [Start at the south gateway](threejs/Newcastle.html#gateway)

The scene shows the late 12th-century stone ward on Newcastle Hill. Around 1190 is an illustrative date for that phase. The exact date of completion and the patron for each part remain uncertain. [Cadw scheduled monument GM063](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354) · [RCAHMW site record](https://coflein.gov.uk/en/sites/93036)

## Explore the first pass

Open `threejs/Newcastle.html` in a WebGL 2 browser. The viewer works offline. Drag to orbit, and scroll or pinch to zoom. Select a fixed view or choose **Walk through the gate** to move from the south approach into the ward. The walk jumps to the ward when reduced motion is enabled.

Turn off **Reconstructed masonry** to inspect the lower masonry envelope and gateway. Turn on **Recorded foundations** to see the north and east traces from the plan. The lower envelope generalises surviving fabric and the foundation overlay compares recorded positions across periods.

The first pass represents the south and west towers, battered curtain and both gateway arches. Parapets, tower tops, slit positions, threshold grading and vegetation are provisional. The identity of the possible keep remains open on the evidence. The viewer leaves the gate clear and the ward largely open for checking the plan and sightlines. [Historical confidence](evidence/README.md#historical-confidence) · [First-pass model decisions](evidence/README.md#first-pass-model-decisions)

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
- The viewer reuses Ogmore’s CC0 stone, grass, path and sky maps. [Poly Haven asset credits](../ogmore/threejs/assets/credits.json) · [Three.js and OrbitControls MIT licence](threejs/THREE-LICENSE.txt)
