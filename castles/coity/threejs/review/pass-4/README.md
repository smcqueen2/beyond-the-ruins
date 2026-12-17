# Coity Castle · Pass 4 capture record

**2026-12-17** · [Review gallery](../../Review.html) · [Survey check and gate reference sheet](../../../evidence/pass-4-north-east-gate.md) · [Exact camera settings and raw measurements](baseline.json)

The archived third-pass viewer is `castles/coity/threejs/Coity.html` at commit [170fd6984a8fedacdca43ea3d0e87c8eeab2fb05](https://github.com/smcqueen2/beyond-the-ruins/blob/170fd6984a8fedacdca43ea3d0e87c8eeab2fb05/castles/coity/threejs/Coity.html). Its standalone HTML is **2,214,384 bytes**, SHA-256 `610ae7112a23912972532ae49a346d18982274fdc7efa780003b6718dcb30095`. The capture command preserves an exact local copy. The capture build adds camera and measurement hooks to a temporary extraction of that revision. The raw default portal screenshot matched the archived viewer pixel for pixel at the desktop test size.

## Hardware baseline

Chrome **159.0.8154.59** ran with ANGLE on the **Apple M4 Pro Metal GPU**. The viewport was 1440 × 960 at device pixel ratio 1 and the WebGL drawing buffer was **1390 × 634**. From local file navigation to the first draw to the canvas, the three fresh browser contexts took **356 ms, 279 ms and 268 ms** (median **279 ms**). This interval goes to the first draw submission. Network transfer and display presentation are outside that measurement.

| Route | Duration | Median frame interval, runs 1 / 2 | 95th-percentile interval, runs 1 / 2 | Median / 95th-percentile draw calls per frame |
| --- | --- | --- | --- | --- |
| North-east portal traverse | 3 s | 16.7 / 16.7 ms | 16.8 / 16.7 ms | 88 / 88 |
| Full west approach | 22 s | 16.7 / 16.7 ms | 16.8 / 16.7 ms | 74 / 89 |

Both measured moves used Daylight, roofs on, the later chapel gable and inferred highlighting off. The intervals are between requestAnimationFrame callbacks, which paced the test at about 60 Hz. Draw calls come from Three.js after each frame. These figures describe this browser workload and provide a comparison for later passes. GPU execution time is a separate measurement.

A 393 × 852 CSS-pixel touch viewport at device pixel ratio 2 also opened the offline portal view without horizontal overflow. It drew to a **615 × 801** WebGL buffer on the same Mac. **Physical-phone timing remains open.** No test handset was connected on 2026-12-17.

## Repeat the captures

From the repository root on a Mac with hardware-accelerated Chrome, Node.js 24 and FFmpeg with H.264 encoding:

```sh
npm ci --prefix castles/coity/threejs
npm ci --prefix castles/ogmore/threejs
node castles/coity/threejs/tools/capture-baseline.mjs
```

The default output is `_build/coity-pass4`. Pass an output directory as an argument to keep separate runs. Set `FFMPEG` to a working executable if needed, as in the captured run which used FFmpeg 9.0. The script extracts the source and build inputs from the pinned commit, creates a local standalone comparison viewer, and removes its temporary source after capture. Use the pinned commit, matching device settings and the same route for comparisons.

The 16 stills are canvas captures. The three portal lights share the same lens, exposure and camera. The chapel pair shows the two roof profiles, and the ochre portal view preserves the evidence overlay. Camera vectors are Three.js world coordinates **[east, height above 65 m, −north]**. The north-east clip uses a 1.5 m lateral translation under Raking sun, while the west clip uses the published 22-second camera path in Daylight. Both clips are saved at 24 frames per second for visual review.

[Source and capture controls](../../tools/capture-baseline.mjs) · [Photorealism plan](../../Photorealism-plan.md) · [Model and credits](../../README.md)
