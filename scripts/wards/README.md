# Building and reviewing the guided reconstructions

This guide covers the original shared Welsh models. For a new historical building start with [site authoring](../../docs/authoring.md). For a paragraph correction edit `castles/<id>/guide.md` under its stable stop heading and run `npm run check` and `npm run build`. Camera captions and geometry remain in `scene.mjs`.

Each of the 25 site studies has a measured or estimated plan, individual cameras, a dated interpretation and a terrain crop. The shared viewer uses Ogmore’s Three.js construction library, materials, figures, flight controls and finishing pass. Ogmore, Coity and Newcastle retain their separate builds. For a given castle, read its README together with its evidence register. A plausible view alone cannot establish a medieval feature.

[Compare the daylight and evidence for each castle](Lighting.md). Run `node scripts/wards/lighting-report.mjs` to regenerate the table after a new bake.

## A visit starts at the entrance

While you drag to turn the view, the camera slides along stone walls and stops short of corners. Turning back during the same drag unwinds the slide. Try moving right at Dinefwr's restored entrance. The gate should stay in sight past the wall on the left. The same gap is open in the present-day view. If a wall rises around the camera, the viewer moves it back to the clear side when the change finishes. The check uses the existing masonry and an approximate surviving skyline. It leaves flight, gate walks and guided camera moves to their own controls.

In present-day views the wall scan also supplies grain for pale patches of lichen and darker moss. The exposed crest, sheltered mortar, orientation and damp strip near the ground affect the cover. Check the side light at Harlech and White Castle, then wind back the clock. The patches should fade well before the new wall reaches its full height. These details are illustrative.

The exposed tops of cut walls use the same height field as the masonry. They follow simple curtains, tower rings and large convex stone panels. Gate openings, halls, steps and splayed window openings stay clear. Complex fragments can still have gaps at a close viewing distance. The individual rubble, timber joints and wear patterns are illustrative.

Coastal planting respects local water levels and the outlines of standing water. The distant groves leave a corridor around the entrance and tour cameras. The lightest viewer omits these extra trees. Tracks fade into the grass where a road ends beyond the walls. The remains of a road on the ground cannot be inferred from this effect.

Open a viewer directly or choose **Guided 3D tour** to face the surviving entrance. Where a gateway is lost, the camera looks along its estimated approach. **Site photo** opens the credited reference and a link to the site record. **Step beyond the ruins** holds the view while the clock runs back and the walls rise over 4.2 seconds. Reduced motion switches directly to the same completed frame.

**Next stop** starts a smooth camera move. The camera can rise above walls, pan and settle at a vantage point. In enclosed spaces it fades between views. Pause, change speed (1×, 2× or 4×) or skip at any time. Reduced motion goes straight to the destination. The tour waits at each stop until the visitor chooses to continue or enables **Autoplay**. **Enter gate** adds an optional glide into the passage and a description of the view from inside. **Replay entry** repeats it.

The guide includes source links in the text. **Expand** opens the current reading, **Sources** gives its evidence and **All stops** opens the plan and transcript. The illustrated reader links each chapter back to the matching camera. **Introduction** and **Return to the ruins** in Settings return to the opening. **Explore freely** (`?explore=1`), section and flight links still go directly to the reconstruction.

**Listen** starts the synthetic Storyteller narration. The hosted viewer requests only the current stop after you opt in. **Mute** stops the voice independently of music and ambience. With **Autoplay** on, the camera waits for the reading to finish. If the recording is missing or the words have changed, the viewer tries an installed English voice, then falls back to timed reading. The extra **Life** views use a device voice.

The recording scripts come from [the same chapters as the viewer](readings.mjs). Each track includes its heading and the two paragraphs where present. The optional gate walk uses a separate `inside` track while retaining the `#restored` bookmark. When revising captions or guide text, check [the recording register](../../docs/narration.json) and arrange a new reading for the affected stop.

At each guided stop, **Present day** and **Beyond the ruins** compare the two 3D models from the current camera. Both buttons work while reading at your own pace or playing the tour. The walls rise or fall over 1.55 seconds. Tap the other button to reverse the change. Reduced motion skips the animation. Autoplay waits while the present-day view is selected. Moving to another stop restores its usual scene. The switch is absent in free flight, independent exploration, architectural sections and during the entrance walk.

