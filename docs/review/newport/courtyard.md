# Newport Castle from the water gate

Open the restored view at **Stop 8** and choose **Follow boat**. Watch the stall through the arch as the camera approaches the steps. The dock and courtyard share one continuous camera path. Use **Back to dock** to return to the same stop. Try **Lower tide**, **Dock boat** and **Cast off** separately. The route also works in lighter graphics.

## Matched views

Microsoft Edge on Windows with a GTX 970M, using reduced motion for repeatable framing. The narrow view uses touch emulation. Both sets use the same stops and default light. The earlier viewer corresponds to `6055496`. The new courtyard view is the end of the optional journey.

| View | Desktop, 1360 × 765 | Emulated phone, 390 × 844 |
| --- | --- | --- |
| Water gate before | [![Original river approach](court/1360-before-dock.webp)](court/1360-before-dock.webp) | [![Original narrow river approach](court/390-before-dock.webp)](court/390-before-dock.webp) |
| Water gate with the new control | [![Landing and boat controls](court/1360-dock.webp)](court/1360-dock.webp) | [![Narrow dock controls](court/390-dock.webp)](court/390-dock.webp) |
| Through the gate | [![Courtyard facing the hall](court/1360-yard.webp)](court/1360-yard.webp) | [![Footpath and market in the courtyard](court/390-yard.webp)](court/390-yard.webp) |
| Hall before | [![Original hall and fireplace](court/1360-before-hall.webp)](court/1360-before-hall.webp) | [![Original hall on a narrow screen](court/390-before-hall.webp)](court/390-before-hall.webp) |
| Hall with the household | [![Table settings and hall windows](court/1360-hall.webp)](court/1360-hall.webp) | [![Worker at the hall table](court/390-hall.webp)](court/390-hall.webp) |

## What changes with performance

The four existing household visits remain available in full graphics. The viewer uses hardware hints for a starting point, then measures the time between frames. Persistent delays lower detail. Recovery takes several seconds of smooth delivery at rest. The smaller buffer used in motion cannot by itself trigger an upgrade.

| Detail | Extra residents | Grass clumps, desktop / phone | Shadow map side, desktop / phone |
| --- | ---: | ---: | ---: |
| Low | 4 with compact models | 1,200 / 650 | 1,024 / 768 |
| Medium | 8 | 3,800 / 1,800 | 2,048 / 1,024 |
| High | 17 | 8,400 / 2,400 | 3,072 / 1,536 |

Counts are ceilings. Grass uses one instanced draw near the court. The smaller profiles reflect the sky in puddles. At high detail a nearby, stationary desktop camera can also see the reflected scene. The extra pass requires floating-point colour support and a view of the wet area. The present day omits the household. Lighter graphics and data-saving mode omit the additional surface work and people.

The [low-detail arrival on a 390 px screen](court/390-low.webp) shows two workers in front of the hall. With two logical processors and 2 GB reported to Edge, the journey kept its compact figures throughout. It requested no character model files. This check used the desktop GPU with phone emulation, so it tests the choice of detail and assets. A physical phone may deliver a different frame rate.

## Review checks

Run `node scripts/reconstructions/newport.mjs --check` for geometry and clearance, `npm run check` for timing, placements and detail transitions, then `npm run build` and `node scripts/heritage/newport/review.mjs` for the browser checks. Test a cold load on a physical phone as well. Check the table settings, the window leads, the back wall as the camera turns, and the reflections while moving and at rest.

These are AI-assisted review captures of the project's own viewer. The [site notes and credits](../../../sites/newport/README.md) describe the evidence and interpretation. Human visual and historical review is still needed.
