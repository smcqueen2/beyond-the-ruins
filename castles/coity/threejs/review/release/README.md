# Coity Castle · photorealism release

**2026-12-17** · Passes 8–10 add the landscape, Cycles daylight and the final interactive review. [Open the viewer](../../Coity.html) · [Compare with Pass 7](../../Review.html#release-review) · [Lighting and motion](../../Review.html#release-light) · [Evidence and uncertainties](../../../evidence/pass-8-10-landscape-and-light.md)

## Landscape and daylight

The ditch and banks carry forward the modern terrain. The ground treatment follows the routes between the modelled entrances, with local paving, gravel and compacted earth meeting the turf. Foliage follows the ground, with finer leaves and undergrowth near the approaches and simpler trees towards the horizon. Optional breeze is off by default. The barn supplies are also optional and carry the inferred evidence treatment.

Blender Cycles 4.5.0 used 128 samples and four bounces. The 768 × 824 atlas contains 569 close-range gate charts, a continuous 140 × 77 m ground chart and a two-height grid with 1,130 traced directional samples across both wards and the ditch. Cycles traced against 2,286,190 context triangles and 77,280 ground receiver triangles. The exported PNG is **530,687 bytes** and the bake took **30.81 seconds** on the M4 Pro. The ward grid gives broad outdoor fill and the gate retains high-resolution shading through the arches and over the sills. The two keep vaults retain the local aperture and inspection lights. The viewer combines compatible baked daylight with live direct sun and shadows. [Atlas manifest](../../bake/daylight.json)

Choose **Daylight** with the default roofs and clear evidence and supply controls to use the bake. **Diffuse light**, **Raking sun**, the alternative chapel, hidden roofs, highlighted evidence and visible supplies use live light. Ground tracks, vegetation, crossing levels, paving placement and optional supplies remain illustrative. [Viewer controls](../../README.md) · [Historical evidence](../../../evidence/README.md)

## Matched views and playback

The gallery uses the published Pass 7 file at revision `46e893cd24c59063cc7694b102eec126b4d4e6ba`, SHA-256 `840a2fb299d4f3d3e8b6a18f21cf61a2efdb6d5e7b9f9a20cb63840a0566fcbb`. Both releases use the same lens, exposure and named cameras in the six matched views. The gallery also compares live and baked lighting within the release, and shows the barn with and without supplies under the same live light. The locked and moving ditch clips run through the same four seconds of breeze. [Full gallery](../../Review.html#release-review) · [Capture settings and frame samples](capture.json)

Coity and Ogmore use the same approach to close stone relief, rooted vegetation and bounced light. The matched review shows the improvement over Coity Pass 7. Ogmore’s close views still show richer stone irregularity, and its aerial views have denser vegetation and more varied ground cover. [Ogmore review](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Review.html)

## Desktop and touch measurements

Chrome **159.0.8154.59** used ANGLE Metal on the **Apple M4 Pro**. The desktop drawing buffer was **1390 × 634**. The **393 × 852** simulated touch viewport used a **615 × 801** buffer. The standalone file is **3,459,440 bytes** with SHA-256 `096fc4f372b2c14abcf825a9435d89b812b6d84fece5eff8992a1539e79d54a6`. Median first draw was **1,182 ms** from a local file in three fresh browser contexts, compared with **1,008 ms** in the Pass 7 benchmark. The touch viewport submitted its first draw in **1,161 ms**.

| Viewport and move | Median interval | p95 interval | Median draw calls | p95 draw calls |
| --- | ---: | ---: | ---: | ---: |
| Desktop · portal traverse | 16.7 ms | 16.7–16.8 ms | 259 | 261 |
| Desktop · full west approach | 16.7 ms | 16.7 ms | 217 | 272 |
| Simulated touch · portal traverse | 16.7 ms | 16.7 ms | 162 | 163 |
| Simulated touch · full west approach | 16.7 ms | 16.7 ms | 167 | 256 |

The test records browser frame-submission intervals. It uses the same hardware-accelerated Mac for both viewports and full still resolution throughout the measured routes. The built-in west walk can reduce drawing resolution under load and restores its normal resolution when playback stops. A physical handset was unavailable. The 50 ms handset target remains unverified.

The image at the instrumented portal matched the standalone viewer pixel for pixel. Clearance checks found the west route clear at eye height and 0.28 m either side, open routes through all four entrances, and no modern terrain overlap or step between the north-east sill and first bridge board across the tested positions. The direct file opens offline with no network fetches and falls back to live lighting if the atlas is absent or invalid.

## Reproduce

Install the Coity and Ogmore viewer dependencies with `npm ci` in each `threejs` directory. Run from the repository root with Chrome and FFmpeg with `libx264`. Set `BLENDER` and `FFMPEG` to the executable paths when they are outside the command path.

```sh
mkdir -p _build/coity-final
node castles/coity/threejs/tools/export-gate.mjs _build/coity-final/scene.json
"${BLENDER:-blender}" --background --factory-startup --python-exit-code 1 \
  --python castles/coity/threejs/tools/bake-gate.py -- \
  _build/coity-final/scene.json castles/coity/threejs/bake 28 128 4
npm run build --prefix castles/coity/threejs
node castles/coity/threejs/tools/capture-baseline.mjs --final
```

See the [viewer credits](../../README.md#credits) for Welsh Government LiDAR, the CC0 maps and Three.js.