`scripts/tour-era.js` provides the two buttons and transition timing for all 28 sites. Each viewer draws its own masonry and lighting. After a shared change, rebuild the tracked Coity and Newcastle standalone pages as well as the staged Ogmore and ward viewers.

The two entrance data files supply a camera, short visitor text, a source and a broken skyline for each site. Areas override the general wall height in order. Their coordinates are in the scene's local metres. Year labels for broad periods are approximate. The viewer clips masonry and its shadows together, removes medieval fittings and people, and adds temporary details such as footbridges. It only applies the complete castle's lighting bake once the castle is whole. The skyline, crossing details, urban backdrop and ground are interpretations. The modern scene shares the reconstruction's underlying plan and much of its terrain. It cannot establish exact surviving heights or today's street layout.

The walk uses a separate route for each entrance and a standing eye height of 1.61 m at the threshold. The test traces the route at head, shoulder and waist height against the reconstructed fabric and terrain. The routes are illustrative and provide no information about physical access to the monuments.

At Pennard, Kenfig and Skenfrith the temporary present-day banks follow the colour, wear and shading of the surrounding ground. At Swansea the paving, bollards and approximate city blocks share the same instanced geometry across lighting presets. Grass beneath the square returns when the town disappears. Nearby residents cast soft contact shadows at the feet and basket on the full models.

Gate attendants and iron-bound timber leaves are interpretations. The doors fold back only where the depth behind the grille can accommodate them. The manor at Candleston uses its own opening. Working parts and people are rendered with live lighting. Fixed receivers retain the individual Cycles maps. The foreground uses the existing terrain triangles for foot and plant contact. Track marks follow the modelled roads.

## Life at the castle

Guided tours start with [folk music](../living/sound.md) and scene motion enabled, including in lighter graphics. The household starts moving when the castle is restored. Reduced motion keeps the scene paused. Use the speaker or motion button to change either setting. **Autoplay** still controls whether the tour advances on its own.

Choose **All stops** and scroll to the **Life** entries. **Crossing the ward** follows the walker at every shared site. **Sword practice**, **Bringing provisions** and **On watch** appear where the plan has enough clear space. Try the end of the walk at Harlech, the wall at Pennard and the basket at Kenfig. Check that the controls leave room for the cap, feet and basket on a narrow screen.

The ward tours use Ogmore’s detailed figures, including the eyes, layered cloth, linked mail and moving equipment. The reflection texture is an approximation shared across the sites. A second set of simpler figures follows the same animation during loading, at distance or if a model fails. For a direct comparison use `?tour=1&residents=lite#household-walk` and `?tour=1&residents=full#household-walk`. Check that the people disappear when you switch to the ruins.

Coity and Newcastle keep their own routes, clothing and manual viewpoint menus. Both offer `#attendant` and `#walker` views. Coity also has `#carrier`. Rebuild both standalone HTML files after changes to shared materials or the gate attendant, and rebuild Coity after a change to the lighter figures.

## Daylight and surface detail

At Kenfig, fly under the bridge. At White Castle, follow the western bend of the moat. At Rhuddlan, follow the water into the ditch south of the castle. The water should meet the bank all the way around, with no exposed straight edge. The water levels are unchanged. Patches of rushes along the moat and river edges at twelve sites are illustrative. On each terrain layout the plants take root in the displayed triangles and leave paths and masonry clear.

On the five coastal sites the water texture stores the distance to the nearest dry bank alongside the terrain height. At Tenby the wave fronts also follow the bases of the sea stacks. Inspect the water from the headland and fly down to the rocks north-east of the castle. The white water should form in patches and pull back when time advances. Flight stops 30 cm above open water. Expect gentler foam at Flint and Laugharne. These are illustrative waves at a fixed water level.

In the full viewer a break in the clouds runs from the courtyard towards the approach. The patches of direct light are fixed in world coordinates and project along the selected sun angle. Look across the Wye at Chepstow or the slopes at Raglan with afternoon and high sun, then switch to overcast to remove this effect. The local cloud cover is illustrative.

