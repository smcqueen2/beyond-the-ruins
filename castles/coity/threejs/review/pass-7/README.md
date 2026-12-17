# Coity Castle · Pass 7 architecture

**2026-12-17** · [Matched gallery](../../Review.html#architecture-study) · [Start the west approach](../../Coity.html#west) · [Architectural evidence and interpretations](../../../evidence/pass-7-architecture.md) · [Capture settings and timings](capture.json)

## Review views

- **Outer gate, middle gate and keep.** [West gate](west.webp) · [Middle gate](middle.webp) · [Keep and annexe](keep.webp) · [Full west approach](west-approach.mp4)
- **South range and both wards.** [Hall and garderobe from the ditch](hall-south.webp) · [Inner ward](inner.webp) · [South gate](south.webp) · [Outer-ward barn and porch](barn.webp) · [Both wards from above](overview.webp)
- **Alternatives and inferred fabric.** [Chapel later gable](chapel.webp) · [Chapel earlier gable](chapel-earlier.webp) · [Inner ward evidence overlay](inner-evidence.webp)
- **Keep interiors.** [Heavy, plain undercroft ribs](vault.webp) · [Chamfered upper ribs](upper-vault.webp) · [Upper vault with inspection light](upper-vault-inspection.webp)

The west approach uses the published 22-second path and Daylight. The four matched comparisons use the Pass 6 viewpoint, lens and viewport. The vault lighting is part of the iteration, with a softer light near the working openings and the inspection light as a separate control. Roofs and their abutment details sit on the inferred roof layers. The overlay marks the reconstructed curtain crowns, upper domestic and barn walls, vault completion and other inferred elements.

The hall’s exterior wall now forms the corresponding stretch of south curtain. The three lower openings have true depth through the shared wall. The garderobe facing wraps around the curved, slightly battered body. The levels and colour of the stone lining, some of the outer wall crowns and the deep sills are working render choices. The landscape remains based on modern terrain at this stage.

The earlier separate curtain crossed the face of the hall, obscuring the new openings. The shared shell clears the three lancets while retaining masonry between them. Clearance rays passed through the west, middle and south gates and the three hall lancets. Recheck these openings when editing the hall and curtain junction or the approach grades.

## Performance and package

The benchmarked standalone viewer is **2,723,805 bytes** with SHA-256 `57277bc4a9f34dca0708affe038b2df88a2f45c4aa8045c71541454aa227108a`. The review build matched it pixel for pixel at the live Daylight portal. The release viewer uses the checked-in shared coursing source and is **2,723,295 bytes**, SHA-256 `840a2fb299d4f3d3e8b6a18f21cf61a2efdb6d5e7b9f9a20cb63840a0566fcbb`. The existing north-east gate bake was refreshed against the revised architectural context. The atlas is **315,405 bytes** and traced and packed in **8.86 s**. Its coverage remains the gate lining, sills and first boards. [Updated atlas manifest](../../bake/daylight.json)

The checked-in and later working versions of the shared coursing source exported identical receivers, occluders and diffuse colours. The manifest records the verified source fingerprints and the exact scene digest. Once a source fingerprint changes, the build checks the exported scene before embedding the atlas. Changes to the bake geometry or rig still trigger live fallback.

| Warm desktop route | Median draw calls | 95th-percentile frame interval, two runs |
| --- | ---: | ---: |
| North-east portal traverse | 201 | 16.8 and 16.7 ms |
| Full west approach | 170 | 16.7 and 16.7 ms |

Chrome **159.0.8154.59** on the **Apple M4 Pro** used a **1390 × 634** drawing buffer. The first draw from a local file took **1,008 ms median** in three fresh browser contexts. The earlier Pass 5 west approach used **94** median draw calls under the same test protocol. WebGL frame intervals are browser submission intervals. The phone-width check used a 393 × 852 touch viewport on the Mac. Physical-phone timing remains open. [Earlier timings](../pass-5/README.md#desktop-comparison)

To regenerate the Pass 7 stills, camera move and measurements from the built viewer, use the capture script with the architecture option. A working FFmpeg with H.264 support is required.

```sh
npm run build --prefix castles/coity/threejs
node castles/coity/threejs/tools/capture-baseline.mjs --architecture
```

The previous viewer was preserved locally as `_build/coity-pass7/Coity-pass6.html`, SHA-256 `4f1921b28ac3902f38b9a06cb649554b0d16fee4cdc541874fa871d363717a9f`. Its four matched stills are in this directory. [Photorealism plan](../../Photorealism-plan.md#pass-7--extend-the-architecture-along-the-route)
