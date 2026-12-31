# Cloth, portraits and chapel glass

At Oystermouth, look through the stonework above the altar. At Flint, inspect the faces in conversation, then follow the folds of the blue mantle and the lower edge of the tunic as the figures move. The [earlier build](https://github.com/smcqueen2/beyond-the-ruins/commit/56a933960d3ee61520e3d28758e89fdf4d8cc980) and this change both use Three.js r188.

## Matched views

| Scene | Before | After |
| --- | --- | --- |
| Oystermouth · `tracery` · desktop | ![East window above the altar](oystermouth-tracery-desktop-before.webp) | ![Coloured glass fitted to the three lights and their upper tracery](oystermouth-tracery-desktop-after.webp) |
| Oystermouth · same stop · phone | ![Open east window in the phone layout](oystermouth-tracery-phone-before.webp) | ![The east window with the mobile glass material](oystermouth-tracery-phone-after.webp) |
| Flint · `daily-portrait` · desktop zoom | ![Archer from the waist up](flint-portrait-close-desktop-before.webp) | ![Revised cheek, lip, hairline and eye highlights](flint-portrait-close-desktop-after.webp) |
| Flint · same actor · phone | ![Archer at full length](flint-daily-portrait-phone-before.webp) | ![Full figure with tunic hem and trim](flint-daily-portrait-phone-after.webp) |
| Flint · `daily-portrait` · 26 steps | ![Figures crossing behind the archer](flint-portrait-late-desktop-before.webp) | ![Walking tunics and accompanying trim](flint-portrait-late-desktop-after.webp) |
| Flint · `daily-meeting` · desktop zoom | ![Rider above the saddle](flint-meeting-detail-desktop-before.webp) | ![Mounted guard with a shallower cap and fitted jaw](flint-meeting-detail-desktop-after.webp) |
| Flint · `daily-meeting` · 37 steps | ![Mounted conversation](flint-reins-desktop-before.webp) | ![Mantle, riding coat and attendant in motion](flint-reins-desktop-after.webp) |
| Flint · same scene · phone | ![Earlier rider and attendant](flint-daily-meeting-phone-before.webp) | ![Cap and lower hem on the attendant, coat over the saddle](flint-daily-meeting-phone-after.webp) |

## How the clothing moves

The loose panels run a [position-based simulation](../../../scripts/living/cloth.js) at 60 steps per second. The top edge follows its seam. Each panel carries its own velocity, with gravity, air resistance and changing wind. Constraints resist stretching, shearing and bending. A coarse grid drives the detailed cut, so a border sewn to the cloth moves with it. The renderer uses the original weave coordinates and updates the normals of the moving fabric.

- [Close costumes](../../../scripts/living/people-cloth.js) include skirts, apron layers, mantle panels and split riding coats. Moving capsules approximate the legs and torso.
- For the [existing detailed resident meshes](../../../castles/ogmore/threejs/src/cloth-fit.js), the same solver samples the fitted cut and shape keys. Existing final contact passes keep the skinned cloth clear of knees, plate, mail and the carrier’s basket. The rehearsed sword drill keeps its synchronised simulation.
- A paused pose holds its folds. A seek or long frame gap resets the history at the current pose. Small folds depend on the motion leading up to a pose. The distant cast keeps its cheaper animation. Fitted sleeves and seated laps stay rigged. The solver has no general fabric self-collision.

## Portraits

The [portrait notes](../../../scripts/living/portraits.md) describe how the same local heads supply the characters. Curved subdivisions smooth the close cheek and jaw contours. The eyes and neck keep their boundaries. The lighting responds to expressions, including a jaw opening below each fitted lip line. The guard now uses a single intended identity. The people and gestures are illustrative.

## How certain is the glass?

[Cadw 11518](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11518) describes the openings. The [GGAT post-excavation account](https://heneb.org.uk/archive/ggat/oystermouth_excav/oystermouth_postex.html) records green and turquoise glass. Placing it in the chapel around 1350 is an inference. The lead diamonds, colour distribution, blue accents and pale upper lights are proposals. See the [site notes](../../../sites/oystermouth/README.md) for the comparison with Gloucester and its limits. The effect uses the existing sky on detailed desktops and simpler lighting on small screens. Check the modern glass walkway in the present view.

## Reproduce the review

Use Node 24. Run `npm run setup`, `npm run check` and `npm run build` from the root. `npm run dev` serves the tours. Open `/sites/oystermouth/Explore.html#tracery` and select the reconstructed era. Try `/castles/flint/threejs/Explore.html?explore=1#daily-meeting` and `#daily-portrait`. Switch motion on and off and check both the free edge and the fastening. The longer movement checks are `node tools/civilian-test.mjs`, `node tools/skirt-test.mjs` and `node tools/carrier-test.mjs` from `castles/ogmore/threejs`.

Codex and three subagents implemented the changes. Playwright captured the local canvases with controls hidden in Edge 159 on Windows, Intel HD Graphics 4600, device scale 1. Desktop used 1280 × 800 and touch emulation used 390 × 844. Still views used reduced motion. The archer close-up applies one identical wheel step of −1150 at the centre of the canvas in both viewers. The rider close-up adds a second step of −685. Action views enabled motion and advanced the same number of 100 ms browser clock steps. The images are WebP exports of the viewer. No new third-party assets were added. Existing [character credits](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) and [material credits](../../../castles/ogmore/threejs/assets/credits.json) apply. Human visual and historical review and testing on a physical phone remain outstanding.
