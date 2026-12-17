# Newcastle Castle Pass 5 · comparison baseline

Captured 2026-12-17 from the standalone fourth-pass viewer. The archive is 2,730,924 bytes with SHA-256 `00e0f54db93ba00eb49d43769018b2754f2ad198d1328a9951682e4d7643dcc2`. The [capture record](review.json) contains 14 views with their camera matrices, one-metre camera aim points, vertical field of view, light preset, exposure and layer states. The full-resolution images, three motion references and frozen viewer are in the local review archive under `_build/newcastle/pass5/`.

![Matched Newcastle gateway views with raking sun and overcast lighting, from outside and from the ward](gateway-baseline.webp)

The exterior pair and the ward-side pair share their respective cameras. The ward view is a half-turn from the exterior gateway preset. The exterior shows regular, deep joints around the portal and a sharp boundary between dressed stone and wall courses. The reverse view shows the plain arch and the join at the south tower. These are the first surfaces to review in the sample. The [gateway reference sheet](../../../evidence/south-gateway-reference.md) records measured controls and photo viewpoints.

## Measured baseline

Chrome 159.0.8154.59 on a MacBook Pro `Mac16,8` with Apple M4 Pro hardware rendering through ANGLE Metal, macOS 27.0.1. The desktop layout used a 1600 × 1000 viewport at 1×. The mobile layout used a 390 × 844 touchscreen viewport at 3×, subject to the viewer’s device pixel ratio limit. Both runs used the same Mac GPU. A physical phone was unavailable and its time-to-first-frame and frame rate remain open.

| Profile and route | Internal canvas | Median frame interval | P95 frame interval | Draw calls per frame | Triangles per frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop · south gate walk | 1257 × 780 | 16.7 ms | 16.7 ms | 573 | 794,399 |
| Desktop · east-bluff orbit | 1257 × 780 | 16.7 ms | 16.7–16.8 ms | 1,119 | 1,372,408 |
| Mobile viewport · south gate walk | 630 × 960 | 16.7 ms | 16.7–16.8 ms | 183 | 662,081 |
| Mobile viewport · east-bluff orbit | 630 × 960 | 16.7 ms | 16.7 ms | 940 | 1,164,184 |

Each route uses one warm-up and three measured repeats. Draw calls and triangle counts are per-route medians of browser submissions and include all rendering passes. Frame intervals are measured between animation frames that submit WebGL work. They reflect browser presentation cadence, so values near 16.7 ms leave GPU headroom unmeasured. First local compositor opportunity after the viewer submitted its initial render and hid the loader was **609.5 ms desktop** and **561.8 ms mobile viewport**, one new browser context per profile. These timings describe the local standalone file.

## Repeat the comparison

Use the same browser, graphics adapter, viewport and daylight settings. The gate clip follows the native 6.2-second walk. The portal orbit moves sideways around the gateway preset for 3.2 seconds. The east-bluff orbit runs for 4.4 seconds. Motion clips are recorded separately from frame measurements. Both motion routes use reconstructed masonry, raking sun and the foundations hidden.

From the repository root, use the existing Ogmore build dependencies and run the review harness against the frozen viewer or a later candidate. Pass a separate output directory for each candidate.

```sh
node castles/newcastle/threejs/tools/review-baseline.mjs _build/newcastle/pass5/Newcastle-pass4.html _build/newcastle/pass5/review
node castles/newcastle/threejs/tools/review-baseline.mjs _build/newcastle/pass5/Newcastle-pass4.html _build/newcastle/pass5/review --clips-only
```

Review the next gateway sample against these four stills, the south-front view, and the gate and portal clips. The survey supports carrying forward the working 2.36 m opening, shallow segmental rise, tower shell and plinth. The arch profiles, stone and mortar finish, and threshold contact can be refined within that envelope. [Passes 5–11](../../Photorealism-plan.md)
