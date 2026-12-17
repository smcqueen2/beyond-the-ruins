# Ogmore Castle · Phase 5C+ performance

## Try the viewer

Extract the ZIP and keep the folder together. [Choose a starting point](Review.html), or [start at the crossing with the meter visible](Ogmore.html?stats=1#breeze). The comparison slider still shows the west wall trial and the expanded castle. Both **Explore in 3D** and **Fly from here** open the new viewer.

- **Windows with two GPUs** — Double-click **Launch-Ogmore.cmd** in the extracted folder. It requests the high-performance adapter in Edge with a dedicated profile under `%LOCALAPPDATA%\CastlesInTheirPrime\OgmoreEdge`. It leaves system graphics settings and the normal browser profile alone. If Edge is absent, the launcher opens the HTML in your default browser. Check the card name on screen as the browser and driver have the final say.
- **Mac or any WebGL 2 browser** — Open [Ogmore.html](Ogmore.html) directly. No server or launcher is required. For a quick transfer, the single HTML file contains the model, textures, lighting and controls.
- Press **P** or choose **Details → Performance**. The panel shows the rolling frame rate, internal image dimensions, triangles, draw calls and the renderer name exposed by the browser. Enable **Motion** if you use reduced motion. A paused scene at rest stops drawing and the panel reads **Still**.
- Press **F** to fly. Drag to look, use **W A S D** to travel, **Q / E** to descend or climb and **Shift** to move faster. **Esc** returns to orbit. After releasing the controls, allow the image to settle.
- **Pause** and stop moving for still quality. The camera icon and **Capture** use the original full scene. Turn off **Adaptive motion** for the original rendering path with the new frame scheduling. **High detail in motion** prioritises resolution and bypasses the live optimisations.

## Windows results · 17 December 2026

| GPU | Scene | 5C expanded FPS | 5C+ FPS | 5C+ frame time, 95th percentile | Internal size, before → after |
| --- | --- | ---: | ---: | ---: | --- |
| Intel HD 4600 | Ewenny breeze | 3.37 | 11.47 | 124 ms | 1440 × 810 → 1022 × 575 |
| Intel HD 4600 | Flight | 3.93 | 10.77 | 134 ms | 1100 × 618 → 769 × 433 |
| Intel HD 4600 | Inner ward | 3.94 | 14.11 | 122 ms | 1440 × 810 → 1022 × 575 |
| NVIDIA GTX 970M | Ewenny breeze | 20.03 | 59.80 | 18 ms | 1440 × 810 → 1440 × 810 |
| NVIDIA GTX 970M | Flight | 59.09 | 59.88 | 21 ms | 1100 × 618 → 1100 × 618 |
| NVIDIA GTX 970M | Inner ward | 20.01 | 59.90 | 18 ms | 1440 × 810 → 1440 × 810 |

These are short, local runs of headless Edge on the Windows laptop using WebGL 2 and Direct3D 11. Each run used a 1440 × 810 viewport. The same browser selected Intel by default and reported the GTX 970M when launched with the high-performance switch. No test on a MacBook Pro has been performed. The launcher command and paths were checked separately from the browser measurements.

The test waits 2.5 seconds after each change, then times the final draw to the browser canvas over roughly 5.2 seconds. The camera stays still with animation playing at the crossing and in the ward. In flight the test holds D for the same duration, so the precise camera path can vary with frame timing. These rates describe submitted viewer frames. Display presentation, other windows, power limits, refresh rate and browser choice can affect the visible result. The old motion interval mainly affected the fixed views. NVIDIA flight was already near 60 FPS.

[Intel before](reports/before-default.json) · [Intel after](reports/after-default.json) · [NVIDIA before](reports/before-fast.json) · [NVIDIA after](reports/after-fast.json)

## What changed in motion

1. Animation follows the browser's frame callbacks. Elapsed time drives the current, fabric and wind. The old 40 ms interval could skip two out of three callbacks on a 60 Hz screen.
2. With the camera still, the viewer keeps the lit scenery and depth and redraws moving objects over it. Changing the camera, light, visible layers or size invalidates the saved view. Fixed shadow casters are reused. Moving casters update at most about 12 times per second during steady motion. Shadows on cached surfaces remain fixed until the scenery is redrawn.
3. The GPU checks whether the river is visible behind opaque surfaces. In the inner ward it can skip the mirror. At a fixed viewpoint visible reflections refresh roughly every 0.42 seconds while the surface current continues every frame. The reflection follows each new camera position during flight.
4. Vegetation is grouped by location. Far grass thins out and small stone bevels drop away as they shrink on screen. The viewer uses the existing normal maps, baked lighting and simpler geometry for distant stonework. No new bevel normal maps were baked. A change in fine detail can be visible during transitions.
5. Adaptive resolution responds separately to travelling and stationary animation. On the HD 4600 the flight pass also uses a single sample and a 640 × 360 mirror without fine grass or rootlets. The 1280 × 720 mirror and multisampling return after travel. For the clearest moving image on this laptop, use the NVIDIA launch option.

## Image checks

The [paired capture test](reports/still-render.json) rendered the two viewers on the HD 4600 at 1600 × 900, comparing all four channels before WebP compression. Of 42 views, 24 matched exactly. In the remainder at most 20 channel values per image differed by one level out of 255. All 46,815 facing stones and the offline light bake remain in the reference renderer.

Re-encoding those images produced [nine small differences](reports/encoded-check.json) in the lossy gallery files. To keep the comparison unchanged, the gallery ships with the approved originals. [All 42 distributed gallery images](reports/stills.json) match their expanded counterparts byte for byte. These checks cover fixed images. Fine edges can shimmer in Intel flight and vegetation or reflections can change slightly as the camera settles.

After flying and resetting the overcast turret camera, two channel values differed by one level on the HD 4600. The flight test applies the existing keep replay tolerance to this adapter only. All six independent keep replay checks matched exactly.

[Intel live checks](reports/quality-default.json) · [NVIDIA live checks](reports/quality-fast.json) · [Gallery and controls](reports/controls.json) · [Flight and PNG](reports/flight.json)

## Repeat the checks

With Node dependencies installed, run the following from the extracted folder on Windows. The before runs and still comparisons expect the original expanded folder alongside this one as `Ogmore-Three-Phase5C-Complete`. Run timing tests one at a time with other 3D viewers closed.

```
node tools/interactive.mjs before default
node tools/interactive.mjs after default
node tools/interactive.mjs before fast
node tools/interactive.mjs after fast
node tools/inspect.mjs
node tools/inspect.mjs --fast
node tools/still-render.mjs
```

For a Mac check, use the same window size and press **P**. Record the FPS and internal size after five seconds at Ewenny breeze, while flying sideways, and in the inner ward. Check both the original viewer and 5C+ under the same power conditions if using an external FPS counter.
