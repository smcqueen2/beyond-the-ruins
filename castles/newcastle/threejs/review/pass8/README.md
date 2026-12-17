# Newcastle Castle Pass 8 · ward masonry

Reviewed 2026-12-17. The south gateway finish now extends to the two towers, the inner and outer faces of the curtain, and the low courtyard remains. The sample uses the same rock and plaster grain for colour, normal relief and roughness. Dressed corner blocks and opening surrounds have finer joints than the rubble. The layout, terrain data and daylight presets are the same as in Pass 7. [Open the viewer](../../Newcastle.html) · [Fabric and reconstruction evidence](../../../evidence/README.md#eighth-pass-ward-masonry)

![Pass 8 views of the west tower entrance and surviving chamber, east batter and courtyard foundations](ward-details.webp)

## Viewpoints to compare

| View | What changed |
| --- | --- |
| [South front](../../Newcastle.html#south) and [west tower](../../Newcastle.html#west) | Cut corner stones, courses across the batters, and fitted coping and wall-walk slabs. The west slit still has a narrow exterior throat and wider stone-lined inner reveal. |
| [West side from the ward](../../Newcastle.html#west-ward) | The doorway has a lined passage and dressed arch. With **Reconstructed masonry** off, the chamber returns and exposed cores show separate masonry surfaces. This view keeps the threshold and the break above it visible. |
| [North curtain](../../Newcastle.html#north) and [east bluff](../../Newcastle.html#bluff) | Fitted courses run around the mitred return and down the east batter. Smaller rubble and a broken stone crown are visible in the surviving view. The reconstructed facing and crenellations express the working medieval silhouette. |
| [Courtyard foundations](../../Newcastle.html#foundations) | Irregular stones now cover the tops and exposed ends of the low walls, including the rounded south-east foundations. The detached north trace and recorded breaks around the eastern groups remain visible. |

The east batter’s old facing was interpolated across each sample interval. Where the slope changed quickly, the backing triangles emerged through the new shallow stonework. The veneer now follows the same diagonals as the backing. In the west tower, the lower ward wall’s comparison layer now carries both the exposed cut surfaces and the chamber lining revealed beside them.

![Matched reconstructed and surviving views of Newcastle’s east and north curtains](curtain-comparison.webp)

The [Pass 7 comparison](pass7-comparison.webp) uses the same camera, layer state and daylight on each side. The full review set contains 15 matched pairs, including the west entrance, slit, east-batter close-up and foundations. Cadw documents the loss of the east facing and the three groups of foundation traces. [Cadw scheduled monument record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354)

## Geometry and lighting checks

Scene rays check the 2.36 m south gateway at both jambs and under the segmental head, the west tower’s approximately 5 m chamber, the open ward doorway and splayed slit, and both joins to the west curtain. Additional rays check the north and east crests, the footing of the east batter on the slope, the north-east corner and the gaps between foundation runs.

The gateway bake was regenerated against the updated stonework using the same four charts, Raking sun, 192 samples and four bounces. The broader ward continues to use live lighting. The refreshed atlas is available through **Baked gateway light** with the standard layers. [Gateway lighting method](../pass7/README.md) · [Updated atlas manifest](../../bake/raking-sun.json)

## Viewer measurements

The standalone viewer is **2.87 MB**, down from **4.11 MB** after the shared stone finish replaced the older masonry maps. On the M4 Pro in Chrome 159, three repeat runs of the gate walk and east-bluff orbit stayed at **16.7–16.8 ms p95** at the desktop layout and **16.7 ms p95** at the mobile layout. Both layouts used the same Mac GPU. The desktop gate walk submitted a median **682 draw calls** and the east-bluff orbit **1,353**. The first local frame took about **791 ms** in the desktop test. [Measurements and camera settings](review.json)

## Repeat the comparison

From the repository root, run the review harness against the saved Pass 7 viewer and the current candidate. It records camera matrices, field of view, lighting and layer state. `--ward-stills` produces the 15 matched camera poses. `--clips-only` records the entrance and bluff motion, and the default run measures the gate walk and east-bluff orbit at desktop and mobile widths.

```sh
node castles/newcastle/threejs/tools/review-baseline.mjs _build/newcastle/pass7/final/Newcastle.html _build/newcastle/pass8/baseline --ward-stills
node castles/newcastle/threejs/tools/review-baseline.mjs castles/newcastle/threejs/Newcastle.html _build/newcastle/pass8/candidate --ward-stills
```

The proposed next pass deals with the hill’s landscape surfaces, graded paths and vegetation. [Photorealism plan](../../Photorealism-plan.md#pass-9--finish-newcastle-hill-from-ground-level-to-overview)
