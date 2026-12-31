# Coity Castle today and around 1500 · guided tour and free flight

[Visual assessment and next six passes](Visual-plan.md) · Coity and Ogmore comparisons, gate study and review criteria.

[Open the viewer](Coity.html) · [Compare with Pass 7](Review.html#release-review) · [Build and performance](review/release/README.md) · [Modelling brief](../README.md) · [Evidence and modelling decisions](../evidence/README.md) · [Photorealism plan](Photorealism-plan.md)

![Coity’s wards, ditch and west approach](review/release/overview.webp)

Open `Coity.html` directly from a local copy of the repository in a WebGL 2 browser. The [entrance](Coity.html#entrance) places you on the west approach facing the present-day ruins. Choose **Step beyond the ruins** to watch the gatehouse rise around the opening as the clock turns back to about 1500. The 4.2-second reveal follows wall height. It makes no claim about the order of construction. With reduced motion it switches immediately. Use the previous arrow at the first stop to replay it. The plain URL, `#ruins` and older `#tour-fabric` links also open on the ruins.

The open door leaves, ironwork, timber trim and gate attendant give scale to the reconstructed west entrance. The fittings, costume and tree positions are illustrative. The gate still follows the site plan. These additions use live shadows alongside the existing indirect light bake. Compare [the west approach today](../../../assets/entrances/coity-ruin.webp) with [the reconstructed approach](../../../assets/entrances/coity-castle.webp).

Look at the exposed tops of the west pier and the opposite footings in the present-day view. Small broken stones interrupt the skyline. As the gate rises, the passage darkens and the rain streaks on the stone soften. The broken stones, staining, wheel marks and grass are illustrative. The original review viewpoints remain available under **Viewpoints**. The two guided stops in the keep use a wider angle from the same corner so you can compare how the ribs meet each pier.

### Loading on a phone

The loading screen stays in place until the first 3D frame has finished drawing. On Android, iOS, coarse-pointer devices and browsers reporting at most 4 GB of memory, Coity uses the compact stone faces shared with Newcastle, lighter vegetation and a smaller shadow map. This keeps the gate openings, the two eras, the tour and free flight available.

If loading fails, select **Try lighter 3D** or open [the lighter entrance](Coity.html?lite=1#entrance). This also reduces texture and screen resolution, turns off baked light and cast shadows, and starts with foliage and household motion paused. **Step beyond the ruins** still animates unless reduced motion is requested. If the browser cannot display 3D, **Show reconstruction** compares still images of the same entrance. The stills are in the repository’s `assets/entrances` folder.

### What survives at the entrance

[Cadw’s architectural listing](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254) identifies the west gate as the main entrance and places the church immediately north-east of Coity Castle. The high part of the inner arch stands on the north side, to the left as you approach. Only the footings remain on the south. The 3D pier, broken spring of the arch and opposite footings use the [Royal Commission west gate plan and section A–B](https://medievalheritage.eu/wp-content/uploads/2025/08/Coity-plan-88.jpg) and the [UK Southwest photograph from inside the ward](https://www.uksouthwest.net/bridgend/coity-castle/coity-west-gatehouse.html). The photograph shows the gap between the raised sections of the surviving parapet.

Across the ward, the model retains the tall west face of the keep and the north-east gate, lowers the barn and south gate to their footings and omits reconstructed roofs and fittings. These are approximate silhouettes based on the listing, with the modern terrain shared between eras. Individual breaks, wall heights, paths and vegetation are illustrative. The model omits the surrounding village, modern visitor furniture and later architectural details outside the medieval model.

Use **Next stop**, **All stops** or the left and right arrows to visit twelve stops. **Expand** opens the reading panel. **Sources** has a transcript, evidence notes and links to the relevant [Cadw listing](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254), [monument record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2853&lang=en) or reproduced Royal Commission drawing. **Listen** plays the synthetic Storyteller recording and stays on as you move between stops. **Mute guide** turns it off. The website loads the recording on demand. The standalone HTML includes it for offline listening. If a recording is unavailable, the browser can use an installed English voice. External references need a connection. Bookmark a stop like [the west gate](Coity.html#tour-west), [the barn delivery](Coity.html#tour-carrier) or [the chapel](Coity.html#tour-chapel).

**Next stop** and the previous arrow play automatic camera moves. The route rises over the outer ward, descends to the barn and circles the gate facing the church. At the keep, a short fade carries the view across solid masonry between rooms. Choose **1×**, **2×** or **4×** with the buttons or number keys. **Skip**, Escape or either arrow key takes you straight to the destination. Reduced motion and **All stops** go directly to the selected view. The comparison switch returns on arrival.

Tap an underlined phrase to open a historical record or drawing in a new tab. On the website, **Guide** opens the companion reading page at the same stop. The [chapter text and links](src/stories.js) also supply the 3D tour and narration. After changing the cameras, run `node tools/route-test.mjs` to check clearance against Coity’s geometry. Rebuild with `node build.mjs` before running `node tools/visitor-test.mjs` in Edge.

Use the eye icon or **H** to hide and restore the controls. The play or pause icon controls foliage and household motion. The sliders open scene settings. Full screen is available in supporting browsers. The tour looks towards the barn porch from the east to show its doorway. **Viewpoints** retains the original review angles.

In portrait mode the [overview](Coity.html#tour-overview) looks along the approach from the west. The road runs up the screen from the outer gate to the inner court. Compare the [lower](Coity.html#tour-vault) and [upper](Coity.html#tour-upper-vault) central piers in succession. The guide adapts the framing to the screen while the original review viewpoints stay available under **Viewpoints**.

Choose **Free flight** or press **F** to take off. Drag one finger to look around in place. Spread two fingers to fly forward or pinch them together to fly backwards. Tap or hold the arrows to move. Use + to rise and − to descend. On desktop, drag with the mouse to look and use WASD to move, Q and E for height and Shift for faster flight. Flight keeps clear of the terrain but can pass through masonry. Escape returns to the tour. Choose **Viewpoints** to open the original camera list. Drag to orbit and scroll or pinch to zoom. Choose **Keep undercroft** to inspect the reconstructed vault. **Play west approach** gives a 22-second view from outside the west gate to inside the inner ward. Press Escape or **Stop west approach** to inspect the current view.

- **North-east gate close-up**, **North-east gate passage** and **North-east gate from the ward** show both openings and their connected reveals. Try **Raking sun** for relief and **Diffuse light** for material colour.
- **Baked daylight** adds Cycles skylight and bounce to the gate, the ground across both wards and the ditch, and the exposed facing within the probe grid. Other presets, alternative or hidden roofs, evidence highlighting and barn supplies use live light. [Matched lighting views](Review.html#release-light)
- **Keep undercroft** and **Upper keep vault** show the difference between the heavy plain ribs and the chamfered ribs above. **Vault inspection light** adds a local light for examining the ribs and piers.
- **Highlight inferred details** marks the selected masonry, vault completions, gate fittings, roofs and crossings in ochre.
- **Chapel roof** compares the earlier lower gable and the default later gable on the same c.1500 walls. **Show inferred roofs** toggles both profiles and the other roofs.
- **North-east ditch** shows the bank and timber crossing at ground level. **Motion** pauses and resumes the foliage and household together. It starts off when the browser requests reduced motion. **Barn supplies** adds an illustrative timber stack and cask.
- **Settings → Household** shows the [attendant at the west gate](Coity.html#attendant), a [carrier at the porch](Coity.html#carrier) and a [walker crossing the yard](Coity.html#walker). Their appearance, clothing, actions and provisions are conjectural. Turn on motion in **Across the ward** to follow the walker. The attendant shares the walker's portrait asset and has his own clothes, staff, features and movements. The carrier and walker use detailed models on approach. The lighter retry and `?residents=lite` keep the dressed stand-ins and omit the attendant. Compare [lightweight](Coity.html?residents=lite#carrier) and [detailed](Coity.html?residents=full#carrier) views.

## What carries over from Ogmore

Coity uses Ogmore’s depth-based contact shading on desktop. Both desktop and compact views use a pitted mineral texture, shallow lime joints, rain staining and darker stone at the foot of the walls. The camera and daylight atlas stay fixed when comparing [the inner arch](Coity.html#gate-reverse) with [plain materials](Coity.html?finish=plain#gate-reverse) or [the outer arch](Coity.html#portal) with [its plain version](Coity.html?finish=plain#portal). The plain option also omits the extra west gate fittings, shutters and passage doors. The terrain finish, trees and tour remain current in both versions.

The wall core, passage, threshold levels, gate charts and terrain retain their original Cycles geometry. A small surface map follows the ground height and attenuates ambient sky inside the vaults and gateways. Narrower bevels and the flush inner facing change only the visible layer. The west gate's open leaves, sill stones, timber grille, projecting courses, verge, shutters and domestic doors are inferred. They receive and cast live shadows. Use **Highlight inferred details** to locate them. The Cycles export omits these additions, the illustrative planting and moving figures. Devices without floating-point colour attachments use direct rendering with the stone treatment.

The ground shader blends compacted silt and gravel across the approach. Low stones use a single indexed mesh that extends below the terrain. A small texture drawn locally from a fixed seed supplies the grass blades and seed heads. Each clump uses four triangles, with fewer neighbouring plants in compact mode. The grass bends in the wind and recedes into the ground texture in the distance. No extra downloads are needed. The updated ground finish reproduced the scene hash recorded in `bake/daylight.json` with Node 24.22.3.

The scene follows Ogmore’s metric local grid, sampled LiDAR terrain, procedural masonry and roofs, reusable surface maps, fixed review cameras and standalone Three.js build. Coity’s geometry is new. Local coordinates use British National Grid metres east and north from **E 292300, N 181500**. Scene heights are relative to **65 m** in the source DTM. A 1 m mesh covers the castle and immediate approaches, with coarser spacing towards the horizon. The terrain represents the current site.

| Source | What to edit |
| --- | --- |
| [Layout.json](src/Layout.json) | Curtain centrelines, footprints, working wall heights and approach |
| [architecture.js](src/architecture.js) | Ward walls and evidence-group assembly |
| [restoration.js](src/restoration.js) | West pier, broken outlines, exposed masonry inside the keep and northern curtain, and rising walls |
| [surveyed-buildings.js](src/surveyed-buildings.js) | Keep and vaults, gate façades and passages, chapel east end |
| [north-east-gate.js](src/north-east-gate.js) | Portal profiles, passage, sill and timber crossing |
| [gate-light.js](src/gate-light.js) | Local gate charts, contiguous ground chart and exterior light probes |
| [finish.js](src/finish.js) and [surfaces.js](src/surfaces.js) | Contact shadows, gate corners, stone joints, sheltered areas, slate and timber |
| [fittings.js](src/fittings.js) | West gate leaves and eaves, shutters and domestic doors |
| [facing.js](src/facing.js) and [slate.js](src/slate.js) | Opening-aware facing courses and overlapping roof slates |
| [ground.js](src/ground.js) and [landscape-detail.js](src/landscape-detail.js) | Modern terrain, illustrative wear and paving, rooted vegetation |
| [app.js](src/app.js) and [sky.js](src/sky.js) | Views, route playback, lighting and matching sky |
| [tour.js](src/tour.js) | Numbered stops, transcripts, evidence and source links |
| [ward.js](src/ward.js) | Delivery, walking route, shadows and detailed figures |

Reproduced Royal Commission measured drawings and photographs of the surviving fabric guide the massing and close-up detail. Stone courses and slate laying are representative. Lost upper fabric, timber fittings, roof profiles and medieval threshold levels remain provisional. The account of the hall stair and the malting kiln beneath the kitchen follows Cadw’s listing. These interior details are described in the tour and omitted from the model.

## Rebuild

From this directory, with Node.js 24:

```sh
npm ci
npm run build
```

The build reads the packed ground in `assets/ground.bin`, downsizes existing maps from Ogmore’s Three.js assets and bundles the [coursing routine used for Newcastle](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/newcastle/threejs/src/facing.js). It writes `Coity.html`. To regenerate the packed ground, obtain the linked SS9281 DTM and pass it to `python3 sample-ground.py /path/to/wg_del_21_292181_20220113dtm.tif` with Rasterio and NumPy installed. The sample coordinates use the centres of the source raster cells. The output contains two grid dimensions and coordinate axes in half-metres, followed by signed little-endian centimetres relative to the vertical origin.

## Credits

The shared [Ogmore household](../../ogmore/threejs/Household-rollout.md) supplies the carrier, walker and their motion. All three residents use Ogmore’s facial expressions, skin, fabric and reflection shaders. The [motion and face credits](../../ogmore/threejs/WATCHMAN-LICENSE.txt) are embedded in the offline file. Coity uses its own terrain for foot and basket contacts. On desktop, close views add moving shadows and soften the background behind the selected figure. AI assistance was used for the viewer code, comparison checks and draft narration based on the [Coity evidence register](../evidence/README.md).

- Welsh Government LiDAR via DataMapWales, tile **SS9281**, DTM and DSM acquired **2022-01-13**. The model includes a subset of the DTM, with varying grid spacing and centimetre quantization. The DSM was consulted for alignment. Contains public sector information licensed under the Open Government Licence v3.0. [Tile catalogue](https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023) · [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)
- Cadw’s ground plan was used as a visual reference for the working footprint. The drawing is available from [People’s Collection Wales](https://www.peoplescollection.wales/items/575074).
- Charlotte Baglioni’s **Old Stone Wall** and **Leafy Grass**, Rob Tuytel’s **Medieval Wood**, **Roof Slates 03** and **White Plaster Rough 01**, Greg Zaal and Jarod Guest’s **Kloppenheim 03 Pure Sky**, Dimitrios Savva and Rico Cilliers’ **Rock Pitted Mossy**, and eye-candy.xyz’s **Stony Dirt Path**. The reduced maps use the same CC0 sources as Ogmore. The plaster image is desaturated and lightened for fine surface grain. The mottling mask is a greyscale reduction of Rock Pitted Mossy. [Ogmore map credits and source files](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/assets/credits.json) · [Poly Haven licence](https://polyhaven.com/license)
- Three.js and OrbitControls are covered by the [MIT licence](THREE-LICENSE.txt).

## Visitor checks

Run `node tools/ruin-edges-test.mjs` to check the exposed ends of the north curtain and west keep wall against the model. The rubble profiles are illustrative. Look down through the keep window and along the northern wall while winding the clock in both directions. The space under the coping should stay closed and the window should stay open.

With the Ogmore and Coity dependencies installed and Edge available, run `node tools/visitor-test.mjs`. This checks the compact tour with Playwright’s Pixel 7 emulation and captures the introduction, west gate and three figures in `node_modules/visitor-review/`. It exercises the reading panel, controls, light presets, roof and evidence states and substitutes a speech test double to verify narration sequencing independently of installed voices. A separate trial blocks WebGL, checks the two stills and lets the lighter retry start with graphics enabled. Supply a hosted viewer URL as the first argument to test that version. Set `SOFTWARE=1` for SwiftShader. A simulated viewport does not measure physical phone performance.
