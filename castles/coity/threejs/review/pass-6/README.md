# Coity Castle · Pass 6 gate lighting trial

**2026-12-17** · [Compare live and baked daylight](../../Review.html#lighting-study) · [Try the gate in the standalone viewer](../../Coity.html#gate-passage) · [Measurements](measurements.json) · [Pass 6 atlas manifest and surface mappings](atlas-manifest.json)

Choose **Trial gate bounce** in the viewer to compare the two lighting methods. The checkbox starts off. The trial uses **Daylight**, the later chapel gable and visible roofs. Changing preset, hiding roofs, selecting the earlier gable or turning on evidence highlighting restores live lighting. The checkbox retains its setting so the baked comparison returns on restoring the compatible scene.

## Visual comparison

The bake adds a falloff from the daylit mouth to the shaded barrel. In the inside-passage view, the mean displayed code levels on the two shaded jamb samples changed from **70 and 70** to **34 and 33** on a 0–255 scale. The sampled exit stayed at **109**. The matched live view reproduces all three archived Pass 5 views pixel for pixel. The small stone edges at the ward-side reveal remain the most visible chart transitions at full canvas size. [Matched images](../../Review.html#lighting-study)

The **corridor lining, paving, sills and first 3.3 m of board tops** receive the bake. The rest of the bridge, gate shell, curtain and modern ditch and ward surfaces contribute occlusion and reflected light in the exported area. Their own display uses live illumination. Stable receiver IDs are assigned as the passage and crossing geometry are made. The atlas uses separate padded coordinates and preserves the repeating material coordinates. The live directional sun and shadow map remain active. On covered surfaces the trial blends the baked result with the existing hemisphere light, and tapers that blend at the ends of the mapped area. Context surfaces use representative linear diffuse colours.

## Bake and interactive cost

Blender **4.5.0 Cycles**, **128 samples**, **four bounces**, **28 texels/m**, with a four-pixel chart border and three-pixel edge dilation. The bake covered **569 charts across 52 receiver surfaces** using **237,642 context triangles**. The sky is traced with its direct-to-receiver and reflected contributions. A separate sun pass records indirect bounce for the existing Daylight direction. The **768 × 464** RGB atlas is **315,102 bytes**. The two Cycles passes took **6.70 s** together and scene construction, tracing and packing took **8.05 s** in total on the Mac’s CPU. The standalone file is **2,716,502 bytes**, **487,906 bytes** above a build of the same viewer without the atlas and chart data. [Blender render baking manual](https://docs.blender.org/manual/en/4.5/render/cycles/baking.html) · [Ogmore lighting bake](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Performance.md#offline-illumination-experiment)

| Portal zoom benchmark | Live | Baked |
| --- | ---: | ---: |
| Median frame interval | 16.7 ms | 16.7 ms |
| 95th-percentile frame interval, two runs | 16.7 ms | 16.7–16.8 ms |
| Median render submission time, two runs | 1.1–1.3 ms | 1.3–1.5 ms |
| Median draw calls per frame | 108 | 108 |

Chrome **159.0.8154.59** used the **Apple M4 Pro** through ANGLE Metal at a **1390 × 634** drawing buffer. The warmed benchmark alternates a small zoom in and out around the portal. Browser frame interval and synchronous submission time are separate from GPU execution time. The 393 × 852 touch viewport opened the bake on the same Mac. Physical-phone timing is still open.

## Reproduce and verify

Run from the repository root after installing the Coity and Ogmore viewer dependencies. Set `BLENDER` to the path of the Blender executable when it is outside the command path.

```sh
mkdir -p _build/coity-pass6
node castles/coity/threejs/tools/export-gate.mjs _build/coity-pass6/scene.json
"${BLENDER:-blender}" --background --factory-startup --python-exit-code 1 \
  --python castles/coity/threejs/tools/bake-gate.py -- \
  _build/coity-pass6/scene.json castles/coity/threejs/bake 28 128 4
npm run build --prefix castles/coity/threejs
node castles/coity/threejs/tools/review-gate-light.mjs _build/coity-pass6/review
```

The manifest records the input fingerprint, export and baker SHA-256 hashes, atlas SHA-256 and UV mapping. An absent, stale or checksum-mismatched atlas builds a live-only viewer. The three fallback builds were byte-identical. All five tested incompatible view settings rendered identical pixels with the checkbox on and off. The standalone file was tested offline, including the live fallback against the archived Pass 5 gate. [Photorealism plan](../../Photorealism-plan.md#pass-6--prove-bounced-light-in-the-same-sample)