The sky, the lighter water reflection and the windows around Swansea Castle Square use one panorama projection. It retains the sun bearing and lets the clouds near the horizon occupy more of the image. In lighter 3D, check that the sky and the masonry have the same display conversion. At Swansea the street frontages are illustrative. Review the hall and riverbank in the present-day view whenever the blocks move.

At Montgomery and Grosmont, fly beneath the restored bridges and follow the legs down to the sloping ground. Cross ties and braces on these trestles illustrate a possible construction. Only fixed timbers with exposed feet are extended. Watch the lifting span as the gates close, then reverse the reconstruction. Piers at Chepstow already enclose the ends of their piles.

At Harlech the damp band on the bridge piers follows the sides of the dry moat. At Rhuddlan and Swansea, compare the river walls with their door sills. The floor at the bottom of the slope gives a better guide to staining than the upper courtyard.

Look down on Raglan or Dolforwyn for the longer streaks of grass following the wind. This surface fades into the existing near-field vegetation, reaching zero within 24 metres. Dunes keep their own treatment.

At Carreg Cennen and Rhuddlan, look just off the entrance path for folded leaves, seed heads and small flowers. The leaf veins, serrations and pollen centres fade with distance. They share the wind direction with the grass. Check that stems meet the ground when motion resumes. Placement uses the rendered terrain, path wear and wet margins. The plants illustrate a possible verge. They do not represent a species survey. The dune sites and Swansea omit this planting.

The ground retains two layers of plant cover beside the worn-track data. A short shadow falls away from the sun as the light changes, and a diffuse shadow stays near the roots. Check the edge of the path at Rhuddlan with low and high sun. The lightest viewer skips this effect.

In the full viewer, the short grass and gravel scans have finer detail for the first eleven metres. Each loose pebble has its own patch of mineral grain. At Carreg Cennen, look down at the track in low sun and check for surface grain, dark edges and steady highlights while walking.

At Swansea, look up from the eastern cellar, then compare the south windows and the parapet in both eras. Each cellar has a continuous lighting chart from one spring to the other. Check the angled return above the river and the point where the wall meets the slope. The upper hall is a shell with open windows. The doors and glazing return with the roof.

Across 14 sites, window surrounds and chimneys built as part of a timber range now follow that range through the reconstruction. The footings and neighbouring walls remain in the ruin. At 56 level foundations, soil and a broken rim of stones replace the stretched wall texture under the missing rooms. This finish is illustrative. At Montgomery, check the kitchen from the courtyard and from above.

The build pairs the faces of the main stone mesh to find exposed corners and stores distances to them in each tour. The close view softens the lighting across those corners without changing the silhouette or the baked shadows. Check window returns and battlements in raking light. The lean rendering path skips this detail.

The stone shader blends two offsets of the existing wall scan, using their relief to keep mortar and projecting blocks aligned. On the steepest banks the ground shader reads a pair of slopes stored alongside the pasture variation. For a motion check, pan slowly across the riverbank below the solar at Swansea under high sun. The rock should hold still against the doorway.

At the 13 covered wells the rafters, boards and ridge support meet the underside of the slate. The joints in the circular stone lining have a recessed backing. The extra details receive live light and shadows. At Rhuddlan, check the winding drum from below, then switch eras and check that the two hoops disappear with the bucket.

## Water and reflections

On higher settings the planar reflection stores depth alongside colour. The off-axis reflected camera has an oblique near plane. Its inverse projection gives the distance from the surface to each reflected feature. Ripples at the foot of a wall displace its reflection less than ripples reflecting the parapet. Test the waterline beside Skenfrith and at the White Castle bridge, then compare the moving camera with the settled frame.

At Tenby the terrain grid uses a hilltop datum. The model's sea would submerge the low saddle into town if both were drawn at the same offset. A separate surface follows the contours of the mainland, aligned locally with the western end of the road. Its height blends back to the surrounding grid away from the approach. It leaves the gate, the travelled road, the castle and the original lightmap receivers in place. This connection is an interpretation of the neck between the two beaches. It does not locate a historical shoreline.

