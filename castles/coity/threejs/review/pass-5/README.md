# Coity Castle · Pass 5 north-east gate study

**2026-12-17** · [Compare with the published third pass](../../Review.html#gate-study) · [Open the gate in 3D](../../Coity.html#portal) · [Capture settings and raw timings](capture.json)

## Masonry and construction

The model keeps the **6.15 × 7.15 m** working tower, its alignment and the **1.82 m** outer entrance span. The church-facing portal now has a square recess about **0.29 m** deep and a two-centred arch built in individual voussoirs. The profile holds the working **3.14 m** crown and uses a **2.18 m** spring line. The rear opening is about **1.66 m** wide. A short splay, a broader vault and a recessed portcullis channel connect the two mouths. These dimensions document the geometry read from the reproduced plates and the working interpretation between the measured faces. [Royal Commission gate plate and detail](https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-plan-22.jpg)

Muted red beds break up the grey-brown rubble. The recessed mortar, dressed jambs, individual corbels and returned quoins have separate surface treatments. Facing relief tapers into the first stretches of adjoining curtain, with a gradual colour and normal-map transition to the existing walls. The palette uses the existing CC0 surface maps and the same material variation technique as the Ogmore facing study. [Cadw description](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254) · [Church-facing photograph](https://medievalheritage.eu/wp-content/uploads/2018/04/Coity-41.jpg) · [Ward-facing photograph](https://medievalheritage.eu/wp-content/uploads/2018/04/Coity-30.jpg) · [Ogmore construction study](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/Rollout.md#construction)

The stone sill meets the first board at the Pass 4 working height. Beams, rail assemblies, planks and iron fixings give the illustrative crossing a readable structure. Its outer portion rises to meet the modern bank. The displayed surface under the vaulted passage is lowered locally to let the reconstructed floor read independently of the modern ground. The source LiDAR and ground queries retain their surveyed values. The complete lining, paving, sill levels, crossing, fittings and parapet appear in ochre when **Highlight inferred details** is enabled. The roughly 2 m curtain discrepancy and historical crossing levels still need a levelled survey. [Survey check and gate references](../../../evidence/pass-4-north-east-gate.md)

## Matched review and validation

The north-east gate captures share the Pass 4 camera coordinates, lens, exposure and viewport. The gallery includes the portal under three light presets, an untextured geometry view, the ward-side reverse and a view inside the passage. The 3-second raking-light traverse repeats the Pass 4 camera move. The 6.5-second walk starts on the crossing and goes through the gate into the ward. The review build and the standalone viewer matched pixel for pixel at the default portal view before the review controls changed the camera or lighting.

Ray tests cleared the passage centre and offsets of **±0.65 m** at camera height, and confirmed contact between the sill and first board. The west approach cleared the scene at the route centre and **±0.28 m** offsets. These checks use the scene’s working geometry.

## Desktop comparison

Both runs use Chrome **159.0.8154.59**, ANGLE Metal and the **Apple M4 Pro**, at a **1390 × 634** internal canvas. The two motion profiles for each route use Daylight and report browser frame submission intervals at about 60 Hz. The first draw is measured from local file navigation. [Pass 4 measurement notes](../pass-4/README.md)

| Desktop measure | Published third pass | Pass 5 study |
| --- | ---: | ---: |
| Standalone viewer | 2,214,384 bytes | 2,224,580 bytes |
| Median first draw in three fresh browser contexts | 279 ms | 349 ms |
| Portal traverse, median draw calls per frame | 88 | 108 |
| West approach, median draw calls per frame | 74 | 94 |
| Portal traverse, frame interval p95 across two runs | 16.7–16.8 ms | 16.7 ms |
| West approach, frame interval p95 across two runs | 16.7–16.8 ms | 16.7 ms |

The material and geometry work add **10,196 bytes** and 20 draw calls on each of the two tested routes. The same Mac opened the local viewer at a 393 × 852 touch viewport. Physical-phone performance remains open.

From the repository root, rebuild the viewer before taking new matched captures. Set the `FFMPEG` environment variable if a specific H.264 encoder binary is needed.

```sh
npm run build --prefix castles/coity/threejs
node castles/coity/threejs/tools/capture-baseline.mjs --candidate
```

[Photorealism plan](../../Photorealism-plan.md#pass-5--finish-the-north-east-gate-sample)
