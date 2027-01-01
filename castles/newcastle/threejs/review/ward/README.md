# The courtyard at Newcastle Castle

The [1949 plan](https://commons.wikimedia.org/wiki/File:Newcastle_Bridgend_Plan.jpg) records three groups of foundations. On revision `8336b38` they disappeared with the modern comparison layer. In [the updated model](../../Newcastle.html#buildings) a small northern building and a possible eastern hall stand above two of those locations. The disputed third building retains only its rounded outer line. [Evidence, competing dates and rights](../../../evidence/README.md#interpreting-the-courtyard)

## From above

| Earlier model | Updated c. 1190 interpretation |
| --- | --- |
| ![Desktop, empty edges of the courtyard](desk-before.webp) | ![Desktop, northern building, hall and curved wall](desk-after.webp) |
| [Phone, earlier](phone-before.webp) | [Phone, updated](phone-after.webp) |

From `#overview` with reduced motion, hide the controls with H and drag from the centre by 0.036 of the viewport height to the right and 0.137 down. Zoom in by 600 wheel units on desktop or 580 on the phone. Each pair uses the same inputs, raking sun and camera. Overcast was checked separately.

## [Stop 7](../../Newcastle.html#tour-foundations)

Switch eras without moving the camera. Check the detached traces on the left, the gap beside the gravel in the centre and the curved wall on the right. Expand the reading for the uncertainties. These comparison captions and source notes accompany the existing recorded paragraphs.

| Present day | Beyond the ruins |
| --- | --- |
| ![Phone, remains from several periods](phone-today.webp) | ![Phone, two roofs and the earlier wall](phone-1190.webp) |
| [Desktop, recorded remains](desk-today.webp) | [Desktop, possible courtyard](desk-1190.webp) |

[Close view on a phone](phone-houses.webp)

![Doorways and timber construction seen across the courtyard](desk-houses.webp)

## Checks on 1 January 2027

- Node 24.22.3 and Edge 159.0.4402.78. Desktop 1400 × 900 and emulated touch 390 × 844. Stop 7 also checked in lighter 3D at 320 × 568 and 844 × 390. Screenshots converted to WebP, with the tour frames resized for review.
- Rebuild with `node castles/newcastle/threejs/build.mjs`. From the repository root run `node castles/newcastle/threejs/tools/visitor-test.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle` for the guided and close views. Checked keyboard, touch, reduced motion, flight, replay and the return from recorded foundations. Checked both hosted readings and the link back to the illustrated guide.
- `tour-path-test.mjs` checks both roof positions, the low curved return and the clear doorway between solid panels. All seven moves passed both ways at four sizes. The cook faces into the court to keep the camera outside the hall. The horse and groom stand clear of the curved return.
- The three new groups use live shadows and contact shading. The existing enclosure bake excludes the new buildings, so their indirect bounce is approximate. The terrain and registered survey are unchanged. `check-gate-light.mjs` holds the household still to compare the same frame after a layer switch. Both presets, live fallback and invalid atlas handling passed. A clay inspection retained the instance colours. No frame-rate claim is made.
- Standalone viewer size increased from 15,923,276 to 15,931,387 bytes. No new network dependency. Codex assisted with research, modelling, text and tests. Physical phones, Safari and independent human verification remain outstanding.
