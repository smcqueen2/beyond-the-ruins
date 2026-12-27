# Beyond the Ruins

A field guide to Britain’s ruined castles and how they might have looked in use. The catalogue spans Wales, from the dunes at Candleston to the Dee estuary at Flint. The project combines present-day photographs, historical evidence and AI-assisted 3D reconstruction.

Each ruin page has **Historical confidence** notes that explain which features are documented, which are inferred and which are speculative.

[Explore the live site](https://beyond-the-ruins.pages.dev/) · [Map of the ruins](https://beyond-the-ruins.pages.dev/?view=map#explore) · [Fly through Ogmore Castle](https://beyond-the-ruins.pages.dev/castles/ogmore/threejs/Ogmore.html?fly=1#entrance)

Choose **List** or **Map** to browse the same collection by area. On the map, select a number to separate nearby sites, then choose a castle pin for its photograph. In either view, select the card to open the ruin’s page. The top map button brings all matching sites back into view.

On a touch screen, choose **Free flight** at any ruin. Drag one finger to look around in place through a full 360°. Spread two fingers to fly straight forward or pinch them together to fly backwards. Tap or hold the arrows to move. Use + to rise and − to descend.

## Contribute a ruin

You can contribute a site suggestion, a photograph with reuse permission, historical research or a 3D reconstruction. A catalogue entry with a sourced description and historical confidence notes is a complete first contribution.

- [Propose a ruin](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=propose-a-ruin.md) with its location, sources and any material you can share.
- [Review the visitor feedback release](docs/visitor-feedback.md) for the tour, restoration, controls and verification notes.
- [Read the contributing guide](CONTRIBUTING.md) for the catalogue format, photo credits, reconstruction stages and pull request checks.
- [Build a 3D reconstruction](docs/realism/README.md) with the Ogmore workflow, comparison images and a task template for human and AI contributors.
- [Browse open issues](https://github.com/smcqueen2/beyond-the-ruins/issues) to find work already under discussion.

## Preview locally

From the checkout, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the local homepage](http://127.0.0.1:8000/). Python serves the static files. The catalogue needs only a browser. For the 25 shared 3D viewers, [build the local runtime or a standalone HTML copy](scripts/wards/README.md#reproduce-the-viewer) first.

| Path | Contents |
| --- | --- |
| [index.html](index.html), [ruin.html](ruin.html) and [about.html](about.html) | Homepage, castle details and project story |
| [assets/ruins.js](assets/ruins.js) | Catalogue entries, [locations and sources](docs/ruin-locations.md), areas, statuses and destinations |
| [assets/map/](assets/map/) | Interactive map, [terrain credits](docs/map-relief.md) and [maintenance notes](scripts/map/README.md) |
| [assets/photos/](assets/photos/) | Photographs used on the site |
| [assets/video/](assets/video/) | Desktop and phone editions of the homepage film, its poster and the About page still |
| [castles/](castles/) | Per-castle evidence, reconstruction sources and viewers |
| [Site build](scripts/build-pages.sh) | Checks and files for the Cloudflare Pages deployment |

## Reconstruction research packs

### Castles with individual viewer builds

| Ruin | Modelling brief and evidence | Schematics |
| --- | --- | --- |
| Coity Castle | [Photorealism viewer](castles/coity/threejs/Coity.html) · [Comparison gallery](castles/coity/threejs/Review.html#release-review) · [Modelling brief](castles/coity/README.md) · [Evidence and sources](castles/coity/evidence/README.md) | [Site relationships](castles/coity/evidence/site-relationships.svg) · [Keep volume](castles/coity/evidence/keep-volume.svg) |
| Newcastle Castle | [North curtain](castles/newcastle/threejs/Newcastle.html#north) · [Courtyard foundations](castles/newcastle/threejs/Newcastle.html#foundations) · [Modelling notes](castles/newcastle/README.md) · [Evidence and sources](castles/newcastle/evidence/README.md) | [Ward plan](castles/newcastle/evidence/ward-plan.svg) · [South gateway](castles/newcastle/evidence/south-gateway.svg) |
| Ogmore Castle | [Viewer](castles/ogmore/threejs/Ogmore.html#entrance) · [Rebuild guide](castles/ogmore/README.md) · [Evidence and interpretation](castles/ogmore/evidence/README.md) | [Plan comparison](castles/ogmore/evidence/Review.png) · [Ward study](castles/ogmore/evidence/Ward.png) |

### Site studies and guided reconstructions

Choose a castle for its modelling brief or follow the study topic to the evidence. Each brief links to its reference photograph. Each castle’s page offers **Take the 3D tour** and **Read the illustrated guide**. The illustrated guides work without JavaScript or 3D and link to individual stops. In 3D, read at your own pace, compare the ruin with the reconstruction and speed up or skip each camera move. The same page includes the ruin’s history, photograph and confidence notes. The [lighting and evidence register](scripts/wards/Lighting.md) links the 25 shared-viewer tours to their sources and matched renders. These studies use Ogmore’s building, sky and figure code. Each has a separate Cycles bake for its own architecture and terrain. Ogmore, Coity and Newcastle use their own viewers and lightmaps. Modern LiDAR supplies the surrounding relief. Medieval ground levels, building heights and lost features remain interpretive. See [authoring a site](scripts/wards/README.md) for the coordinate system and tests. Where available, use the linked ground plan to compare the surviving layout with the proposed scene. Each proposed period is a starting point for a reconstruction. The records distinguish surviving fabric, interpretation and gaps in the evidence.

| Castle | Proposed period | Evidence and sources |
| --- | --- | --- |
| [Candleston Castle](castles/candleston/README.md) | Around 1510 | [How did the hall connect to the tower?](castles/candleston/evidence/README.md) |
| [Carreg Cennen Castle](castles/carreg-cennen/README.md) | Early 14th century | [From the stepped approach to the cave](castles/carreg-cennen/evidence/README.md) |
| [Castell y Bere](castles/castell-y-bere/README.md) | Around 1290 | [Where did the first enclosure end?](castles/castell-y-bere/evidence/README.md) |
| [Chepstow Castle](castles/chepstow/README.md) | Around 1300 | [Climbing the ridge from the Wye](castles/chepstow/evidence/README.md) |
| [Cilgerran Castle](castles/cilgerran/README.md) | Late 13th century | [Two towers with different ways in](castles/cilgerran/evidence/README.md) |
| [Criccieth Castle](castles/criccieth/README.md) | Around 1275 | [A gatehouse before its upper floors changed](castles/criccieth/evidence/README.md) |
| [Denbigh Castle](castles/denbigh/README.md) | Around 1363 | [Why does the gate passage turn?](castles/denbigh/evidence/README.md) |
| [Dinefwr Castle](castles/dinefwr/README.md) | Around 1300 | [Where was the entrance to the keep?](castles/dinefwr/evidence/README.md) |
| [Dolforwyn Castle](castles/dolforwyn/README.md) | Around 1276 | [Crossing the ditch inside the castle](castles/dolforwyn/evidence/README.md) |
| [Dolwyddelan Castle](castles/dolwyddelan/README.md) | Around 1290 | [Which parts of the keep belong on the skyline?](castles/dolwyddelan/evidence/README.md) |
| [Flint Castle](castles/flint/README.md) | Around 1300 | [Why did the largest tower need its own bridge?](castles/flint/evidence/README.md) |
| [Grosmont Castle](castles/grosmont/README.md) | Around 1350 | [What changed when the castle became a residence?](castles/grosmont/evidence/README.md) |
| [Harlech Castle](castles/harlech/README.md) | Around 1330 | [From the sea gate to the gatehouse apartments](castles/harlech/evidence/README.md) |
| [Kenfig Castle](castles/kenfig/README.md) | Late 13th century | [How did the town meet the keep?](castles/kenfig/evidence/README.md) |
| [Kidwelly Castle](castles/kidwelly/README.md) | Around 1430 | [Two lines of defence above the river](castles/kidwelly/evidence/README.md) |
| [Laugharne Castle](castles/laugharne/README.md) | Around 1592 | [From the gatehouse basement to Perrot’s courtyard](castles/laugharne/evidence/README.md) |
| [Llanblethian Castle](castles/llanblethian/README.md) | Early 14th century | [Two faces of the gatehouse](castles/llanblethian/evidence/README.md) |
| [Montgomery Castle](castles/montgomery/README.md) | Around 1290 | [Two cuts across a ridge](castles/montgomery/evidence/README.md) |
| [Pennard Castle](castles/pennard/README.md) | Early 14th century | [Reading the gate from the courtyard](castles/pennard/evidence/README.md) |
| [Raglan Castle](castles/raglan/README.md) | Around 1469 | [Which entrance did a visitor use?](castles/raglan/evidence/README.md) |
| [Rhuddlan Castle](castles/rhuddlan/README.md) | Around 1290 | [Where did the river meet the dry moat?](castles/rhuddlan/evidence/README.md) |
| [Skenfrith Castle](castles/skenfrith/README.md) | Around 1250 | [How did supplies reach the keep from the Monnow?](castles/skenfrith/evidence/README.md) |
| [Swansea Castle](castles/swansea/README.md) | Mid-14th century | [Finding the river beneath the city](castles/swansea/evidence/README.md) |
| [Tenby Castle](castles/tenby/README.md) | Around 1300 | [What stood between the harbour and the summit?](castles/tenby/evidence/README.md) |
| [White Castle](castles/white-castle/README.md) | Late 13th century | [The castle that changed its entrance](castles/white-castle/evidence/README.md) |

## Publishing the site

Cloudflare Pages serves [Beyond the Ruins](https://beyond-the-ruins.pages.dev/). Follow the [deployment guide](scripts/cloudflare/README.md) to publish and verify a release. The [build script](scripts/build-pages.sh) checks the catalogue, builds Ogmore from source and packages the site in `_build/pages`. [Viewer staging](scripts/stage-viewers.mjs) separates the large offline files into small HTML pages and cacheable resources. The build then creates the 25 shared tours and their illustrated guides, along with guides for Coity and Newcastle.

The tracked Ogmore, Coity and Newcastle viewer files are self-contained offline snapshots. The other 25 tours use a shared browser bundle and need the build below before local HTTP preview. For the latest Ogmore tour, run the following commands from the repository root with Node.js 24. This refreshes the local `Ogmore.html` snapshot using the existing lighting data. To serve the guided studies from the repository root, also run `node scripts/stage-viewers.mjs` then `node scripts/wards/build.mjs`, `node scripts/wards/build.mjs --local` and `node scripts/readers/build.mjs --local` from the root after this build.

```sh
cd castles/ogmore/threejs
npm ci --ignore-scripts --no-audit --no-fund
node -e "require('node:fs').mkdirSync('work', { recursive: true })"
npm run build
```

The [flight controller](castles/ogmore/threejs/src/flight.js) is shared by all 28 sites. After changing it, rebuild the Coity and Newcastle snapshots as well as Ogmore before staging. Run `node scripts/mobile-flight-test.mjs` from the repository root to check touch gestures in Edge across all four viewer builds. Pass ruin IDs to check specific sites or set `SITE_URL` to test a deployed build.

To measure a cold visit in Edge, run `node tools/profile-start.mjs https://beyond-the-ruins.pages.dev/ 10 ogmore` from `castles/ogmore/threejs`. Use 0 for unthrottled network or a download speed in Mbps. The script opens a fresh browser, clicks the detail page link and records milliseconds from the click to navigation, first content, loading stages and two animation frames after readiness. Compare the same device and network settings. The frame measurement is a proxy for the first usable view.

![Ogmore Castle seen from the Ewenny, with the keep, gate and bridge](castles/ogmore/review/Ogmore.jpg)

## Ogmore Castle, Wales · around 1280

*Into the Ward* starts just above the stepping stones on the River Ewenny. At 22 seconds the view cuts to the bridge, travels through the gate, then rises over the inner courtyard.

- [Watch or download the 40-second review film](castles/ogmore/review/Into-the-Ward.mp4) or [inspect the 24-frame storyboard](castles/ogmore/review/Contact.jpg).
- [View the two-second HD gate sample](castles/ogmore/review/Gate-study.mp4) from the higher-quality render.
- [Download the packed Blender scene](https://github.com/smcqueen2/beyond-the-ruins/releases/tag/ogmore-v0.1.0) or [rebuild it from the source](castles/ogmore/README.md).
- [Read the evidence and credits](castles/ogmore/evidence/README.md), including the reason for leaving out the later courthouse.

To use the timeline controls and inspect individual frames, clone or download the repository, then open [Review.html](castles/ogmore/review/Review.html) locally. The film is silent. The reconstruction is interpretive and shows the exterior and courtyard.

## Ogmore in Three.js · The south range

![Ogmore Castle seen across the stepping stones on the Ewenny](castles/ogmore/threejs/review/breeze-new.webp)

The [south range study](castles/ogmore/threejs/South-range.md) adds the three-room building inside the south curtain. Its date is uncertain, so the viewer lets you compare two interpretations of the castle around 1280. Open the [north-up plan](castles/ogmore/threejs/Review.html#castle-plan-base) or press **R** in 3D to cycle between the complete building, the rooms with the roof removed, the foundations and the empty site.

The earlier [40-second Three.js film](castles/ogmore/threejs/review/into-the-ward-threejs.mp4) uses the camera keyframes from the Blender original.

Clone or extract the repository and open [Review.html](castles/ogmore/threejs/Review.html) locally. Choose **Castle and river** to compare the west wall study and the expanded castle from 18 viewpoints, or switch between four daylight conditions at six locations. Choose **Explore in 3D** to orbit the castle or **Fly from here** to move freely from the selected view. [Ogmore.html](castles/ogmore/threejs/Ogmore.html) also works as a single offline file in a WebGL 2 browser.

The [motion comparison](castles/ogmore/threejs/Motion.html) shows how the viewer keeps the camera projection centred and the animated resolution steady during travel. Use **Details → Motion size** to set the resolution limit. Press **P** to check the frame rate, resolution and active graphics adapter. On Windows, [Launch-Ogmore.cmd](castles/ogmore/threejs/Launch-Ogmore.cmd) requests the faster GPU in a dedicated Edge profile. See the [performance results](castles/ogmore/threejs/Performance.md), [production notes](castles/ogmore/threejs/Rollout.md), [controls and credits](castles/ogmore/threejs/README.md) and [earlier Phase 5 film](https://github.com/smcqueen2/beyond-the-ruins/blob/6849a996029e7f29ada52930c219706e69a27144/castles/ogmore/threejs/review/breeze.mp4).

## Homepage film

The [32-second loop](assets/video/ogmore-hero-tour.mp4) opens on Ogmore’s ruins. Its keep rises, the camera crosses the bridge and two soldiers practise in the yard. Harlech rebuilds above the sea at 16.5 seconds. The camera circles Raglan’s Great Tower at 22.5 seconds and flies over Criccieth at 26.5 seconds. The [film credits](about.html#film) link to each reconstruction. The soldiers and the sequence of rebuilding are illustrative.

To make a new cut, use a fresh checkout with WebGL 2, Edge (or set `OGMORE_BROWSER=chrome`) and FFmpeg with libx264 and libwebp. The build supplies the same textures, terrain, residents and baked daylight as the live viewers. Capture runs locally and needs about 4 GB for the original frames. The regular Pages build serves the finished files without running the renderer.

```sh
bash scripts/build-pages.sh
node castles/ogmore/threejs/tools/homepage.mjs --preview
node castles/ogmore/threejs/tools/homepage.mjs
node castles/ogmore/threejs/tools/encode-homepage.mjs
```

Review the samples in `_build/homepage/preview/` before the full render. The encoder reads 768 frames at 24 fps plus a one-second lead-in for the loop. It grades the frames and makes both silent MP4s and `ogmore-ruins.webp` in `_build/homepage/`. Copy just these three outputs to `assets/video/` after review. The About page keeps its separate restored still. Check the scene times in `assets/site.js` after editing the shots.

The homepage selects one file at playback, using the smaller video up to 44rem wide. Check the poster with reduced motion, the transition at the end of the loop, the credit link and the title crop on both layouts. Each file must fit the [Pages asset limit](https://developers.cloudflare.com/pages/platform/limits/#file-size).

See the [contribution guide](CONTRIBUTING.md) for asset credits and [handover notes](docs/handover.md) for ownership and release history.