At Candleston, Chepstow, Cilgerran, Kidwelly, Llanblethian and Skenfrith the illustrative rivers cross hills in the modern elevation grids. The distant banks taper into the surrounding slopes beyond the river bend and the castle's baked area. The navigation surface follows the displayed valley. Water coverage, original survey data and protected elevations around each monument stay unchanged. The test in `chepstow-test.mjs` covers all six sites at both terrain resolutions.

The distant woodland uses the existing tree texture. On higher ridges the atmospheric haze thins above the valley floor. These groupings suggest scale and distance. They cannot identify where a particular tree or wood stood.

At White Castle the coping steps down under the fixed end of the inner bridge. Its top meets the underside of the planks. The drawbridge hinge, deck levels and original plan stay fixed. This seating detail is illustrative.

At Castell y Bere the two approaches reach the same bank on slightly different lines. A short patch of packed earth fills the space under the first plank of each bridge. It follows the terrain at the edges and the free-flight camera checks its surface. This is an interpretation of the crossing.

At Skenfrith a continuous turf slope covers the eight stepped fills around the keep. The tread spacing, stair angle and post tops determine two sloping oak handrails and the supporting stringers. The four long pieces are lit at runtime and return with the other timber in the reconstruction. The treads, posts and landing are in the static bake. The shape and fittings are illustrative.

Dolwyddelan's present-day battlements share the temporary bridge batch. Their stone uses physical dimensions and relief from the keep. The timber instances retain their own grain. The rebuilt castle omits the later battlements.

In the ruin, an approximation to ground contact reduces indirect light on standing masonry and the ground immediately beside it. The mask uses vertical stone faces and the terrain triangles. Its influence fades as the reconstruction and its baked light return. The terrain height check keeps the effect off raised banks. Compare the arch at Chepstow and the low wall at Rhuddlan with sky shading on and off.

The sun's shadow map can be reused when only the camera moves. A change in the light, simulation time, gates, surviving fabric or visible shadow casters requires a fresh depth pass. The viewer also renders fresh shadows throughout a rebuild or cutaway and on restoration of the WebGL context. When adding an animation or changing the geometry of a shadow caster independently of the clock, include its state in the check in `sunlight.mjs`.

At Cilgerran, look over the castle towards the far bank of the Teifi. A low strip of gravel and turf fills angular gaps in the distant terrain. Its profile is illustrative. It stays clear of the lighting footprint and preserves the existing terrain vertices. Fly along both banks and check the waterline with live and paused reflections.

On steep slopes a thin, fractured rock surface follows the terrain. The camera checks the upper rock face when flying. Tenby's summit ledges and sea stacks stay in place through both eras. These small rock formations, the plinths under exposed tower bases, the weathering of slate and the individual courses of each roof are illustrative. The lighter viewer omits the additional cliff faces.

Deep dry cuts can expose rock on the inside of the original hill as well. Compare Harlech's bridge from the entrance and the side of the ditch. Check that the grass is continuous at the lip, that the bridge sills stay clear and that the faces blend into the bank in all lighting presets. The rock shares the terrain's ground lighting and the small texture used for pasture variation. The pattern of seams and colour changes is illustrative.

Where the surviving heights meet, a tower's outline can cross an adjoining curtain or gate. Dinefwr, Chepstow, Criccieth, Kidwelly, Cilgerran and Rhuddlan mark individual faces to keep them with their supporting wall, roof or timber range in the colour and shadow passes. Inspect the open chambers above the gates as well as the wall ends. At Grosmont the rubble follows the breach by the chimney. The exposed faces of the cuts are an interpretation. When changing the plan or how faces are batched, run the supported edges test and compare both eras from above the gate.

Nineteen sites have water. The viewer uses the existing surface outlines and levels, and estimates shallow water from the terrain mesh. Wind ripples move with the scene clock. The sky follows the lighting preset. On larger displays with floating-point rendering, a single 576 × 352 reflected view adds masonry, bridges and banks. It uses the live shadow map, updates at most ten times a second in motion and redraws on arrival. High aerial views, compact devices and lighter 3D use the sky alone for reflections. Neither the optical depth nor the wave pattern is a historical measurement.

Compare White Castle at the moat, the approach to Raglan and the overhead view at Harlech in both eras. Check the bank contact, bridge reflection, free-flight camera, return from motion, and the view after changing the light. At Criccieth the pool and sea lie at different heights and must not share the same reflected castle.

