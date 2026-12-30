# Build a reconstruction for any period

Start with a local copy and a browser that supports WebGL 2. The [authoring guide](../../docs/authoring.md) covers site records, illustrated guides and evidence. This page covers the model used by new sites in `sites/<id>/`. The [founding collection](../wards/README.md) has a separate workflow.

Try a fictional building from the repository root. Run `npm run setup` once after installing the repository's Node version. Press Ctrl+C to stop the preview.

```sh
npm run site:preview -- valley-abbey
```

| Practice model | What to inspect |
| --- | --- |
| [Valley Abbey](../../examples/valley-abbey/scene.json) | Walk through the opening. Compare standing piers and restored arches. |
| [Riverside Mill](../../examples/riverside-mill/scene.json) | Inspect the chimney above 30 metres and part of a roof that survives. |
| [Desert Court](../../examples/desert-court/scene.json) | Compare the columns, steps and a flat roof in a BCE setting. |
| [Terrace House](../../examples/terrace-house/scene.json) | Switch between a boarded window and its earlier form. |

These examples are for practice only. The locations, buildings and interpretations are invented. For a real site, record how you established its scale, orientation, period and condition. Separate what is documented, inferred and speculative. Explain any AI assistance and credit each asset, including edits, in the source record.

## Your first scene

Choose an unused site id. Replace `my-site` throughout these commands.

```sh
npm run site:new -- my-site
npm run site:preview -- my-site
```

Edit `sites/my-site/site.json`, `guide.md` and `scene.json`. The scaffold is a draft. Replace its demonstration shelter with your own model and its example references with supporting evidence. Run preview again to rebuild after each edit. Open the printed URL, follow the model link, then compare **Present day** and **Reconstruction**. Drag to orbit or pinch to zoom. In **Free flight**, drag to turn, pinch to travel or use the six buttons. Press Escape to return to the tour.

The following `scene.json` represents one surviving wall and a possible roof. It demonstrates the format and would need more supports before publication.

```json
{
  "ground": "#89966b",
  "parts": [
    {"type":"wall","at":[0,2,0],"size":[8,0.6,3],"material":"stone"},
    {"type":"roof","at":[0,0,3],"size":[8.5,5,1.8],"phase":"past"}
  ],
  "views": [
    {"key":"overview","eye":[9,-12,7],"look":[0,0,1.5]}
  ]
}
```

- Work in **metres**. `at` is the centre of the base in local east, north, elevation order. The default ground is flat at zero. At zero rotation, `size` gives east–west width, north–south depth and height. `rotate` is a counterclockwise angle in degrees seen from above. Positive 90° turns the long axis of an east–west wall towards the north.
- Choose `box`, `floor`, `wall`, `roof`, `window`, `door`, `column` or `arch`. A roof is a solid gabled prism with its ridge along the width. Use a thin box for a flat roof. Columns are elliptical cylinders. An arch starts at its springing height and needs supports. Doors and windows add detail to a facade. For a real opening, split the wall into pieces and leave a gap.
- Materials include `stone`, `brick`, `plaster`, `timber`, `slate`, `earth`, `glass` and `metal`. Optional `colour` and `ground` accept six-digit hexadecimal colours. The generated finishes and daylight are illustrative.
- A part belongs to `both` eras by default. Set `phase` to `present` for later additions and `past` for lost features. Split a partly standing wall into its surviving base and missing upper section. Any material can survive. A model with no differences hides the comparison control.
- `views` is optional. Match `key` to a stable chapter id in `guide.md` for links such as `Explore.html#overview`. A view uses local east, north, elevation for both `eye` and `look`. Alternatively omit all keys and supply views in chapter order. Unspecified views get an orbit position. The angled overview and each ground-level view need separate checks in both eras.
- Keep scenes below 2 MiB, with at most 1,500 parts and 200 authored camera views. Choose fewer components for mobile performance. Preview a model without a guide by omitting `guide.md` during drafting. Add a sourced guide before marking the site ready.

## Castle studies

