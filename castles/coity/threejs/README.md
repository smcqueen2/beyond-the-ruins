# Coity Castle around 1500 · second reconstruction pass

[Open the viewer](Coity.html) · [Modelling brief](../README.md) · [Measurements and modelling decisions](../evidence/README.md#second-3d-pass--2026-12-17)

![The western outer ward and the raised eastern enclosure in the second reconstruction](review/Coity.webp)

Open `Coity.html` directly from a local copy of the repository in a WebGL 2 browser. Drag to orbit and scroll or pinch to zoom. Choose **Keep undercroft** to inspect the reconstructed vault. **Play west approach** gives a 22-second view from outside the west gate to inside the inner ward. Press Escape or **Stop west approach** to inspect the current view.

- **Highlight inferred details** marks the selected masonry, vault completions, roofs and crossings in ochre.
- **Chapel roof** compares the earlier lower gable and the default later gable on the same c.1500 walls. **Show inferred roofs** toggles both profiles and the other roofs.

## What carries over from Ogmore

The scene follows Ogmore’s metric local grid, sampled LiDAR terrain, procedural masonry and roofs, reusable surface maps, fixed review cameras and standalone Three.js build. Coity’s geometry is new. Local coordinates use British National Grid metres east and north from **E 292300, N 181500**. Scene heights are relative to **65 m** in the source DTM. A 1 m mesh covers the castle and immediate approaches, with coarser spacing towards the horizon. The terrain represents the current site.

| Source | What to edit |
| --- | --- |
| [Layout.json](src/Layout.json) | Curtain centrelines, footprints, working wall heights and approach |
| [architecture.js](src/architecture.js) | Ward walls and evidence-group assembly |
| [surveyed-buildings.js](src/surveyed-buildings.js) | Keep and vaults, gate façades and passages, chapel east end |
| [ground.js](src/ground.js) | Terrain interpolation and path colours |
| [app.js](src/app.js) | Views, route playback, lighting and tree belts |

The site stays **in progress**. The second pass uses reproduced Royal Commission measured drawings and surviving fabric photographs. The lost upper fabric, roof profiles and medieval threshold levels remain provisional.

## Rebuild

From this directory, with Node.js 24:

```sh
npm ci
npm run build
```

The build reads the packed ground in `assets/ground.bin` and downsizes existing maps from Ogmore’s Three.js assets. It writes `Coity.html`. To regenerate the packed ground, obtain the linked SS9281 DTM and pass it to `python3 sample-ground.py /path/to/wg_del_21_292181_20220113dtm.tif` with Rasterio and NumPy installed. The sample coordinates use the centres of the source raster cells. The output contains two grid dimensions and coordinate axes in half-metres, followed by signed little-endian centimetres relative to the vertical origin.

## Credits

- Welsh Government LiDAR via DataMapWales, tile **SS9281**, DTM and DSM acquired **2022-01-13**. The model includes a subset of the DTM, with varying grid spacing and centimetre quantization. The DSM was consulted for alignment. Contains public sector information licensed under the Open Government Licence v3.0. [Tile catalogue](https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023) · [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)
- Cadw’s ground plan was used as a visual reference for the working footprint. The drawing is available from [People’s Collection Wales](https://www.peoplescollection.wales/items/575074).
- Charlotte Baglioni’s **Old Stone Wall** and **Leafy Grass**, Rob Tuytel’s **Medieval Wood** and **Roof Slates 03**, and Greg Zaal and Jarod Guest’s **Kloppenheim 03 Pure Sky**. The reduced maps are built from the same CC0 sources used for Ogmore. [Ogmore map credits and source files](../../ogmore/threejs/assets/credits.json) · [Poly Haven licence](https://polyhaven.com/license)
- Three.js and OrbitControls are covered by the [MIT licence](THREE-LICENSE.txt).
