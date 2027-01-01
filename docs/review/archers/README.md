# How the archers hold their bows

In each pair the left view is the [previous model](https://github.com/smcqueen2/beyond-the-ruins/tree/7fe1f2fb1238478374c6f35c81c78aa1f4baa924) and the right view is the revision. Follow the straight string from tip to tip. It now runs between the wood and the archer. The [evidence note](../../../scripts/living/people.md#carrying-a-longbow) explains why this is a plausible way to carry the bow.

## Ogmore wall walk

The lightweight archer holds the grip a little farther from his tunic. This gives the lower end room when his knee comes forward.

![Lightweight archer walking towards the camera. The string moves from the wall side to the body side.](compact.webp)

The detailed archer uses the same grip and bow curve.

![Detailed archer at the same moment, with the bowstring now between the grip and his chest.](view.webp)

At five seconds he brings the bow across his chest. His free hand follows the string as the bow tilts.

![Archer checking the braced bow. The outstretched fingers follow the revised string.](inspect.webp)

## Flint courtyard

The archer on the right carries his bow in the opposite hand. In the lightweight view he previously held a straight rod.

![Flint conversation with the detailed pair above the lightweight pair. Both revised bows curve away from the archer.](flint.webp)

## Phone view

![Ogmore wall archer in the portrait tour, before and after.](phone.webp)

## Reproduce the comparison

Run `npm run setup` and `npm run dev` with Node 24. Use reduced motion to hold the opening pose.

- At `/castles/ogmore/threejs/Ogmore.html?residents=lite#archer`, switch between `lite` and `full`. Play through the first pause and the turn. Use `#bowman` for the second patrol.
- At `/castles/flint/threejs/Explore.html#daily-life-4`, compare the same stop with `?lite=1&residents=lite` before the fragment.
- In Edge 159 on Windows the Ogmore desktop comparisons used a 1440 × 900 viewport and the viewer’s 1920 × 1080 studio capture, 46° field of view, light 0. The camera follows the wall walk at 0 and 5 seconds. The phone view used 390 × 844 CSS pixels. Flint used 640 × 360 with the controls hidden. Both phone sizes used touch emulation.

These are cropped or resized captures of the project’s own reconstructions by Beyond the Ruins contributors. Original contributions follow the [content licence](../../../LICENSE-CONTENT.md). The [household credits](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) and [existing source terms](../../rights.json) still apply. Codex assisted with research, modelling, captures and checks. No reference photographs or manuscript images are included. Human visual review and physical phone testing remain open.
