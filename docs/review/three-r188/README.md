# Three.js r188 visual checks

Compare the shadow under the gate arches and the grazing light on the stone. The bridge rails and track should still cast shadows, and the controls should remain in place. The [Three.js migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide#187--188) describes the change to reflected light from the sky and ambient fill.

| View | r180 | r188 |
| --- | --- | --- |
| Harlech, At the entrance · 1280 × 800 | ![Harlech entrance before the upgrade](harlech-desktop-r180.webp) | ![Harlech entrance on r188](harlech-desktop-r188.webp) |
| Ogmore, The drawbridge · 390 × 844 | ![Ogmore bridge before the upgrade](ogmore-phone-r180.webp) | ![Ogmore bridge on r188](ogmore-phone-r188.webp) |

These are lossless WebP captures of the project's reconstructed scenes. Codex used Playwright with Edge 159, Windows, Intel HD Graphics 4600, device scale 1 and reduced motion. The phone viewport uses touch emulation. The r180 build used the tree of `06233ff`. The r188 branch starts at `c8d63ae`, which updated map locations and evidence. Both builds used the same tour geometry, lighting assets and camera settings.

To repeat, run `npm run setup` and `npm run dev` under Node 24 in each checkout. Open the default guided tour at `/castles/harlech/threejs/Explore.html` or `/castles/ogmore/threejs/Ogmore.html`. Switch to **Beyond the ruins** by keyboard or touch, wait for the scene to settle, then return to **Present day**. See the [renderer checks](../../../scripts/wards/README.md#repeatable-checks) for shadow and texture tests.

The screens retain the [project content terms](../../../LICENSE-CONTENT.md), [existing material and sky credits](../../../castles/ogmore/threejs/assets/credits.json) and [character credits](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt). Human visual and rights review is pending.
