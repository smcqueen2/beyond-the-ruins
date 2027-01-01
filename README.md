# Beyond the Ruins

An open field guide to historic buildings around the world. Explore 50 Welsh castles through present-day photographs, historical evidence, illustrated guides and AI-assisted 3D reconstructions. We welcome historically significant ruined and dilapidated buildings of any kind, anywhere in the world.

Each ruin page has **Historical confidence** notes that explain which features are documented, which are inferred and which are speculative.

[Explore the live site](https://beyond-the-ruins.pages.dev/) · [Map of the ruins](https://beyond-the-ruins.pages.dev/?view=map#explore) · [Fly through Ogmore Castle](https://beyond-the-ruins.pages.dev/castles/ogmore/threejs/Ogmore.html?fly=1#entrance)

Search for an English or [Welsh name](docs/review/evidence-and-names.md), such as **Castell Coety**, and choose an area in **List** or **Map**. The featured ruin comes first whenever it matches your search and area. Other results start in A–Z order. Choose **Oldest first** or **Newest first** to see [when each building began](docs/building-dates.md). On the map, select a number to separate nearby sites, then choose a castle pin for its photograph. In either view, select the card to open the ruin’s page. The top map button brings all matching sites back into view.

Every castle has a shareable page with its photograph, evidence and guide links, even when JavaScript is off. The existing `ruin.html?site=` and `?castle=` bookmarks still work. The [catalogue review](docs/review/discovery/README.md) explains how these pages are generated and checked.

Choose **Experience Ogmore in 3D** for a first visit. Tour times estimate the spoken guide at normal speed. Explore at your own pace and return to the last guided stop using **Resume tour**. Visits stay in this browser. In **Credits and privacy** you can clear them or turn off saving. **Explore nearby** uses the castles’ published map positions and never needs your location.

On a touch screen, choose **Free flight** at any of the original Welsh castles. Drag one finger to look around in place through a full 360°. Spread two fingers to fly straight forward or pinch them together to fly backwards. Tap or hold the arrows to move. Use + to rise and − to descend.

## Contribute

**[Start here](docs/learn.md)** · [Twelve first contributions](docs/starter-tasks.md) · [Contributor guide](CONTRIBUTING.md) · [Agent instructions](AGENTS.md)

- [Suggest a site](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=propose.yml), [correct a guide](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=correction.yml) or [offer a photograph](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=media.yml). No installation is needed.
- [Write a site record, guide or model](docs/authoring.md) using the [examples](examples/). A sourced catalogue entry can stand alone.
- [Study the Ogmore reconstruction](docs/realism/README.md) for survey, lighting, matched views and a human or AI task brief. [Visitor feedback](docs/visitor-feedback.md) records the tour and control improvements.
- [Browse issues](https://github.com/smcqueen2/beyond-the-ruins/issues) and read [governance](GOVERNANCE.md), [community standards](CODE_OF_CONDUCT.md) and [security reporting](SECURITY.md).

## Preview locally

Use Node.js 24 and npm in the repository root. [First setup and troubleshooting](docs/learn.md)

```sh
npm run setup
npm run dev
```

Open the address printed by the server. Run `npm run check` for automated checks and `npm run build` for the full staged site. No hosting account or API key is needed.

## Acknowledgements

Thank you to the [contributors](https://github.com/smcqueen2/beyond-the-ruins/graphs/contributors), photographers and local historians who help us tell the stories of these buildings. Each ruin’s page credits its photograph and links to the evidence behind its reconstruction.

Special thanks to **u/thepoorestmaninqarth** on Reddit for suggesting [Castell Dolbadarn](sites/dolbadarn/guide.md) and [Castell Casnewydd (Newport Castle)](sites/newport/guide.md).

Choose **Listen** in a castle tour to hear the Storyteller, a synthetic narrator created locally with Qwen3-TTS. The [recording notes](docs/narration.md) cover the source scripts, voice, edits and checks.

The Welsh castle tours use music and courtyard sounds shared under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

- **RandomMind** composed [The Old Tower Inn](https://opengameart.org/content/medieval-the-old-tower-inn) and [Exploration](https://opengameart.org/content/medieval-exploration).
- **brunoboselli** performed the crowd voices in [Pirate Tavern](https://freesound.org/people/brunoboselli/sounds/695295/), which includes the clink of glasses by **EpicWizard**.
- **Pablo Bergel** recorded the hammer strike in [Anvil #1](https://bigsoundbank.com/anvil-1-s3589.html). **Joseph Sardin** recorded [Neighing Horse #2](https://bigsoundbank.com/neighing-horse-2-s0859.html).

The [sound notes](scripts/living/sound.md) describe how we edited and mixed these recordings. The [source register](docs/rights.json) lists other contributors and materials, including Ogmore’s spoken guide and river sounds.

## Reuse and credit

Eligible original software uses [MIT](LICENSE). Original writing, documentation and creative work we can license use [CC BY-SA 4.0](LICENSE-CONTENT.md). Photographs, third-party data, models, libraries and other inputs have individual terms. Check the [rights guide and outstanding reviews](docs/rights.md) and [source register](docs/rights.json) before reuse.

## Project map

| Path | Contents |
| --- | --- |
| [index.html](index.html), [ruin.html](ruin.html), [about.html](about.html) and [credits.html](credits.html) | Homepage, site details, project story, credits and privacy |
| `sites/<id>/` and [examples](examples/) | Community records, guides and optional scenes. See [authoring](docs/authoring.md) |
| [assets/ruins.js](assets/ruins.js) | Original Welsh catalogue entries, [locations and sources](docs/ruin-locations.md), areas, statuses and destinations. Set `catalogue.featuredId` to one site ID to feature it on the homepage, or omit it to turn the feature off. |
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

Choose a castle for its modelling brief or follow the study topic to the evidence. Each brief links to its reference photograph. Each castle’s page offers **Take the 3D tour** and **Illustrated guide**. The illustrated guides work without JavaScript or 3D and link to individual stops. In 3D, read at your own pace, compare the ruin with the reconstruction and speed up or skip each camera move. The same page includes the ruin’s history, photograph and confidence notes. The [lighting and evidence register](scripts/wards/Lighting.md) links the 25 shared-viewer tours to their sources and matched renders. These studies use Ogmore’s building, sky and figure code. Each has a separate Cycles bake for its own architecture and terrain. Ogmore, Coity and Newcastle use their own viewers and lightmaps. Modern LiDAR supplies the surrounding relief. Medieval ground levels, building heights and lost features remain interpretive. See [authoring a site](scripts/wards/README.md) for the coordinate system and tests. Where available, use the linked ground plan to compare the surviving layout with the proposed scene. Each proposed period is a starting point for a reconstruction. The records distinguish surviving fabric, interpretation and gaps in the evidence.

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

Cloudflare Pages serves [Beyond the Ruins](https://beyond-the-ruins.pages.dev/). Publication is an owner responsibility. See [operations](docs/operations.md) and the [deployment guide](scripts/cloudflare/README.md). The [site build](scripts/build-pages.sh) stages files in `_build/pages`. Keep changes in source. The full build recreates the Welsh viewers and readers for publication.

The [flight controller](castles/ogmore/threejs/src/flight.js) is shared by the original 28 castles. Check the four viewer builds after changing shared controls. Run `node scripts/mobile-flight-test.mjs` from the repository root for touch gestures in Edge. Pass site IDs to check specific sites or set `SITE_URL` to test a deployed build.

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

The [56-second loop](assets/video/ogmore-hero-tour.mp4) opens on [Ogmore](castles/ogmore/evidence/README.md). The keep rises, water fills the moat at 7.5 seconds and the drawbridge lowers at 12 seconds. Follow the camera through the timber doors and into the market. At 22.5 seconds, [Swansea’s](castles/swansea/evidence/README.md) ruined arcade stays in view as the city centre gives way to the medieval castle. [Harlech](castles/harlech/evidence/README.md) rebuilds above the sea at 30.5 seconds. At 36.5 seconds the camera dives under the descending portcullis. The flight ends at [Raglan](castles/raglan/evidence/README.md) and [Criccieth](castles/criccieth/evidence/README.md).

The [account of Ogmore’s gate](https://medievalheritage.eu/en/main-page/heritage/wales/ogmore-castle/) describes timber doors without a portcullis. [Cadw records portcullises at Harlech](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=25500&lang=en). The moving mechanisms, water level, simplified modern skyline and [household activity](scripts/living/README.md) are illustrative.

To make a new cut, use a fresh checkout with WebGL 2, Edge (or set `OGMORE_BROWSER=chrome`) and FFmpeg with libx264 and libwebp. The build supplies the same textures, terrain, residents and baked daylight as the live viewers. Capture runs locally and needs about 7 GB for the original frames. The regular Pages build serves the finished files without running the renderer.

```sh
bash scripts/build-pages.sh
node castles/ogmore/threejs/tools/homepage.mjs --preview
node castles/ogmore/threejs/tools/homepage.mjs
node castles/ogmore/threejs/tools/encode-homepage.mjs
```

Review the samples in `_build/homepage/preview/` before the full render. The encoder reads 1,344 frames at 24 fps plus a one-second lead-in for the loop. It grades the frames and makes both silent MP4s and `ogmore-ruins.webp` in `_build/homepage/`. Copy just these three outputs to `assets/video/` after review. The About page keeps its separate restored still.

The homepage loads one file when the banner first enters view, using the [smaller video](assets/video/ogmore-hero-mobile.mp4) up to 44rem wide. It requests muted playback whenever the banner is visible, including with reduced motion or data saving enabled. Check that scrolling away or hiding the tab pauses playback, returning resumes it and a blocked video leaves the poster visible. Review the loop and title crop on both layouts. Keep each file under 25 MB to stay within the [Pages asset limit](https://developers.cloudflare.com/pages/platform/limits/#file-size).

For a framing comparison, see [Harlech on desktop](docs/realism/Homepage-Harlech-desktop.jpg) and [Swansea on an emulated phone](docs/realism/Homepage-Swansea-phone.jpg). Both screenshots were captured in Edge.

See the [contribution guide](CONTRIBUTING.md) for asset credits and [handover notes](docs/handover.md) for ownership and release history.
