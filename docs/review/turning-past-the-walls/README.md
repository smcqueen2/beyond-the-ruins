# Turning past the walls

At Dinefwr, start at the restored entrance and drag a little to the right. After 35 pixels the earlier camera was inside a stone wall. Another seven pixels took it right through. The updated camera follows the inside face, keeping the gateway in view. Reverse the drag to return to the entrance. Try the same turn in the present day, when the higher masonry has gone.

Each row shows the same starting view and pointer input on both builds. The offset is the total distance dragged in CSS pixels. The phone views use emulated touch.

| View and movement | Earlier | Revised |
|---|---|---|
| Dinefwr · `restored` · 35 px right | ![Inside the narrow space between two stone faces](dinefwr-before.webp) | ![The road continues to the gateway beside the left wall](dinefwr-after.webp) |
| Beaumaris · `turn` · 35 px left | ![The near wall fills the view](beaumaris-before.webp) | ![Two people and the courtyard remain visible beyond the corner](beaumaris-after.webp) |
| Montgomery · `restored` · 21 px right | ![Strips of the underside of the approach bank cross the sky](montgomery-before.webp) | ![The camera follows the bank above ground beside the bridge](montgomery-after.webp) |
| Cilgerran · `restored` · 21 px right | ![The view cuts inside the stonework to the left of the bridge](cilgerran-before.webp) | ![Looking along the face of the wall towards the open gateway](cilgerran-after.webp) |
| Dinefwr · phone · 50 px right | ![A close view from inside the wall](dinefwr-phone-before.webp) | ![The entrance and the ground beside it stay visible](dinefwr-phone-after.webp) |
| Beaumaris · phone · 50 px left | ![Stonework hides the courtyard](beaumaris-phone-before.webp) | ![The camera turns along the near wall with the courtyard in sight](beaumaris-phone-after.webp) |
| Abergavenny · `passage` · phone · 40 px right | ![Facing blocks within the thickness of the passage wall](abergavenny-phone-before.webp) | ![Daylight reaches the floor between the two sides of the passage](abergavenny-phone-after.webp) |

## What to check

Open a restored view, pause the scene and start the drag 48% across and 52% down the canvas. Move horizontally in 7 px steps on desktop or 10 px steps on the phone, then retrace the movement before letting go. Check an open view at Harlech too. Zooming towards a wall should stop short. A sideways pan can slide along the wall. Openings still admit the camera where there is room. Try raising the walls after moving in the present day at Dinefwr or Abergavenny. When a wall encloses the camera, it should return to the clear side as the change finishes.

The camera tests its path against the existing stonework, allowing 24 cm for clearance. That distance is a viewing choice. The check uses an approximate outline at broken wall tops. It also follows Montgomery’s approach banks in both eras. It does not cover every slope, timber, moving gate, furnishing or person. A wall can briefly obscure the view during an animated rebuild. Flight and guided journeys retain their own controls.

## Evidence and limits

- [Dinefwr, Cadw CM029](../../../castles/dinefwr/evidence/README.md) records the terraces and protected passage. The arch and upper masonry remain proposals.
- [Beaumaris, Cadw 5574](../../../sites/beaumaris/README.md) describes the southern passage and openings. The model estimates their spacing and the surviving heights.
- [Montgomery, Cadw MG022](../../../castles/montgomery/evidence/README.md) records the ditches and towers at the inner gate. The banks and bridge in these images are illustrative.
- [Cilgerran, plan 575131 and the outer ward](../../../castles/cilgerran/evidence/README.md) explain the interpretation of the low facing. The outer wall was extensively rebuilt.
- [Abergavenny, Cadw MM056 and the western rooms](../../../sites/abergavenny/README.md) discusses the tower links. The turns, door heights and extent of later repair remain uncertain.

This change leaves the geometry, stop positions and historical interpretation intact.

## Capture and review

The earlier images use `6c337f8` and the revised ones use the viewer code in `d1a7f48`. Local Edge 159 on Windows rendered Three.js r188 with reduced motion at 960 × 600 and 390 × 844. Controls were hidden and the capture allowed two animation frames after each move. These full canvas views are compressed WebP copies. The checks compared original PNGs across 26 drags at nine sites, including a single fast movement, lighter 3D, a landscape phone view and a 1280 × 800 desktop. All 26 starting views matched. The open turns at Harlech and present-day Dinefwr matched throughout.

These are images from the project viewers. No third-party assets were added. See the [surface credits](../../../castles/ogmore/threejs/assets/credits.json), [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) and [project terms](../../../LICENSE-CONTENT.md). Codex agents identified the issues, implemented the changes, ran the checks and prepared the comparisons. A human should review the movement, evidence and rights. Safari and a physical phone still need testing.
