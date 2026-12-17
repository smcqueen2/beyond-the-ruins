# Coity Castle around 1500 · first reconstruction pass

[Open the viewer](Coity.html) · [Modelling brief](../README.md) · [Historical evidence and decisions](../evidence/README.md#first-3d-pass--2026-12-17)

![The western outer ward and the raised eastern enclosure in the first reconstruction](review/Coity.webp)

Open `Coity.html` directly from a local copy of the repository in a WebGL 2 browser. The model, terrain and materials are embedded. Drag to orbit and scroll or pinch to zoom. Pick one of five viewpoints to jump to a building or see both wards. **Play west approach** gives a 22-second view from outside the west gate to inside the inner ward. Press Escape or **Stop west approach** to inspect the current view. Clear **Show inferred roofs** to inspect the underlying massing.

## What carries over from Ogmore

The scene follows Ogmore’s metric local grid, sampled LiDAR terrain, procedural masonry and roofs, reusable surface maps, fixed review cameras and standalone Three.js build. Coity’s geometry is new. Local coordinates use British National Grid metres east and north from **E 292300, N 181500**. Scene heights are relative to **65 m** in the source DTM. A 1 m mesh covers the castle and immediate approaches, with coarser spacing towards the horizon. The terrain represents the current site.

| Source | What to edit |
| --- | --- |
| [Layout.json](src/Layout.json) | Curtain centrelines, footprints, working wall heights and approach |
| [architecture.js](src/architecture.js) | Gate passages, feature groups identified by the evidence IDs, masonry and inferred roofs |
| [ground.js](src/ground.js) | Terrain interpolation and path colours |
| [app.js](src/app.js) | Views, route playback, lighting and tree belts |

The site stays **in progress**. The late medieval arrangement is the editorial target. A measured survey is still needed to refine the model’s registration, missing heights, roofs and threshold levels. Exterior envelopes are the focus of this pass.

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
