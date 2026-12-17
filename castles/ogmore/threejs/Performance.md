# Ogmore Castle · Phase 5C++ performance

## Try it

Extract the ZIP before opening the [gallery](Review.html). Both 3D buttons open 5C++. The gallery still compares the west wall trial with the expanded castle. The interactive rendering changes show up during motion.

- On a Windows laptop with two graphics adapters, open **Launch-Ogmore.cmd**. This requests the high-performance GPU in a separate Edge profile under `%LOCALAPPDATA%\CastlesInTheirPrime\OgmoreEdge`. Check the GPU name on screen. Drivers and browser policies affect the result.
- On macOS or another WebGL 2 browser, open [the crossing with performance data](Ogmore.html?stats=1#breeze) or use the standalone **Ogmore.html**. Press **P** to show the frame rate, internal dimensions, triangle count, draw calls and graphics adapter. Choose **Motion** if the browser requests reduced motion.
- Press **F** to fly. Use **A / D** to travel sideways. **W / S** move forward and back. **Q / E** descend and climb. Drag to look around and press **Esc** to return to orbit.
- Try the [inner ward](Ogmore.html?stats=1&fly=1#inner), then the [river](Ogmore.html?stats=1&fly=1#breeze). Watch the reflection as you pass the stepping stones. Look along the keep roofline, narrow slits and tree edges. Compare **Details → Temporal AA in travel** on and off. The meter displays **TAA** when the filter is active.
- Release the controls to return to the stationary renderer. **Pause** at rest, PNG export and **Capture** use the full reference scene. **High detail in motion** bypasses the adaptive path and costs more. The camera can pass through walls.

## Flight results on the Windows laptop

| Adapter and starting point | Canvas | 5C+ FPS | 5C++ FPS | 5C++ mirror updates / frames |
| --- | --- | ---: | ---: | ---: |
| Intel HD 4600, inner ward | 769 × 433 | 10.14 | 14.11 | 10 / 125 |
| Intel HD 4600, crossing | 769 × 433 | 9.95 | 11.98 | 107 / 107 |
| NVIDIA GTX 970M, inner ward | 1100 × 618 | 56.68 | 58.23 | 15 / 514 |
| NVIDIA GTX 970M, crossing | 1100 × 618 | 59.13 | 58.21 | 513 / 513 |

Both releases ran in headless Edge with Direct3D 11 at a 1440 × 810 window size. The listed internal canvas sizes were the same for each before and after pair. Each row averages two 4.4 second flight samples after warm-up. The test counts final canvas draws, which can differ from displayed frames. It simulates alternating left and right travel at about 540 ms intervals, so camera positions vary slightly with scheduling. The 5C+ renderer updated the reflection on every sampled flight frame.

Intel improved by about 39% in the ward and 20% at the river. Its live shadow map is smaller and its flight reflection went from 640 × 360 to 448 × 252. NVIDIA remained close to 60 FPS in the ward and averaged 0.9 FPS lower at the river. Its travelling reflection went from 1280 × 720 to 800 × 450. The NVIDIA runs approached the refresh ceiling. The figures are short local observations, not a promise of speed on another device.

In the middle of each 5C++ run, the test also reversed the default temporal AA setting for one sample. It measured 14.61 and 12.91 FPS on Intel with the filter off and 53.78 and 57.15 FPS on NVIDIA with it on, in ward and river order. These samples give an indication of cost. Natural variation between runs means small differences are uncertain.

[Intel before](reports/travel-intel-before.json) · [Intel after](reports/travel-intel-live.json) · [NVIDIA before](reports/travel-nv-before.json) · [NVIDIA after](reports/travel-nv-live.json)

During development some sideways ward paths briefly returned positive water queries. The moving test checks that a positive result triggers an immediate refresh, that the ward skips at least half the mirror draws and that the crossing updates at least 90% of the time. The stationary ward test separately requires no mirror updates once hidden. In the final NVIDIA ward runs, one query saw water and the reflection refreshed on that draw. A terrain partition experiment was discarded after inconsistent visibility readings and no clear speed gain.

## Changes during travel

**River.** The earlier viewer dropped pending visibility checks whenever the camera moved. This version carries recent GPU results across small steps. Two consecutive hidden results allow the mirror to sleep. The viewer continues testing the water and refreshes on a positive result, a cut, a new lens, a fast movement, or a change in internal size. It also refreshes after 2.6 metres, about eight degrees of rotation or 850 milliseconds while moving. A delayed visibility result could briefly leave a stale reflection as a narrow gap opens. Stop moving to force a full refresh.

**Reflection detail.** During travel the mirror scales separately with canvas area and adapter, in 32-pixel steps with a 320 to 960 pixel width range. Grass blades, tufts, seed heads, rootlets and shingle stay in the main view. Their reflection is omitted during motion. Reflected masonry uses one step less bevel detail. The full 1280 × 720 target returns after movement.

**Shadows and lighting.** On the Intel HD 4600, live animation uses a 1536 × 1536 shadow map for the cached and moving casters. The other tested adapter keeps 3072 × 3072. The reference path always uses 3072 × 3072. The travelling camera samples contact shading at 10 positions instead of 22 and integrates the gate beam at 8 positions instead of 14, keeping its total weight. The beam pass is skipped when the gate lies beyond the effect's 39 metre range. Finer contact shadows can look softer in motion. As in 5C+, moving shadows on cached stationary scenery only change when that layer refreshes.

**Temporal anti-aliasing.** An eight-position sampling sequence, previous camera projection, depth rejection and neighbourhood colour limits combine recent frames in linear HDR. The river plane is excluded from accumulation. New lenses, cuts, size changes, gaps over 350 ms, sharp turns and the return to still quality discard history. Moving leaves and fabric lack independent motion vectors, so fast movement can still soften their edges. The GTX 970M retains four-sample MSAA during travel. The Intel travel path retains one sample per pixel. The two half-float history buffers take about 10.4 MiB at 1100 × 618.

## Choosing temporal anti-aliasing

The test held the travel renderer at the same orbit position, sampled a crop of the keep above the river and compared the colour values against the full paused frame downsampled to the same dimensions. Smaller error indicates a closer match for that crop. It does not measure flicker during movement.

| Adapter | Ordinary travel, RMSE | Temporal travel, RMSE | Default |
| --- | ---: | ---: | --- |
| Intel HD 4600 | 10.09 | 9.43 | Temporal AA |
| NVIDIA GTX 970M | 4.27 | 5.27 | Four-sample MSAA |

The temporal filter improved the single-sample crop on Intel. Adding it on top of MSAA softened the masonry on NVIDIA and increased the error. The default therefore follows the sampling path. Toggle **Details → Temporal AA in travel** to compare on your own screen. **Restore all** restores the adapter-specific default.

[Intel edge test](reports/edges-intel.json) · [NVIDIA edge test](reports/edges-nv.json) · [Intel live checks](reports/quality-default.json) · [NVIDIA live checks](reports/quality-fast.json)

## Still views and controls

All 42 distributed gallery and daylight files match the approved 5C+ copies byte for byte. In paired 1600 × 900 renders, 24 matched exactly before compression. The largest difference in any other image was one level out of 255 in at most 14 channel values per image. The test used the Intel adapter. The final automatic setting change only adjusts the travel filter on the multisampled path.

[Distributed files](reports/stills.json) · [Paired renders](reports/still-render.json) · [Flight and PNG export](reports/flight.json) · [Controls](reports/controls.json) · [Repeated capture](reports/replay.json)

## Offline illumination experiment

The live viewer uses the approved 28-sample, four-bounce atlas. An isolated Blender Cycles study traced indirect skylight at the original texel density on 120 gate and 120 facing charts. The surrounding geometry still obstructs and reflects light. The two test passes used a shared seed. The 256-sample reference used an independent seed.

| Surface | 28 samples, RMSE | 96 samples, RMSE | Error reduction |
| --- | ---: | ---: | ---: |
| Gate | 0.004404 | 0.002562 | 41.8% |
| Masonry | 0.005162 | 0.003081 | 40.3% |

These are root mean square differences in raw linear indirect skylight, before filtering, direct sun, tone mapping and texture compression. The reference itself contains sampling noise. The experiment suggests testing a higher-sample bake on a shadowed architectural close-up. It does not predict an equivalent improvement in the finished image or a faster viewer. See [study measurements](reports/light-study.json) and [the Blender study](tools/bake-study.py).

## Repeating the checks

Run the following from the 5C++ folder on Windows with Node dependencies and Edge installed. The paired tests expect the approved 5C+ folder beside this one. Run performance tests one at a time. The tests use the active browser renderer, which can vary with the operating system, driver and power settings.

```
node tools/check-snapshot.mjs
node tools/travel.mjs intel before
node tools/travel.mjs intel live
node tools/travel.mjs nv before
node tools/travel.mjs nv live
node tools/inspect.mjs
node tools/inspect.mjs --fast
node tools/edges.mjs intel
node tools/edges.mjs nv
node tools/still-check.mjs
node tools/still-render.mjs
```

For a separate lighting study, run `node tools/export.mjs`, then `blender --background --factory-startup --python-exit-code 1 --python tools/bake-study.py`. This needs Blender with Cycles. It writes a diagnostic under work and a JSON report, leaving the production bake alone.

The geometry, gallery and historical research are inherited from 5C+. The travel tests and the new lighting study are specific to 5C++. The automatic checks for reference rendering, controls, free flight and offline operation complement visual review. There is no Mac measurement yet. A useful repeat on the MacBook Pro would record internal dimensions, the active adapter, refresh rate, power mode and frame rate with temporal AA enabled and disabled at the same views.