See the [paired views and visits](../../docs/realism/welsh-castles/README.md) for the 22 Welsh studies. At full detail, small exposed stone edges slope inwards while adjoining faces stay flush. Sloping slate roofs can have stepped overlaps and timber grain follows each member. Procedural variation uses the same colour and normal maps at each point on a wall. These effects illustrate construction and wear. Keep dimensions, evidence and phasing in each study’s source.

The viewer renders a smaller depth image of the active architecture and ground for contact shade inside reveals. The sky, foliage, paths and water stay out of that image. On desktop, the reflected view renders first with contact shading disabled. It has a different camera. The depth image targets 465,000 pixels with nine samples per fragment or 181,000 pixels with six samples on compact displays. Fine relief and ripples fade with distance. Trees use tapered trunks, branches and overlapping crowns. Cloud shade, tree placement, paths worn through turf, ripples and the colours of the shallows are artistic choices. A separate meadow layer grows in patches on gentle slopes outside the walls, with a maximum of 7,200 fans on desktop and 2,300 on compact displays. It checks each phase for water and occupied ground.

Run `node scripts/heritage/test.mjs` for geometry, placement and depth projection checks. Add `--browser` to exercise the viewer and fallbacks. The [full comparison procedure](../reconstructions/README.md#rebuild-and-review) tests the authored stops.

**Plan** projects substantial reconstructed masonry from every storey. The marker shows the subject of the current chapter. Use this sketch to jump between chapters. It cannot tell you where it is safe to walk. **Sources** lists that stop’s records. Use the arrow keys away from the canvas to change stop, H to hide controls and **Expand** to make more room for the text. **Finish** offers replay, free flight, the guide and the catalogue.

**Play tour** advances with the local voice or a reading timer if speech is unavailable. **Listen** reads the heading and text of the current stop. It appears when the browser reports a local voice for the language of the guide. The viewer prefers an exact locale match and can use another local accent of the same language. The device supplies the pronunciation, so check local names with a speaker. Changing era keeps a normal chapter reading going. A close visit ends when you change era. Select **Stop**, change stops, enter free flight or switch away to end it. The text remains available independently of speech.

### Imagined visits

For a guided castle with a terrain grid, `sites/<id>/household.json` may contain one to six scenes. Each `key` names a different chapter and view. Its `label` opens a close view, and its `text` also appears as an imagined scene in the written guide. The surrounding chapter supplies the evidence. Keep people anonymous and never use a costume, prop or gesture as evidence for a claim.

- Place `at` on the floor in local east, north, elevation. At `rotate: 0` the two people stand 0.68 m west and east of the centre. The close camera looks north from 3.65 m away. Positive degrees turn the entire group anticlockwise.
- Choose `task` from `watch`, `archery`, `counsel` and `provisions`. Optional `goods` may be `casks`, `chest`, `arrows`, `pottery`, `writing` or `bread`. Set `offset` in metres from 0.42 to 1.5 for the near side of the prop area behind the speakers.
- Check the close and chapter cameras, clearance on both sides of a doorway, shoulders against the wall and soles on the ground. The offline placement test samples a conservative approximation of the parts. It cannot detect every narrow obstruction, camera angle or later animation.
- Reconstruction only. **Present day** leaves a close visit and restores the chapter camera. The motion button starts paused under reduced motion. Close figures stream Ogmore’s four existing models. A missing download keeps the small articulated figures. `?residents=lite` forces that path for inspection. `?lite` omits the cast and props. The optional speaker uses only the [existing CC0 courtyard loop](../living/sound.md), falling quieter with distance and during speech.
- The people, hand props and scene furnishings are speculative. See the [source models and licences](../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) and [review notes](../../docs/realism/welsh-tours.md). Run `node scripts/heritage/household-test.mjs --browser` for the animation fixture and `node scripts/heritage/tour-test.mjs --pages` for the combined tour.

### Terrain and fabric

Where broad level water crosses the terrain, the detailed viewer shades wet banks and shallows. It checks the rectangle and the terrain edges separately for each era. The margin is an illustration of the join. Its width, colour and surface imply no measured tide, sediment or historical shoreline. Water sheets narrower than 12 metres, nonrectangular pools, tilted surfaces and scenes with more than 16 broad reaches omit this treatment. Check a drying moat in both eras and compare the original terrain with `?lite`.

The detailed viewer uses [Ogmore’s ground scatter](../../castles/ogmore/threejs/src/ground-scatter.js) for small tufts and chips on the terrain near low viewpoints. It avoids the footprints of structures from either era and uses the same terrain triangles as the viewer. Placement is decorative. Inspect doors, thresholds, the backs of walls and places with additional earth platforms. Very dense groups, coarse grids, imported models and lightweight views omit this detail. A smaller amount is drawn on mobile.

The textured viewer uses the same roof coverage calculation as the ward tours to help the eye adjust in a covered room or gateway. Exposure depends on the camera position and the roofs present in that era. An open court keeps its outdoor exposure. The setting is illustrative and does not establish historical light levels.

Where the record shows a broken wall top, give its final course a separate level `box` or `wall` with `"broken":true`, `"phase":"present"` and a `stone` or `coursed` material. Keep each dimension between 0.1 and 4 metres. Leave the load-bearing wall underneath intact and clear of nearby openings. The upper stones sit in a continuous bed. Their number and shapes are decorative. The checker allows a maximum of 800 stones across the scene, estimated before generation. Compare the joins in both lighting conditions and on the lighter path.

For an unpaved route laid directly over grass, set the `material` of a `floor` or `box` to `path`. The long axis follows the route. The shorter dimension includes both grassy verges. Join successive ends inside one another and ensure solid ground below the whole path. The renderer softens the sides with the shared earth and grass maps. In lightweight mode a path uses plain earth. For floors, pottery or other solid surfaces keep `earth`.

Set `"finish": "castle"` to use the [Ogmore collection](../../castles/ogmore/threejs/assets/credits.json) of stone, slate, wood, rock, plaster, ground and sky images. [The packer](surfaces.mjs) checks the local files against the register, resizes them and makes two sets of JPEGs. All are [Poly Haven CC0](https://polyhaven.com/license). The viewer includes the names and credits under Controls and credits. Each hosted castle references the same set. Phones fetch smaller maps. Use `Explore.html?lite` for a geometry review without those downloads. Saving data or losing a map also selects this lighter mode. Without WebGL, read the guide.

The renderer uses real-time sun shadows and estimates the amount of open sky from the geometry of each era. Desktop browsers with floating point render targets also draw a reflected view of the largest water surface. The ground shader changes from turf to rock on steep gradients. The maps, colour variation, sky, inferred stone joints around arches and ripples are visual interpretations. Do not use them to identify local geology, season, building campaigns or historic water levels.

Use `material: "coursed"` on solid parts where the evidence supports stone laid in courses. Cite the relevant fabric description and explain the choice of finish. Keep `stone` for irregular masonry. [The course generator](coursed.mjs) makes colour and normal maps from one seeded relief. The six-metre repeat, heights, joints and wear are illustrative. They do not supply survey data. Separate small blocks can show a single stone with cut edges. Only the detailed view downloads the two extra maps. The lighter viewer uses the ordinary stone material.

- A `ring` is a hollow tower. Give `thickness` in metres, measured radially inwards along both semi-axes. A `cone` uses slate by default. For a polygonal `column`, `ring` or `cone`, give `sides` from 5 to 32. The first vertex points east before rotation. Width and depth give the diameters of the enclosing ellipse. Split walls into segments where visitors should see through an opening.
- For a `box`, `pitch` tilts the long axis about its base centre, from −90 to 90 degrees. The east end rises at positive angles before plan rotation. Shared parts can have a `pastColour` alongside `colour` for a finish that has changed between eras.
- Use `water`, `grass` and `rock` materials for landscape parts. With a local terrain grid, optional `groves` contains up to 48 illustrative groups as `[east, north, spread, height]` in metres. The renderer samples the triangle below each trunk and skips wet ground and camera sightlines. Record inferred terrain, plantings and structures in the evidence notes.

The first studies are [Conwy](../../sites/conwy/README.md), [Caernarfon](../../sites/caernarfon/README.md) and [Beaumaris](../../sites/beaumaris/README.md). Their input files in [scripts/reconstructions](../reconstructions) are offline authoring tools. The viewer only reads validated data. Regenerate using the corresponding script and use its `--check` option to compare both JSON files. Do not edit those files manually.

After building, run `node scripts/reconstructions/review.mjs` to capture paired frames and check keyboard, emulated touch, reduced motion, camera links, free flight and the lighter mode. Inspect `_build/castle-review/index.html` and compare each frame with the evidence and a real device. A matching chapter key or a nonblank image cannot establish the quality of a view.

## Bring a Blender model

Export a static **glTF 2.0 binary** file named `model.glb`. Use metres, apply transforms, place the origin at local ground level, and export with the usual glTF Y-up convention. The viewer maps glTF +X to east and −Z to north. Remove unnecessary metadata. Add a `model.glb` credit under `media` in `site.json` with author, title, source, licence and changes.

For a GLB-only site, omit `scene.json`. To include cameras, terrain, additional geometry or placement, use `scene.json` with `"model": {}` and optional `at`, `rotate` or `phase` inside that object. A GLB node whose name begins with `past_` or `present_` appears in that era, along with its children. Leave shared nodes unprefixed.

Export one scene of static triangles with dense accessors. Strip image metadata and embed PNG or JPEG images directly in the GLB binary chunk. The viewer rejects external files, data URIs, extensions, mesh compression, animation, skinning and morph targets. The review limits are 20 MiB, 500,000 rendered triangles, 2,000 nodes, 3,000 draws and 16,777,216 combined texture pixels with at most 4,096 pixels on either axis. Aim well below those ceilings. Check texture alignment, attribution, orientation and size with a known dimension.

## Optional terrain from a local raster

Use a terrain model with redistribution rights. In a GIS, select a local projected coordinate system in metres, crop to the area around the site and export a north-up, square-cell **ESRI ASCII Grid** with elevations in metres. A GeoTIFF can be converted with the GDAL AAIGrid driver. Keep the source raster outside the repository. Do not publish precise survey coordinates for a sensitive site.

The command accepts a local input path, a new output path, the projected CRS, centre easting and northing, an odd grid size from 3 to 257, sample spacing in metres, source credit, licence, and optionally a vertical datum in metres. Replace the sample coordinates and credits with values from your raster.

```sh
node scripts/heritage/terrain.mjs local.asc sites/my-site/terrain.json EPSG:32632 500000 5400000 129 2 "Survey source and credit" "Redistribution licence"
```

The importer uses bilinear sampling and subtracts the centre elevation unless you supply the datum. It expects a single value per cell, one row per line, up to 10 million cells and under 96 MiB. It stops on missing samples, an out-of-range crop or an existing output. It does not reproject the input. Set `"terrain": true` at the top level of `scene.json`. Check every wall base and threshold. The terrain stays fixed when you change eras. Explain later landscape changes in the evidence notes.

For a wider setting, keep the regular grid near the building. Optional `rings` on the terrain object extend the surface outwards. Each entry has a `radius` in metres to a side of the square and `heights` at 4 × (`size` − 1) points. Start at the north-west corner and proceed clockwise in equal steps along each side. Include each corner once. Supply at most 48 rings. Each radius must increase by at least 0.1 m from the previous edge and stay within 100 km. Finish with zero heights to meet the plain at datum. Tree roots, canopy shade and orbit clearance follow the outer triangles. Append distant groves after the inner groups to preserve the foreground trees. Contact shading for structures and water foam use the inner grid. Record the origin, rights, era and any deliberate changes of scale in the guide and evidence.

## Review and handoff

1. Check the site history, stable chapter links in both directions, the text without WebGL, touch, keyboard, and both eras. Compare the same viewpoint at desktop and phone widths. Inspect the joins, shadows and independently documented dimensions. Mark any devices you could not test.
2. Once the record is complete, remove `draft` and run `npm run site:check -- my-site`. Run `npm run site:bake -- my-site` for a local static package. General models use real-time light and need no Blender bake. Commit the sources and licensed assets. Leave generated HTML and bundles out of the pull request.
3. For viewer changes, run `node scripts/heritage/test.mjs` and `node scripts/heritage/test.mjs --browser`. The latter uses Edge by default. Set `CHANNEL=chrome` for installed Chrome, or `$env:CHANNEL = "chrome"` in PowerShell. The tests run on loopback and include touch emulation. A physical device still needs separate review.
