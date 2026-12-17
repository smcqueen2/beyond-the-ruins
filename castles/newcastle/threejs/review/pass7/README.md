# Newcastle Castle Pass 7 · reflected light in the south gateway

Reviewed 2026-12-17. Open the **South gateway** view and toggle **Baked gateway light** in **Raking sun**. The study keeps the Pass 6 geometry, surfaces, camera, direct sunlight, live shadows and exposure. It changes diffuse fill on the two passage jambs, the arch soffit and the threshold. The viewer opens in live light so the effect can be compared in place. [Open the gateway](../../Newcastle.html#gateway) · [Pass 6 masonry review](../pass6/README.md)

![Matched live and baked Raking sun views of Newcastle’s exterior portal and ward-side opening](lighting-comparison.webp)

The bake deepens shade under the segmental head. From the exterior oblique camera, the visible jamb darkens with depth and keeps a softer, warmer pool of light toward the threshold. From the ward, the shadowed soffit and jamb are more distinct from the lit return. The exterior stonework still responds to the same live sun. The package contains the live and baked gate walk, ward-side approach into the opening, portal orbit and bluff orbit.

## Bake and application

- The exporter includes the south front, neighbouring walls, tower returns and local ground in gate coordinates. The diffuse materials are linear colour proxies for the finished viewer surfaces. Cycles traces sky and sky interreflection in one pass, then reflected sunlight in a separate pass with direct sun excluded. The viewer retains its direct sun and shadows. [Ogmore split-pass method](../../../../ogmore/threejs/tools/cycles.py)
- The 512 × 192 atlas packs independent `gate-west-reveal`, `gate-east-reveal`, `gate-soffit` and `gate-threshold` charts. They use 56 texels per metre, six pixels of padding and four pixels of dilation. The atlas contains diffuse irradiance encoded with a square-root transfer. Separate projection coordinates leave the original surface UVs in use. [Bake manifest](../../bake/raking-sun.json)
- Comparison exposed two issues. The first mapping excluded long mortar faces and bevels that reached outside a chart. Projecting their coordinates through the chart and blending back to live fill at the mouth keeps the joins continuous. The fallback message initially resized the canvas. The controls now reserve its height, so the camera stays matched while the lighting and layers change.
- **Overcast**, hidden reconstructed masonry and visible foundations keep the original live fill. Returning to the standard Raking sun view restores the selected bake. A build with absent files, a stale source key or a damaged atlas also keeps live lighting. The source key covers the bake inputs, including the layout, terrain, masonry and daylight definitions. The manifest also records hashes for the exported scene and the delivered PNG.

## Measurements

Blender 4.5.0 traced **192 samples and four bounces** on the Apple M4 Pro CPU. Exported walls and terrain provided 311,356 context triangles. The complete bake took **4.02 seconds** and produced a **101,197-byte PNG**. The standalone build is **4.11 MB** versus **3.97 MB** for the same viewer with live light only. Chrome assigns the four charts to 2,889 render triangles.

Three warm desktop gate walks per mode used Chrome 159 and a 1257 × 780 internal canvas. Median frame interval was **16.7 ms** in both modes. P95 was **16.8 ms** live and **16.7–16.8 ms** baked. Both submitted 639 median draw calls and approximately 799,000 triangles per frame. These results measure the 60 Hz browser cadence and leave GPU headroom unmeasured. [Desktop timing records](timings.json)

## Rebuild the trial

Run from the repository root with the existing Ogmore build dependencies and Blender 4.5 with Cycles available. The first two commands export to a scratch folder. To update the packaged bake, copy the verified `raking-sun.json` and `raking-sun.png` to `castles/newcastle/threejs/bake/` before rebuilding.

```sh
mkdir -p _build/newcastle/pass7
node castles/newcastle/threejs/tools/export-gate-light.mjs _build/newcastle/pass7/scene.json
blender --background --factory-startup --python-exit-code 1 --python castles/newcastle/threejs/tools/bake-gate-light.py -- _build/newcastle/pass7/scene.json _build/newcastle/pass7/bake 56 192 4
node castles/newcastle/threejs/build.mjs
node castles/newcastle/threejs/build.mjs --live _build/newcastle/pass7/Newcastle-live.html
node castles/newcastle/threejs/tools/check-gate-light.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/pass7/Newcastle-live.html
```

Use `review-baseline.mjs` with `--gate-stills` for the matched views, `--clips-only` for the two approach clips and two orbits, or `--gate-timing` for the three timed desktop gate walks. Append `--with-bake` for the baked comparison and write each run to a separate output directory. [Capture harness](../../tools/review-baseline.mjs) · [Photorealism plan](../../Photorealism-plan.md)

The pilot covers the passage. Applying the bake to other parts of the castle calls for separate charts and checks on their own lighting and occlusion.
