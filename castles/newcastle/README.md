# Newcastle Castle, Bridgend · c. 1190

[Inspect the north curtain](threejs/Newcastle.html#north) · [See the east bluff](threejs/Newcastle.html#bluff) · [Review the courtyard foundations](threejs/Newcastle.html#foundations)

The scene shows the late 12th-century stone ward on Newcastle Hill. Around 1190 is an illustrative date for that phase. The exact date of completion and the patron for each part remain uncertain. [Cadw scheduled monument GM063](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354) · [RCAHMW site record](https://coflein.gov.uk/en/sites/93036)

## Explore the castle and hill

Begin at [today’s south gate](threejs/Newcastle.html#entrance). Look up from the grass at the broken wall above the carved arch. Choose **Step beyond the ruins** to watch the clock turn back to around 1190 as the walls rise. The seven-stop guide then opens above the hill. **Replay from today** returns to the approach. With reduced motion enabled the button opens the guide immediately. [Evidence for the entrance](evidence/README.md#the-south-gate-today)

To skip the introduction, open [the seven-stop guided tour](threejs/Newcastle.html#tour-overview) to enter the south gate, compare the west tower’s two faces and see the rounded foundations. **Listen** uses your browser’s voice where available. Dragging the camera dismisses the marker. **Free flight** begins at the current eye position. Drag one finger to look around in place. Spread two fingers to fly forward or pinch them together to fly backwards. Tap or hold the arrows to move. Use + to rise and − to descend. On desktop, drag with the mouse to look, use WASD to move and Q/E to descend or rise. Escape returns to orbit. Flight can pass through walls.

At each stop, choose **Expand** or select the + on the scene for a closer look at the evidence. Open **Sources** and then **How do we know?** for links to the records. The explanations work offline. Use **All stops** to jump to another chapter or explore on your own. The eye button or H hides the controls. [Evidence for the seven stops](evidence/README.md#guided-tour)

At [stop 7](threejs/Newcastle.html#tour-foundations), find the gap in the wall beside the gravel. Choose **Beyond the ruins** to see a doorway in the same spot. The [possible hall and north building](threejs/Newcastle.html#buildings) show one interpretation of the yard. Two hearths suggest successive uses of the eastern site, but the surviving walls may be later than 1190. The northern building is undated. [Compare the accounts](evidence/README.md#interpreting-the-courtyard).

At the entrance and each guided stop, switch between **Present day** and **Beyond the ruins** without moving the camera. Try the [east bluff](threejs/Newcastle.html#tour-bluff) to see the missing stone facing. The last stop opens on the recorded foundations. Moving to another stop restores its intended layers. The switch disappears when you leave the tour. The sliders button opens **Scene settings** for independent control of layers and lighting. The plain URL and [#ruins](threejs/Newcastle.html#ruins) also open at the present-day entrance.

[Meet the ward walker](threejs/Newcastle.html#walker) follows an imagined resident across the yard. Drag to release the camera, or pause to look at his clothing. **Inside the ward** also shows him from a fixed viewpoint. Reduced motion starts the figure paused. An attendant stands beside the route through the gate. Both figures, the cart, casks and pots give a sense of scale. They disappear when you select the ruins or recorded foundations. [Visitor review and limitations](threejs/review/visitor/README.md)

Open `threejs/Newcastle.html` in a WebGL 2 browser. The viewer works offline. Drag to orbit, and scroll or pinch to zoom. Select a fixed view or choose **Fly over the south gate** to move from the south approach into the ward. Reduced motion goes straight to the ward. Use the linked text at each stop to follow the evidence.

The full-screen loading panel stays in place while the viewer builds the hill, masonry and lighting and draws the first view. On touch devices and browsers reporting 4 GB of memory or less, the viewer uses smaller shadows and a simpler edge profile on individual stones. The worked gateway retains its raised detail. [Try lighter 3D](threejs/Newcastle.html?lite=1#entrance) also limits the canvas to one pixel per CSS pixel and disables multisample antialiasing.

Choose **South gateway** to inspect the Sutton stone dressings, shaped voussoirs, carved panels and plain ward-side arch. The sample also refines the passage lining, fitted threshold stones and the masonry where the gate meets the adjoining tower and curtain. Compare the geometry and textured finish under both daylight presets. [Pass 6 review](threejs/review/pass6/README.md)

Switch on **Baked daylight** in either **Raking sun** or **Overcast** to compare Cycles skylight and reflected sunlight with live fill. The bake covers the gate passage, tower reveals, the north and east ward faces and the nearby ground. The surviving-masonry and foundation comparisons use live light so their shadows follow the selected layers. [Daylight comparison](threejs/review/completion/README.md#pass-10--daylight)

The eighth pass carries the stone finish around the ward. The **West tower** and **West curtain from the ward** views show the dressed slit and doorway. **North curtain** and **East bluff** show the battered plinths and the difference between the reconstructed facing and exposed rubble. **Courtyard foundations** shows the low broken crowns and recorded gaps. [Pass 8 ward masonry review](threejs/review/pass8/README.md)

Choose **North curtain** to see the higher northern stretches and **East bluff** to see how the long east wall is founded on the slope. Turn off **Reconstructed masonry** to see the lower curtain profile and the exposed east wall core. Switch between **Raking sun** and **Overcast** to compare the stonework from the same view.

**Courtyard foundations** opens the recorded-remains layer. It shows the fragmentary north building, the open entrance in the north-east foundation group and the rounded south-east foundations with their partial partitions. The comparison includes surviving traces from different periods and the gravel visible around the east foundations today.

The fourth pass fits the north and east crest profiles to the surviving wall and uses the existing stonework and lighting. The upper curtain, parapets and the original east facing are interpretive. The west tower and south gateway studies remain accessible from the viewpoint list. [North and east evidence](evidence/README.md#fourth-pass-north-and-east-curtains-and-courtyard-foundations) · [West tower evidence](evidence/README.md#third-pass-west-tower-and-curtain) · [South front evidence](evidence/README.md#second-pass-south-gateway-and-tower)

The hill finish adds worn turf, exposed soil, a route from the south approach through the gateway, and local trees and shrubs. The ward and east-bluff views show how the turf and stone meet on the LiDAR ground. [Landscape evidence](evidence/README.md#ninth-pass-newcastle-hill) · [Passes 9–11 review and measurements](threejs/review/completion/README.md) · [Photorealism plan](threejs/Photorealism-plan.md)

## Rebuild

From the repository root, use Ogmore’s pinned build dependencies.

```sh
npm --prefix castles/ogmore/threejs ci
node castles/newcastle/threejs/build.mjs
node castles/newcastle/threejs/tools/check-sentry.mjs
node castles/newcastle/threejs/tools/check-casks.mjs
node castles/newcastle/threejs/tools/tour-path-test.mjs
node castles/newcastle/threejs/tools/visitor-test.mjs
```

The test covers the entrance, tour, replay, reduced motion and a touch browser without the newer native base64 decoder. It checks that the entrance button fits in portrait and landscape. The shared loading panel comes from [journey-loader.mjs](../../scripts/journey-loader.mjs) at build time.

The build embeds the Three.js runtime, terrain and material maps in `Newcastle.html`. Edit [Layout.json](threejs/src/Layout.json) to adjust plan points, the gate, towers and terrain bounds. The committed terrain crop is sufficient for the viewer build. To regenerate it from the [source DTM GeoTIFF](https://dmwproductionblob.blob.core.windows.net/lidar-zips/2020-22/dtm/wg_del_21_290180_20220113dtm.tif), install `tifffile`, `numpy` and `imagecodecs` in a Python environment and run `python castles/newcastle/threejs/tools/crop-terrain.py /path/to/SS9080-dtm.tif`.

## Evidence and credits

- [Evidence and modelling notes](evidence/README.md) record phases, historical confidence, sources and survey gaps.
- [Ward schematic](evidence/ward-plan.svg) · [Gateway schematic](evidence/south-gateway.svg) show relationships and the features to measure.
- The working footprint uses B. H. St. J. O’Neil and H. J. Randall’s public-domain Ministry of Works guidebook plan. [1949 plan and reuse terms](https://commons.wikimedia.org/wiki/File:Newcastle_Bridgend_Plan.jpg)
- Terrain contains public sector information from Welsh Government and Natural Resources Wales through DataMapWales, licensed under OGL v3.0. [LiDAR tile catalogue](https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023/metadata_detail) · [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)
- The viewer reuses Ogmore’s CC0 stone, grass, path, bark and sky maps. The close stonework uses the **Rock Pitted Mossy** map with colour adjusted for Sutton stone. [Poly Haven asset credits](../ogmore/threejs/assets/credits.json) · [Three.js and OrbitControls MIT licence](threejs/THREE-LICENSE.txt)
- [Ogmore household credits and licences](threejs/WATCHMAN-LICENSE.txt) cover the adapted Rocketbox head, fitted clothing and motion curves. The gate attendant reuses the walker’s face.
