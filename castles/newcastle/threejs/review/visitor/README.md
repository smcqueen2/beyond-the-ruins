# Newcastle visitor review

[Guided tour](../../Newcastle.html#tour-overview) · [Ruins](../../Newcastle.html#ruins) · [Ward walker](../../Newcastle.html#walker) · [Gate guard](../../Newcastle.html#attendant) · [Historical evidence](../../../evidence/README.md)

## Household close views

Use **All stops** to meet the gate guard or follow the ward walker. Both use the Ogmore household's facial expressions, skin, woven wool and metal shaders. The guard keeps his belted tunic and hood. The position of each boot and the foot of the spear follow the slope. Neither figure represents a documented resident.

The reflection map comes from Ogmore and approximates the light on eyes and metal. A separate shadow projection follows the nearer figure on desktop. Compact devices retain the ground contact patches and cached castle shadows. The two figures use the same licensed walker file, requested when the reconstructed ward is shown and embedded in the offline viewer.

Run `node tools/check-sentry.mjs` to check both mesh resolutions, the grip and footing geometry, the cornea mask and six expression poses. The visitor test opens the guard and walker views with the motion controls.

## West tower and gateway

![West tower above the south gateway. The left side shows the previous surface and the right side shows the weathered finish.](weathering.webp)

Edge desktop, 1400 × 900, raking sun and baked light. Each pair uses the same camera. The left column comes from the first tour trial with the earlier surface. The right shows the new finish. The marker moved to leave the opening clear and point to the carved panels.

The rubble now varies across beds and individual stones. The portal dressings receive less colour variation. At the base, damp follows the height of the local hill, including the interpretive approach grade. Short grass and grit break up the edge of the track. These surface effects, like the vegetation, are illustrative. The new grit and grass disappear with the reconstructed layer or when the footings are on.

The geometry used by Cycles, survey alignment, terrain heights, mapped receiver charts and shared facing generator are unchanged. The display shader adds weathering after the underlying stone colour. The original indirect light does not model small local colour changes or the new verge. The normal map now comes from wrapped height differences in the displayed stone image. Grass, path, bark and sky use WebP at their previous resolutions.

## Reading the site

Seven stops contrast the two faces of the south gateway, explain the west slit and its splay, and close on the mixed-period foundations. The ruins view is a cutback. The modern door, steps, later Tudor changes and possible earlier keep have not been reconstructed. **Listen** plays the synthetic Storyteller recording of the visible paragraphs. Choose **Expand** before listening to include the evidence notes. The website loads the recording on demand. The standalone HTML includes it for offline listening. If a recording is unavailable, the browser can use an installed English voice.

The walker, his clothing, his gestures and his route are AI-assisted interpretations for scale. His route stays inside the ward, with shoe heights and soft contact shadows fitted to the terrain triangles.

![The imagined walker in a red tunic and blue cape on the track inside the gateway.](walker.webp)

## Repeat the checks

With the pinned Ogmore dependencies installed, run from the Newcastle threejs directory in PowerShell.

```powershell
node build.mjs
node tools/visitor-test.mjs Newcastle.html "$env:TEMP/Newcastle-review"
$env:BROWSER_CHANNEL='msedge'
node build.mjs --live "$env:TEMP/Newcastle-live.html"
node tools/check-gate-light.mjs Newcastle.html "$env:TEMP/Newcastle-live.html"
```

The 4,468,772-byte offline viewer passed the Edge tour, ruins and rebuild, animated gate walk, resident visibility and pause, keyboard flight and simulated 390 × 844 touch checks. Reduced motion skips the gate walk and pauses the figure. The browser test blocks external requests.

Each stop now offers a local explanation with links to the relevant record or survey. The checks open the east bluff explanation, compare the cutback from the same position, verify the tour stays on stop six, then restore the baked reconstruction. Shorter labels leave more stonework visible. Comparing layers dismisses the marker because its target may disappear. The geometry and both Cycles atlases are unchanged.

Both daylight presets passed with 79,036 mapped stone triangles. Switching between live and baked light at the gateway changed the mean absolute 8-bit channel value by 0.726 in sun and 1.301 under overcast skies. Layer fallback and missing, stale and damaged atlas checks passed. Physical phone performance and speech quality require separate review. No new hardware timing or full parity claim is made.
