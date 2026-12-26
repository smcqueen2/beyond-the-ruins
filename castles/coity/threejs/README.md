# Coity Castle around 1500 · photorealism release

[Visual assessment and next six passes](Visual-plan.md) · Coity and Ogmore comparisons, gate study and review criteria.

[Open the viewer](Coity.html) · [Compare with Pass 7](Review.html#release-review) · [Build and performance](review/release/README.md) · [Modelling brief](../README.md) · [Evidence and modelling decisions](../evidence/README.md) · [Photorealism plan](Photorealism-plan.md)

![Coity’s wards, ditch and west approach](review/release/overview.webp)

Open `Coity.html` directly from a local copy of the repository in a WebGL 2 browser. Drag to orbit and scroll or pinch to zoom. Choose **Keep undercroft** to inspect the reconstructed vault. **Play west approach** gives a 22-second view from outside the west gate to inside the inner ward. Press Escape or **Stop west approach** to inspect the current view.

- **North-east gate close-up**, **North-east gate passage** and **North-east gate from the ward** show both openings and their connected reveals. Try **Raking sun** for relief and **Diffuse light** for material colour.
- **Baked daylight** adds Cycles skylight and bounce to the gate, the ground across both wards and the ditch, and the exposed facing within the probe grid. Other presets, alternative or hidden roofs, evidence highlighting and barn supplies use live light. [Matched lighting views](Review.html#release-light)
- **Keep undercroft** and **Upper keep vault** show the difference between the heavy plain ribs and the chamfered ribs above. **Vault inspection light** adds a local light for examining the ribs and piers.
- **Highlight inferred details** marks the selected masonry, vault completions, gate fittings, roofs and crossings in ochre.
- **Chapel roof** compares the earlier lower gable and the default later gable on the same c.1500 walls. **Show inferred roofs** toggles both profiles and the other roofs.
- **North-east ditch** shows the bank and timber crossing at ground level. **Breeze** animates the foliage. **Barn supplies** adds an illustrative timber stack and cask. Both are off initially.

## What carries over from Ogmore

Coity now uses Ogmore’s depth-based contact shading to ground the wall feet, ribs and passage stones. The finish varies across the sandstone, with quieter grain on the dressings. The gate rubble tapers under the corner stones. Compare [the inner arch](Coity.html#gate-reverse) with [the previous finish](Coity.html?finish=plain#gate-reverse), or compare [the outer arch](Coity.html#portal) with [the same view before treatment](Coity.html?finish=plain#portal). Both use the same camera and daylight atlas. The tone and amount of weathering are illustrative.

The corner adjustment affects the outer few centimetres of rubble only. The original wall remains the indirect-light proxy. It leaves the surveyed passage, threshold, gate charts and terrain unchanged. Devices without floating-point colour attachments use direct rendering with the stone treatment. The previous finish is available on all devices with `?finish=plain`.

The scene follows Ogmore’s metric local grid, sampled LiDAR terrain, procedural masonry and roofs, reusable surface maps, fixed review cameras and standalone Three.js build. Coity’s geometry is new. Local coordinates use British National Grid metres east and north from **E 292300, N 181500**. Scene heights are relative to **65 m** in the source DTM. A 1 m mesh covers the castle and immediate approaches, with coarser spacing towards the horizon. The terrain represents the current site.

| Source | What to edit |
| --- | --- |
| [Layout.json](src/Layout.json) | Curtain centrelines, footprints, working wall heights and approach |
| [architecture.js](src/architecture.js) | Ward walls and evidence-group assembly |
| [surveyed-buildings.js](src/surveyed-buildings.js) | Keep and vaults, gate façades and passages, chapel east end |
| [north-east-gate.js](src/north-east-gate.js) | Portal profiles, passage, sill and timber crossing |
| [gate-light.js](src/gate-light.js) | Local gate charts, contiguous ground chart and exterior light probes |
| [finish.js](src/finish.js) | Contact shadows, gate corners and sandstone variation |
| [facing.js](src/facing.js) and [slate.js](src/slate.js) | Opening-aware facing courses and overlapping roof slates |
| [ground.js](src/ground.js) and [landscape-detail.js](src/landscape-detail.js) | Modern terrain, illustrative wear and paving, rooted vegetation |
| [app.js](src/app.js) and [sky.js](src/sky.js) | Views, route playback, lighting and matching sky |

The historical reconstruction stays **in progress** in the catalogue. Reproduced Royal Commission measured drawings and photographs of the surviving fabric guide the massing and close-up detail. Stone courses and slate laying are representative. Lost upper fabric, timber fittings, roof profiles and medieval threshold levels remain provisional.

## Rebuild

From this directory, with Node.js 24:

```sh
npm ci
npm run build
```

The build reads the packed ground in `assets/ground.bin`, downsizes existing maps from Ogmore’s Three.js assets and bundles the [coursing routine used for Newcastle](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/newcastle/threejs/src/facing.js). It writes `Coity.html`. To regenerate the packed ground, obtain the linked SS9281 DTM and pass it to `python3 sample-ground.py /path/to/wg_del_21_292181_20220113dtm.tif` with Rasterio and NumPy installed. The sample coordinates use the centres of the source raster cells. The output contains two grid dimensions and coordinate axes in half-metres, followed by signed little-endian centimetres relative to the vertical origin.

## Credits

- Welsh Government LiDAR via DataMapWales, tile **SS9281**, DTM and DSM acquired **2022-01-13**. The model includes a subset of the DTM, with varying grid spacing and centimetre quantization. The DSM was consulted for alignment. Contains public sector information licensed under the Open Government Licence v3.0. [Tile catalogue](https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023) · [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)
- Cadw’s ground plan was used as a visual reference for the working footprint. The drawing is available from [People’s Collection Wales](https://www.peoplescollection.wales/items/575074).
- Charlotte Baglioni’s **Old Stone Wall** and **Leafy Grass**, Rob Tuytel’s **Medieval Wood**, **Roof Slates 03** and **White Plaster Rough 01**, Greg Zaal and Jarod Guest’s **Kloppenheim 03 Pure Sky**, and eye-candy.xyz’s **Stony Dirt Path**. The reduced maps use the same CC0 sources as Ogmore. The plaster image is desaturated and lightened for fine surface grain. [Ogmore map credits and source files](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/assets/credits.json) · [Poly Haven licence](https://polyhaven.com/license)
- Three.js and OrbitControls are covered by the [MIT licence](THREE-LICENSE.txt).