## Loading and recovery

The hosted pages share an inline loading screen with Coity and Newcastle. It appears while the viewer downloads, reports progress during construction and stays in place until the first frame. Phones request smaller surface maps. **Try lighter 3D** preserves the requested stop and reduces resolution further, omitting the shared viewer’s shadow map and finishing pass.

On Intel HD 4000 and 5000 series adapters and the recognised software renderers, the full viewer caps a travelling camera at 430,000 pixels. When the camera settles, the normal animation or still frame budget resumes. Check a glide, orbit, and flight followed by a stop with the scene paused. The resting view should recover its original size. At the exact present-day endpoint the renderer skips the hidden fittings in all passes and restores them as soon as the era changes.

If the viewer cannot start or loses its graphics context, the visitor can retry, read the site history or switch between two labelled images rendered from the entrance camera. Only the recovery screen requests these images. To refresh them after changing a model, serve `_build/pages` on a local HTTP port and run `node scripts/wards/entrance-stills.mjs http://127.0.0.1:8080/ swansea`, substituting the port and site ID. Omit the ID to render all 27 pairs. Check both views in `assets/entrances` before publishing.

## Reproduce the viewer

Use Node 24. From the checkout root, run the commands below. The Ogmore build regenerates its large standalone HTML file. Keep any unrelated edits to that file safe before rebuilding.

```sh
cd castles/ogmore/threejs
npm ci --ignore-scripts --no-audit --no-fund
npm run build
cd ../../..
node scripts/check-catalogue.mjs
node scripts/stage-viewers.mjs
node scripts/wards/build.mjs
node scripts/wards/build.mjs --local
node scripts/readers/build.mjs --local
```

Serve the root over HTTP as described in the [main guide](../../README.md). The local launcher expects the staged assets to remain under `_build/pages`. Pages uses hashed bundles and shares the same photos, maps and licensed models across sites. To produce a single file for offline use, run `node scripts/wards/build.mjs --offline=harlech`. Open `_build/offline/harlech.html` directly in a WebGL 2 browser. Use `--offline=all` for all 25 files. The recordings, photo, confidence notes, credit files, models, elevation grid and textures travel with the file. External reference links and the catalogue require internet access.

## Repeatable checks

