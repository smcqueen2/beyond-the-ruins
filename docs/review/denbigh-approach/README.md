# The grass at Denbigh’s gate

Choose lighter 3D and face the restored gate at `castles/denbigh/threejs/Explore.html?lite=1#restored`. Look at the ground on either side of the path. In the earlier view, bright grass stems stood out against broad patches of black and purple. The revised view brings back the texture of the grass and the gradual change to bare earth.

| Before | After |
| --- | --- |
| ![Dark patches on both sides of the approach on an emulated landscape phone](landscape-before.webp) | ![The same approach with the colour and texture of the verge restored](landscape-after.webp) |
| ![Desktop crop showing purple turf below the gatehouse](desktop-before.webp) | ![Desktop crop with the same muddy track and natural grass colour](desktop-after.webp) |
| ![The foreground on an emulated portrait phone before the fix](portrait-before.webp) | ![The same vertical view with continuous grass either side of the track](portrait-after.webp) |

## What the tests showed

This was visible on the original branch at `24022a9` and again at `6f1b794`. The images compare `6f1b794` with `7d3c00c`. Both ran in Edge 159 on Windows using Three.js r188 and Intel HD Graphics 4600. The browser had reduced motion on and controls hidden. The first row shows the full 844 × 390 viewport. The next two show crops from 1280 × 800 and 390 × 844. Phone sizes use touch emulation.

In the landscape frame, 5,784 of 8,866 pixels in the lower right patch had red, green and blue values adding up to less than 48 out of 765. In the revised frame none did. This is a comparison of the original PNGs in the same 143 × 62 rectangle starting at (678, 323). It describes this particular view. The images on this page use WebP compression.

The program linked successfully even when the grass was black. Removing the short extension of worn ground cleared the discolouration but also lost the path under the camera. Supplying the same endpoint, direction and width as shader uniforms kept both the path and the grass. The exact driver behaviour is uncertain.

[The road shader](../../../scripts/wards/rain-on-tracks.js) keeps the existing coordinates, rounding, material and sampler count. The [track checks](../../../scripts/wards/track-relief-test.mjs) cover the oblique approach in both graphics modes. The [Swansea checks](../../../scripts/wards/city-test.mjs) verify the western endpoint and keep the modern paving clear.

## Limits and credits

[Denbigh’s evidence notes](../../../castles/denbigh/evidence/README.md) cite the listing and Hemp, pp. 91–92, for the town approach and gatehouse. The worn strip, surface moisture and appearance of the grass are illustrative. No changes to the gatehouse, ground profile, dates or historical claims.

These are captures from the project viewers. No new third-party media. See the [project terms](../../../LICENSE-CONTENT.md), [surface credits](../../../castles/ogmore/threejs/assets/credits.json) and [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt). Codex agents investigated the fault, tested the change and prepared these comparisons. Other GPUs, physical phones, Safari and human visual and rights review remain outstanding.