Both viewer installs pin [Three.js r188](https://github.com/mrdoob/three.js/releases/tag/r188). After a dependency change run `npm run setup` from the project root. The checks compare the two installed revisions, lockfiles and MIT notices. See the [migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide#187--188) before changing the shader hooks. Earlier review images document the renderer used at capture time.

After `npm run build`, run these WebGL 2 checks with Edge or set `CHANNEL=chrome` for Chrome.

```sh
node castles/ogmore/threejs/tools/live-shadows-test.mjs
node scripts/wards/sampler-test.mjs
node scripts/heritage/test.mjs --browser
```

The shadow check compares cached and freshly rendered PCF depth at both resolutions, including a moving door and a changed wall. The Harlech check draws the staged viewer and counts active texture samplers. The grass and rock patterns share an array texture to leave room for Three's lighting lookup on GPUs with 16 fragment texture units. Check Kenfig's sand and Harlech's rock faces in full and lighter graphics when changing those layers.

When a stop or the architecture changes, run `node scripts/wards/routes.mjs --write` and review the affected flights before committing `routes.json`. The route check samples the camera path against the static scene. Check sightlines, moving objects and vegetation in the viewer. The reader build runs after the viewer builds and uses the same chapter data. Omit `--local` to write the readers only to `_build/pages`.

```sh
node scripts/wards/relief-test.mjs
node scripts/wards/tenby-test.mjs
node scripts/wards/outcrops-test.mjs
node scripts/wards/chepstow-test.mjs
node scripts/wards/reflection-view-test.mjs
node scripts/wards/water-test.mjs
node scripts/wards/rushes-test.mjs
node scripts/wards/breakers-test.mjs
node scripts/wards/city-test.mjs
node scripts/wards/clouds-test.mjs
node scripts/wards/cloud-light-test.mjs
node scripts/wards/teifi-test.mjs
node scripts/wards/verge-test.mjs
node scripts/wards/ground-relief-test.mjs
node scripts/wards/heath-test.mjs
node scripts/wards/stone-test.mjs
node scripts/wards/edge-map-test.mjs
node scripts/wards/frame-test.mjs
node scripts/wards/resident-sightlines-test.mjs
node scripts/wards/wells-test.mjs
node scripts/wards/wind-test.mjs
node scripts/wards/root-light-test.mjs
node scripts/wards/wheel-test.mjs
node scripts/wards/entrance-optics-test.mjs
node scripts/wards/portal-test.mjs
node scripts/wards/court-map-test.mjs
node castles/coity/threejs/tools/relief-test.mjs
node scripts/wards/tower-test.mjs
node scripts/wards/coursing-test.mjs
node scripts/wards/arch-courses-test.mjs
node scripts/wards/broken-crowns-test.mjs
node scripts/wards/supported-edges-test.mjs
node scripts/wards/swansea-test.mjs
node scripts/wards/swansea-footing-test.mjs
node scripts/wards/grosmont-footings-test.mjs
node scripts/wards/plinths-test.mjs
node scripts/wards/banks-test.mjs
node scripts/wards/landing-test.mjs
node scripts/wards/skenfrith-test.mjs
node scripts/wards/timber-test.mjs
node scripts/wards/timber-beds-test.mjs
node scripts/wards/trestles-test.mjs
node scripts/wards/roofs-test.mjs
node scripts/wards/lichen-test.mjs
node scripts/wards/restoration-test.mjs
node scripts/wards/daylight-test.mjs
node scripts/wards/sunlight-test.mjs
node scripts/wards/stone-contact-test.mjs
node scripts/wards/bake-test.mjs
node scripts/wards/entrance-test.mjs
node scripts/narration/player-test.mjs
node scripts/wards/listen-test.mjs
node scripts/wards/review.mjs --listen --mobile --lite
node scripts/wards/review.mjs harlech --listen --offline
node scripts/wards/routes.mjs
node scripts/wards/review.mjs --mobile --routes --lite
node scripts/readers/test.mjs
node scripts/wards/review.mjs --mobile --eras
node scripts/wards/review.mjs raglan --mobile --motion --eras
node scripts/wards/review.mjs tenby dolforwyn denbigh --terrain --walk
node scripts/wards/review.mjs chepstow --mobile --motion --walk --guided --sources --baked
node scripts/wards/loading-test.mjs --all
node scripts/wards/loading-test.mjs --loss coity newcastle swansea
node scripts/wards/review.mjs swansea criccieth dolwyddelan --terrain --motion
node scripts/wards/review.mjs harlech dolwyddelan --all --guided --baked --pair --sources
node scripts/wards/review.mjs rhuddlan --mobile --guided --baked
node scripts/wards/review.mjs harlech --offline --guided
```

The review script uses Edge by default. Set `CHANNEL` to another installed Chromium channel or `SITE_URL` to a deployed site root ending in a slash. It serves the staged files on a loopback address, honours reduced motion and writes images to `_build/inspection`. Use `--terrain` to check the opening views across many sites. Desktop review uses 960 × 600. The phone simulation uses a 390 × 844 touch viewport. Test a physical handset separately for heat, memory and sustained animation.

For every historical stop, add a row in the castle’s evidence README under **Evidence by stop**. Start the table with a Stop column and use the exact title or the stop identifier in backticks. Explain what survives and where reconstruction begins. Cite named HTTPS references in the same Markdown file. The build reads these rows into the **Evidence and sources** view. The photograph, notes and narration transcript also travel with the offline file.

Each scene records the eye, target, title and caption for every historical view. The baseline lens is 48° vertical before portrait adjustments. Aerial pins follow the projected targets. **All stops** opens a plan derived from the same geometry, together with the full transcript and a link to the cited confidence notes. The viewer adds household scenes only where there is room. Compare stills using the same stop, viewport, light and motion state. Inspect passages in both directions, contact with the land, room openings, sentries against parapets and moving spans in both positions. A non-blank image alone cannot demonstrate that the camera is clear.

The tower test casts rays through the individual wall facets and checks masonry above, below and on both sides of every opening. It excludes independent custom solids, shutters and neighbouring structures. The light test checks open sky against enclosed space. The viewer keeps a geometric sky visibility estimate for missing or unsupported lighting files. Open Settings to check the current mode.

The coursing test checks that the stone texture wraps around the inner and outer shells, including the closing joint. Each ring uses a whole number of scans at close to the original scale. Only display UVs change. Glass, stone splays, gate openings and the lightmap coordinates retain their own geometry. Inspect the curving towers at Chepstow, the storeys of the gate at Raglan and the threshold at Tenby in both eras after changing these materials.

Each complete gate strip runs from one jamb around the vault to the other jamb. The camera adapts to overhead cover along its line of sight. The full renderer samples sunlit air up to the nearest visible surface, using the same shadow map as the doors and walls. Overcast lighting disables the sun contribution. Compare Harlech’s tunnel, the open doors at White Castle and Tenby’s inner arch in both periods.

The reflection test clips each linked water triangle against the current camera frustum, including the shifted lens used by the tour panel. When every triangle is outside, the desktop renderer skips that mirror pass. Re-entry immediately refreshes the mirror. Hidden water behind a wall can still trigger a pass.

## Bake each castle

From the repository root run `node scripts/wards/bake.mjs denbigh` after changing its scene, underlying terrain or shared construction code. Supply more slugs to process several castles in series. Set `BLENDER` to the Blender executable if necessary. These studies were traced in Blender 5.3 using Cycles on the CPU at 64 samples per texel. The input fingerprint includes the sampling and compression settings in the bake driver. The baker skips existing, matching inputs unless `FORCE_BAKE` is set. Check in all four files under that castle’s `threejs/bake` directory. The Pages build verifies the input fingerprint, pixel assets and vertex chart digests and requires a bake and a history passage for every published guided study.

Each run builds the static model and terrain from the production geometry, assigns UV charts to substantial surfaces and traces diffuse light through the site. The sky layer includes direct and reflected skylight. The three channels of a smaller map store the indirect luminance for three solar directions. Direct sunlight and its shadows remain live. Keep a clear distinction between the traced light and a historical claim about the weather or surface finishes. Small trim may cast shade without receiving a separate chart. Residents, moving doors, lifting spans, planting and banners retain dynamic shading. Section cuts disable the static solution.

For exposed raised courts the build samples the wall footprints on each deck. A single compressed map in the tour data supplies sheltered edges and gravel shading. Earth-covered decks and empty maps are skipped. Run `node scripts/wards/court-map-test.mjs` to verify the seven receiving levels and the separate gate thresholds.

Use `--pair` for a matched comparison of the second stop with the bake disabled on the left and enabled on the right. The images in `_build/inspection` use the same view, time of day and exposure. Use `--baked` to fail a review that falls back to estimated light. Read each castle’s evidence key alongside its tour when assessing archaeological accuracy.

## Terrain provenance and limits

The [DataMapWales DTM mosaic](https://datamap.gov.wales/maps/lidar-data-download/) supplies modern ground elevations. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Welsh Government and Natural Resources Wales. Each `evidence/terrain/grid.json` records the source URL, British National Grid centre, working orientation, height datum, sample spacing, valid count and SHA-256 digest of `context.bin`. The grid stores signed little-endian decimetres with north first, resampled from the 1 m DTM to 4 m spacing across 2,048 m. Use Python with NumPy and Rasterio to regenerate an individual crop with `python scripts/wards/terrain.py harlech`. Normal builds use the checked-in crops.

The scheduled monument reference is an approximate locator. Kenfig uses the study’s town origin. The bearing is an estimate where given and otherwise defaults to grid north. The datum is the median near the centre. The scene blends into modern relief outside the ward. It preserves interpreted approach levels, ditches, yards, river lines and medieval coastlines. Missing observations use illustrative ground or open water. The green cover, tracks and woods are illustrative. Elevation coverage does not establish the exact position of the medieval walls. A vertical section cuts the proposed model at a chosen height. It is not a measured present-day ruin.

## Add a castle

Create `castles/<id>/scene.mjs` with a plain default export. Record the evidence, period, orientation and uncertainties in the site README. Build the crop, then use `node scripts/wards/register.mjs <id>` to register the preview, shell and licence. The build checks the schema before publishing.

Use metres in local [east, north, up] order, with the courtyard near the origin at zero. Angles run counterclockwise from east along the width of the feature. Its front faces south at zero and east at 90 degrees. Where the sheet uses a different north, document the difference in the plan view and the terrain metadata.

- period: string, e.g. 'Around 1330'
- stone: hex CSS '#xxxxxx' multiplier on grey limestone, close to white (e.g. '#e3e1da')
- terrain: 'ridge' | 'hill' | 'coast' | 'valley' | 'dunes' | 'plain'
- radius: [eastRadius,northRadius] plateau ellipse, keep buildings on level plateau. Beyond the edge ground falls into landscape.
- water: optional [x,y,angle,level] infinite shore line extends along angle (0 east), water lies on local front (south), level below zero. Optional fifth item width for a river.
- walls: array of [x1,y1,x2,y2,height,thickness,base=0] straight crenellated curtains, split at openings. Any base >0 adds foundation below to zero for raised sections.
- towers: array [shape,x,y,width,depth,height,angle=0,base=0,roof='flat']. shape one of 'round','square','D' (round front, square rear), 'polygon' (octagon), 'apse' (two rounded ends along depth). Roof 'flat' crenellated or 'cap' pitched. Tower windows and loops automatic. An optional tenth entry on a square tower, `{face,opening:[foot,spring,outerRadius,innerRadius]}`, cuts a doorway through both wall skins. The heights use site datum and the radii give half-widths in metres. Face 0 is the front, then right, back and left. The two round orders outside the square head are a plain interpretation. Use `node scripts/wards/portal-test.mjs` to check the clearance, flanking lights and steps at Chepstow.
- halls: array [x,y,width,depth,eavesHeight,angle=0,base=0,kind='hall'] pitched ridgeline along width. kind 'hall','chapel','service','timber' or 'house'. Automatic south door, gable windows, chimneys etc.
- gates: array [x,y,width,depth,height,angle=0,base=0,passageWidth=3]. Arched through passage along local front-back axis with moving grille. Width >= passageWidth + 1, height >= 5. Space flanking towers separately.
- paths: array [x1,y1,x2,y2,width,z1=0,z2=0,kind='road'] can also use 'bridge' for timber with rails or 'steps' for masonry stairs, 'staircase' for solid risers with jointed stone treads between two landings, or 'wallwalk' for stone raised plain connection. A ninth value on a bridge sets the signed length of a lifting deck in metres. Positive puts the pivot at the start, negative at the end. Use it only where the record supports a movable crossing. Road is level/linear at given height. First path should be an accessible court area suitable for people, several metres clear of walls.
- details: optional array [type,x,y,angle=0,base=0] where type 'well','cart','market','fire','barrels','flag' (neutral pennant, specify roof height if placed above a tower), 'tent','cross','boat'. Position within site, do not overlap routes.
- views: array of at least 6 distinct site-specific views, each [slug,shortTitle,[cameraX,Y,Z],[lookX,Y,Z],caption]. First view is three-quarter high establishing view showing whole site (vertical FOV 48 deg desktop), also include gate approach, ground-level views, detail, top-down plan, principal features. Write concise visitor prose indicating uncertainty. Include distinctive local aspects from the research. Avoid occlusions and camera collisions.
- optional fields for more varied construction: courts: array of [arrayOfXYpoints,topZ] creates a raised stone terrace with flat gravel top. ditches: array [x1,y1,x2,y2,width,depth] lowered terrain trench, no negative depth. keep all buildings outside ditches. Optional custom geometry solids: array [arrayOfXYpoints,baseZ,topZ,material='stone'] simple polygonal prisms ('stone','wood','tile','rock','lime'), for special shapes. Use non-self-intersecting polygons.
- Optional roofs: array [x,y,width,depth,eavesZ,rise,angle=0] for pitched slate roofs and gables on custom structures.

- Optional watch replaces the default guard route on a gate. Supply a gate array at the actual walk height, or false to omit the guard.
- Optional pool is [arrayOfXYpoints,waterZ] for a wet ditch. It adds a water surface without lowering ground. Shape the trench separately with ditches.
