# Newcastle Castle · evidence and interpretation

Newcastle Castle (Y Castell Newydd) occupies a bluff on the west side of the Ogmore valley, above Bridgend and immediately north of St Illtyd’s Church. This pack covers the scheduled castle on Newcastle Hill, Bridgend, identified by Cadw as **GM063**, by the listed-building record as **11313** and by the National Monuments Record as **93036**. [Cadw schedule][gm063] · [Cadw listing][listing] · [RCAHMW site record][rcahmw] · [DataMapWales scheduled monuments][cadw-map]

[Ward schematic](ward-plan.svg) · [South gateway schematic](south-gateway.svg)

## The south gate today

The opening view looks north through the surviving south portal, from eye level on the approach. [Cadw’s schedule][gm063] places the castle above the Ogmore crossing, describes the carved doorway and distinguishes the late domestic conversion of the south tower from the ground floor left at the west tower. [The listing][listing] locates St Illtyd’s Church just south of the castle. [Cadw’s visitor information](https://cadw.gov.wales/visit/places-to-visit/newcastle-castle) counts eight steps into the castle, which the schedule identifies as modern.

The [wide south front](https://commons.wikimedia.org/wiki/File:Bridgend_Castle_-_geograph.org.uk_-_7820552.jpg) and [gateway close-up](https://commons.wikimedia.org/wiki/File:Romanesque_gateway_to_Bridgend_Castle_-_geograph.org.uk_-_7823273.jpg) informed the dip over the arch, the higher broken crest to its right, the open ironwork and the grassy approach. Compare the [south tower window and exposed base](https://commons.wikimedia.org/wiki/File:Newcastle_Castle_Bridgend.jpg) with the [gateway reference sheet](south-gateway-reference.md). These are visual references. No photograph is embedded.

[Present-day geometry](../threejs/src/present.js) shares the plan, portal and hill with the medieval interpretation. Wall heights, side returns, the empty window opening, ironwork, tread dimensions and ground finish are estimates. The model leaves out the surrounding town, church and smaller repairs and fittings. The surroundings are described in the introduction. The [4.2-second transition](../threejs/src/restoration.js) exchanges the later fabric for the interpreted medieval walls at one camera position. It illustrates the difference between the two views without dating individual courses.

[South gateway reference sheet](south-gateway-reference.md) rechecks the survey scale and lists the exterior, ward and tower references for the photorealism sample.

## Guided tour

The touch and lighter profiles keep the same wall plan, individual stone outlines and openings. They pack colours and normals into smaller buffers and omit most stone edge bevels. The desktop daylight export keeps full relief. After the profile change, exporting all 14 charts and 376,966 context triangles gave identical scene data when the source key was excluded. Both manifests were updated for the new source and export checksums. The baked images are unchanged.

| Stop | What to check |
| --- | --- |
| [1 · The crossing](../threejs/Newcastle.html#tour-overview) | The [scheduled record][gm063] connects the bluff to the Ogmore crossing. The first documentary mention does not locate the earlier earthwork. |
| [2 · South gate](../threejs/Newcastle.html#tour-gateway) | The [listing][listing] dates the portal on architectural grounds. Compare the shallow opening, shafts and surrounding arch with the [close photograph][portal-close]. |
| [3 · Courtyard](../threejs/Newcastle.html#tour-ward) | The [reverse photograph][interior-photo] shows the contrast in decoration. The [schedule][gm063] dates the domestic changes next door to the late 16th century. |
| [4 · Tower entrance](../threejs/Newcastle.html#tour-west-ward) and [5 · Slit](../threejs/Newcastle.html#tour-west) | Drawing **g** in the [survey reproduction][south-survey] gives the chamber and widening slit in plan. The [working dimensions](#third-pass-west-tower-and-curtain) are estimates from that drawing. |
| [6 · East bluff](../threejs/Newcastle.html#tour-bluff) | Compare both layers with the [east wall photograph][east-curtain-photo]. The [schedule][gm063] describes the lost facing. Its reconstructed courses are illustrative. |
| [7 · Foundations](../threejs/Newcastle.html#tour-foundations) | Compare the [1949 plan][ministry-plan] with the two accounts. The [schedule][gm063] suggests a possible south-east keep. The [listing][listing] refers to remains to the west. Neither establishes the shape of a standing keep here around 1190. |

### Interpreting the courtyard

At [stop 7](../threejs/Newcastle.html#tour-foundations), compare the same three groups in both eras. The present-day view combines remains of different dates. The [two roofed buildings](../threejs/Newcastle.html#buildings) and the low curved wall show one **speculative** arrangement around 1190. The reconstruction uses the existing [registered plan points](../threejs/src/Layout.json).

- **Eastern hall.** B. H. St. J. O’Neil, “Description”, in O’Neil and H. J. Randall, *Newcastle, Bridgend, Glamorgan* (Ministry of Works, 1949), [final page, right column][oneil], describes a hearth over an earlier hearth, thin walls and a missing south end. He suggests a possible 12th-century hall with timber framing above the stonework. [Cadw GM063, final descriptive paragraph][gm063] tentatively dates the smaller eastern building to the early 13th century. [Listing 11313, Exterior][listing] identifies hall footings in the east. The earlier hearth makes an earlier use of this space plausible. It cannot date the timberwork or prove continuity of plan. We place a possible predecessor here, using the gap in the west run for its entrance. The south end, roof, shutters, hearth size and furnishings are imagined.
- **Detached northern building.** The [1949 plan][ministry-plan] and [Cadw][gm063] show short returns. We extend them into a small boarded building. Its date, completed outline, entrance and use are unknown. Neither source establishes that it stood alongside the hall.
- **Rounded south-east wall.** [Medieval Heritage, Architecture, last paragraph][south-survey] describes partial removal of an earlier building during work on the curtain. O’Neil instead puts this building later than the hall. Cadw’s [schedule][gm063] suggests a possible early keep here, while the [listing][listing] places keep remains to the west. We show the rounded outer run at low height, with the surviving partitions and modern gravel confined to the recorded comparison. This leaves the identity of the building open.

Codex assisted with source comparison, [geometry](../threejs/src/ward-buildings.js), placement, captions and tests. The elevations, timber shingles, foundation heights and paths are modelling choices. Lighting uses live shadows and ground contact alongside the existing enclosure bake. The buildings reuse [Ogmore’s CC0 materials](../../ogmore/threejs/assets/credits.json). No aerial image, guide scan or new recording is included.

The [tower thresholds and yard](../threejs/src/courtyard.js) join the chamber floors to the sloping ground. The model fills the space under each sill in both views. The medieval view adds two treads at the south tower and five at the west. These flights are **speculative**. The heights follow the modelled thresholds and hill surface. Neither the positions of the steps nor their number is known. The eight modern steps at the south gate are separate.

The gate attendant, walking resident, cart, casks and pots are also **speculative**. They illustrate scale and circulation. The comparison with recorded foundations removes them along with the tower steps. Both figures use an [adapted Rocketbox face](../threejs/WATCHMAN-LICENSE.txt). The worn routes, grass, shrubs and [sheltered groups of trees](../threejs/src/hillside.js) suggest one possible landscape. AI assistance was used to model these additions and check them in the viewer. They use live lighting alongside the existing masonry and terrain bake.

## Reconstruction date and phases

Use **c. 1190** as an illustrative date for the established late 12th-century masonry ward. Cadw and the Royal Commission place most of the surviving stonework in the late 12th century, with Cadw favouring the 1180s for the rebuilding. The listed description offers c. 1175–80 for the portal on architectural grounds. These dates support the same broad scene phase. They leave the exact building sequence, patron and completion date open. [Cadw schedule][gm063] · [Cadw listing][listing] · [RCAHMW site record][rcahmw]

| Phase | Evidence and use in the scene |
| --- | --- |
| By 1106 | The castle appears in the documentary record by 1106. An earlier earth-and-timber ringwork is possible, and its location and plan are unresolved. Keep it out of the c. 1190 blockout. [Cadw schedule][gm063] |
| Late 12th century | The irregular stone ward, south gateway and projecting square south and west towers provide the main layout. The south gateway and standing masonry are the priority for comparison with the ruins. [Cadw schedule][gm063] · [RCAHMW site record][rcahmw] |
| Early 13th century and after | Cadw tentatively dates the smaller building against the east curtain to this period. Its surviving footprint is in the present-day layer. The earlier timber hall is a [possible predecessor](#interpreting-the-courtyard). The castle passed to the Turbervilles in 1217. [Cadw schedule][gm063] |
| Late 16th century | Domestic changes introduced Tudor windows and fireplaces in the south tower. The Royal Commission places the likely end of occupation in this period. Record the altered fabric in a separate phase. [Cadw schedule][gm063] · [RCAHMW site record][rcahmw] |
| Present-day ruin and conservation | The entry steps are modern. Cadw’s 2020–21 report describes replacing the existing oak door and reusing refurbished ironwork. Use the current steps and door for comparisons to the site today. [Cadw schedule][gm063] · [Cadw annual report, p. 12][door] |

## Historical confidence

Confidence applies to individual claims. In the blockout, keep the surviving fabric separate from the c. 1190 completion and tie each reconstruction decision to its feature record.

| Feature | Level | Evidence and modelling decision |
| --- | --- | --- |
| Ward plan and east bluff | **Documented** | The ward is an irregular polygon formed from straight curtain sections. The natural slope falls away on its east side. Use the approximate overall span below to check a surveyed plan. [Cadw schedule][gm063] · [RCAHMW site record][rcahmw] |
| South and west tower positions | **Documented** | Square towers project on the south and west curtain. Parts of the south tower stand to three storeys in their surviving state and the west tower survives at ground-floor level. The surviving state includes later changes. Record tower footprints and wall junctions separately. [Cadw schedule][gm063] · [Cadw listing][listing] |
| Portal and exterior finish | **Documented** | The south opening sits east of the south tower. Its outer semicircular arch with roll moulding and attached shafts frames a recessed segmental head with panels and pellet ornament. Cadw records Sutton stone for the fine portal, quoins and dressings, and a battered base on the outside of the curtain. Record the plain inner face separately. [Cadw schedule][gm063] · [Cadw listing][listing] · [South exterior photo][south-photo] |
| Curtain above lost fabric | **Inferred** | The standing west curtain and visible batter provide same-site controls for missing stretches. Infer missing wall mass from wall junctions and surviving profiles. Record any extrapolation along the east side separately, including ground levels and the extent of facing. [Cadw schedule][gm063] · [RCAHMW site record][rcahmw] |
| Tower tops, roof forms and wall-walk detail | **Speculative** | The records support tower positions and some standing levels. The precise c. 1190 roof profiles, wall tops and access arrangements need feature-level evidence. If a closed mass is essential for a test render, use a simple detachable envelope with its height and form recorded as modelling choices. [Cadw schedule][gm063] · [Cadw listing][listing] |
| South-east foundations and keep interpretations | **Documented** foundations, **Speculative** named keep geometry | The scheduled description identifies a round-cornered south-east building and raises the possibility that it was an earlier keep. The listed description refers to keep remains to the west. The records do not establish the relationship between those accounts. Survey the surviving south-east foundation and keep any reconstructed keep out of the first scene. [Cadw schedule][gm063] · [Cadw listing][listing] |
| East buildings and detached north foundations | **Documented** traces, **Speculative** c. 1190 buildings | The [three recorded groups][gm063] control placement. [O’Neil’s hall interpretation][oneil] informed the [timber buildings and low wall](#interpreting-the-courtyard). The date of the northern building is unknown. |
| Historical ditch and entry surface | **Inferred** | The Royal Commission interprets a ditch around the enclosure except beside the east slope. Its exact profile, survival and relationship to the south approach need survey. Keep the ditch optional and use a simple approach grade derived from the measured threshold and existing terrain for early camera tests. [RCAHMW site record][rcahmw] · [Cadw schedule][gm063] |
| Period door and its fittings | **Speculative** | The present oak door is a documented conservation replacement. Its construction records are useful for understanding the modern state. Keep the medieval door opening clear in the baseline and review evidence for leaf arrangement, hinge positions and closing hardware before adding period details. [Cadw annual report, p. 12][door] · [Cadw schedule][gm063] |

## Geometry and coordinate controls

| Control | Source and use |
| --- | --- |
| Ward extent about **42.5 m north–south × 38 m across** | Approximate dimensions of the stone enclosure in the Royal Commission’s site record. Use them as an overall plan check. The summary does not specify offsets for individual wall faces or projection dimensions for each tower. [RCAHMW site record][rcahmw] |
| Working origin **E 290224, N 180078**, British National Grid (**EPSG:27700**) | Cadw listing and RCAHMW grid reference **SS9022480078** agree on this reference position. Use `X = E − 290224` and `Y = N − 180078` in metre-based source data and keep the elevation datum separate. The designation record for GM063 uses E 290239, N 180078. Treat both positions as catalogue references. Register the model against surveyed control points. [Cadw listing][listing] · [RCAHMW site record][rcahmw] · [Cadw schedule][gm063] |
| Modern terrain tile **SS9080**, capture **2022-01-13**, **1 m** | DataMapWales identifies this exact catalogue tile at the working origin. Use the DTM for the modern bluff and ward levels, and the DSM as a separate surface reference when assessing possible trees and masonry. For a wider crop across N 180000 obtain the adjacent southern tile. Keep modern terrain distinct from any medieval grading. [Tile catalogue and terms][lidar-meta] · [Tile record][tile-query] · [DTM GeoTIFF][dtm] · [DSM GeoTIFF][dsm] |
| Unmeasured in the present pack | Opening width and height, arch rise and springing, tower sizes, curtain thickness and height, plinth offsets, floor heights, door fittings, ditch section and period approach levels. Acquire the measured survey and verify against surviving physical controls before setting these values. [RCAHMW archive entries][archives] |

The ward diagram has north at the top. The gateway elevation looks north from the south approach, with west on the viewer’s left. The diagrams depict relationships in the records and neither their drawn line lengths nor their curves give surveyed dimensions. Use them to plan the model hierarchy and the evidence capture. [Cadw schedule][gm063] · [RCAHMW site record][rcahmw]

## First 3D pass

1. Register a local terrain crop to the British National Grid. Preserve the east bluff, check for present-day paths, vegetation and wall artefacts, and record any earthwork edits as separate scene objects. Use measured vertical control for the gate threshold and ward levels. [DataMapWales terrain guidance][lidar] · [Cadw schedule][gm063]
2. Make the gate and south tower junction the first measured asset. Capture the south face, inside face, jamb and passage depth, the plinth profile and the joint with the adjacent wall. Use the portal thresholds, springings and shaft centres as registration controls. Check the stone finish against conservation photography. [Gateway schematic](south-gateway.svg) · [Cadw listing][listing] · [RCAHMW gateway photograph record][gateway-photo]
3. Block the curtain and two towers against the verified site survey. Retain separate meshes for surviving masonry, the inferred curtain and tower volume, and any optional speculative tops. Hold the south-east building, detached north building and a possible keep as identified footprints or investigation areas until their dating and form are supported. [Ward schematic](ward-plan.svg) · [Cadw schedule][gm063] · [RCAHMW survey reference][inventory]
4. Test an exterior view from the south, a pass through the gateway and a courtyard view back to the portal. Match a present-day exterior photograph on the standing-fabric view before assessing the reconstructed phase. Capture each significant modelling assumption in the project’s [historical confidence record](../../../CONTRIBUTING.md#historical-confidence). [South exterior photo][south-photo] · [Cadw schedule][gm063]

## First-pass model decisions

The first-pass viewer uses coordinates digitised at 250 px per 15 m from a 1156 × 1500 working copy of the 1949 Ministry of Works plan. The plan was rotated 27° to grid north from its north arrow and translated 1 m north from the catalogue-origin alignment. Alignment was checked against the 2022 DSM minus DTM for the southern curtain, south tower and west curtain. The digitised curtain centre line spans about 46 m north–south and 48 m east–west. Reconciling those spans with the RCAHMW summary’s 42.5 × 38 m enclosure requires the underlying survey. The model retains the plan scale and provisional LiDAR fit. [1949 plan][ministry-plan] · [RCAHMW site record][rcahmw] · [DTM GeoTIFF][dtm] · [DSM GeoTIFF][dsm]

The 1 m terrain crop uses SS9080 sample centres. Heights are stored as signed little-endian centimetres relative to 48 m. The viewer grades the entry locally, adds an illustrative path and vegetation, and extends the terrain edges into haze beyond the crop. The DSM guided registration. The DTM provides the displayed terrain. [Tile record and reuse terms][lidar-meta]

The plan set the tower footprints, wall runs and gateway location. The first-pass portal used a 2.54 m clear span, a 1.96 m curtain depth and a threshold 0.14 m above the scene datum. The 7.05 m curtain deck is a working height. Reconstructed upper masonry includes illustrative parapets and level tower decks. The comparison overlay marks partial foundation runs, including the trace of the possible keep and the later buildings. [Cadw schedule][gm063] · [South exterior photo][south-photo]

AI assistance was used to digitise working plan points and build and review the model. The masonry, ashlar, earth grade and tree placements are interpretive. [Newcastle viewer and rebuild notes](../README.md)

## Second-pass south gateway and tower

The model reads the gateway elevation in section **a** and the tower footprint in plan **f** of the Royal Commission drawing reproduced by Medieval Heritage. The 10 m scale bar spans about 261 pixels in that image. The values below are working measurements read from the reproduction. The 1949 plan and LiDAR still supply the position and orientation of the south frontage. Exterior and ward-side photographs check the relationship of the arches, dressings, tower return and plinth. [Published survey reproduction][south-survey] · [Close gateway photograph][portal-close] · [Ward-side photograph][interior-photo] · [1949 plan][ministry-plan]

| Feature | First pass | Second pass |
| --- | ---: | ---: |
| Clear gateway span | 2.54 m | 2.36 m |
| Segmental opening rise, springing to crown | 0.37 m | 0.22 m |
| Clear height at centre above the threshold | 3.28 m | 3.13 m |
| Inner radius of the outer semicircular order | 1.84 m | 1.50 m |
| South tower wall footprint above its batter | 7.55 × 7.55 m | 7.80 × 7.90 m |
| South tower wall thickness | 1.36 m | About 1.55–2.05 m by face |
| South tower batter at the toe | 0.95 m | About 1.24 m |

The semicircular order springs at about 2.9 m above the threshold. The exterior has an ashlar face, a recessed blind tympanum, attached shafts and carved panels with pellet ribs. The ward side has a plain segmental arch. The south tower retains the battered exterior and the ground-floor doorway offset towards the main gate. Cadw dates the conspicuous domestic windows to the Tudor alterations. The study uses a single conjectural slit in the reconstructed upper storey. The exact carving, threshold height, parapet and historic approach remain interpretive. [Cadw schedule][gm063] · [Cadw listing][listing] · [Published survey reproduction][south-survey] · [Viewer dimensions](../threejs/src/Layout.json)

The south frontage uses a mortar core with bevelled, varied courses, dressed quoins and a subdued base colour derived from Ogmore’s stone maps. The two daylight presets keep the camera fixed while changing direct sun, diffuse fill and shadow strength. The source photographs guide the proportions and material appearance. The viewer uses its own stone textures and a reconstructed c. 1190 elevation. [Ogmore facing notes](../../ogmore/threejs/Rollout.md#construction) · [Newcastle south front](../threejs/Newcastle.html#south)

## Third-pass west tower and curtain

The west tower uses ground-floor plan **g** of the Royal Commission survey reproduced by Medieval Heritage. At about 26 pixels per metre in that image, the reconstructed outline measures roughly **8.7 m square** above the plinth, and the inner chamber roughly **5 m square**. The 1949 plan and LiDAR still set the building’s position and orientation. The tower projects well beyond the curtain. The north curtain now extends into the tower’s side wall where the plan shows the junction. [Published survey reproduction][south-survey] · [1949 site plan][ministry-plan] · [West tower photograph][west-tower-photo]

| Feature | Initial model | Third pass |
| --- | --- | --- |
| Tower above the battered base | 8.35 m square | 8.66 × 8.69 m |
| Ground-floor wall thickness | 1.36 m | About 1.8 m by face |
| Clear chamber | About 5.6 m square | About 5.0 m square |
| Western ground-floor opening | Solid exterior face | Single slit, approximately 0.24 m at the face and 1.23 m at its inner reveal |
| Battered base | Outward batter | Outward batter and a smaller ward-side return beside the entrance |
| Adjoining curtain | Uniform heights for individual lower wall sections | Roughly 1.96 m thick, with a higher surviving envelope north of the tower and a lower south-west turn |

The surviving tower has low ward-side masonry and taller side returns. The selected 2022 LiDAR samples north of the tower show crest elevations around 54 m, roughly 4.5–5.5 m above nearby ward ground. Along the south-west turn, the sampled masonry is roughly 2 m above the ward. Modern roofs and vegetation affect readings immediately south and west of the tower. Those peaks were excluded when setting the working envelope. The scale and these local samples guide the comparison. They leave the medieval crest heights and exact batter profiles open. [West tower photograph][west-tower-photo] · [West curtain photograph][west-curtain-photo] · [DTM GeoTIFF][dtm] · [DSM GeoTIFF][dsm] · [Cadw schedule][gm063]

The slit’s splay and the ward doorway follow the survey and descriptions. The slit sill and head, the complete doorway arch, the chamber floor and the tower’s upper masonry are modelled choices. AI-assisted modelling used individual bevelled stones, dressed quoins and the same **Raking sun** and **Overcast** presets as the south front. The **Reconstructed masonry** control removes the restored upper volume so the lower walls and joins can be inspected. [Newcastle west tower](../threejs/Newcastle.html#west) · [Ward view](../threejs/Newcastle.html#west-ward) · [Viewer dimensions](../threejs/src/Layout.json)

## Fourth-pass north and east curtains and courtyard foundations

The long east curtain follows the first pass’s approximately 35.4 m registered centre line. Its lower profile steps down from the south-east junction and remains low on the ward side towards the north-east corner. Clear 2022 surface-model samples follow the masonry from about 51–52 m near the south end to about 48.6–49.1 m farther north. Across the north-east return, the crest rises to about 53.7 m approaching the taller northern stretch. The model uses these as local controls. The terrain beside the east toe falls to about 42–45 m, several metres below the ward. The revised battered plinth follows that slope instead of using a single base level. [1949 plan][ministry-plan] · [East wall photograph][east-curtain-photo] · [Aerial photograph and descriptions][south-survey] · [DTM GeoTIFF][dtm] · [DSM GeoTIFF][dsm]

The east curtain retains a nominal 1.96 m wall thickness and uses a working exterior batter projection of up to about 1.47 m. The upper eastern courses and dressed exterior facing are interpretive. Cadw records the loss of the east wall’s facing. Turning off **Reconstructed masonry** shows the lower profile and an irregular rubble core. The north and east use the same bevelled stone courses and daylight presets as the south and west. [Cadw schedule][gm063] · [East curtain study](../threejs/Newcastle.html#bluff) · [Viewer dimensions](../threejs/src/Layout.json)

| Recorded traces | Modelled from the plan and surviving fabric |
| --- | --- |
| Detached north building | Fragmentary hooked run with an incomplete return. Its date and purpose are unresolved. |
| North-east building | Rectangular north and west runs with the recorded break in the west side, consistent with an entrance. Cadw tentatively places this building in the early 13th century. |
| Rounded south-east building | Curved corner, outer line and interrupted low partitions. Cadw considers a possible early keep in this area. The building’s identity and exact phasing remain uncertain. |

The foundation comparison uses the scaled 1949 plan and visible remains in ground and aerial photographs. Wall widths, broken crowns and individual stones are approximate. The gravel illustrates the visible modern treatment around the eastern remains. The optional comparison layer depicts the buildings as low foundation traces within the c. 1190 scene. AI assistance was used to digitise the traces and compare the meshes with the photographs. [1949 plan][ministry-plan] · [Cadw schedule][gm063] · [Foundation photograph][east-foundations-photo] · [Courtyard comparison](../threejs/Newcastle.html#foundations)

## Sixth-pass south gateway masonry sample

The local sample retains the working 2.36 m clear width, 0.22 m segmental rise and 3.13 m central clear height. The surviving portal guides the rounded outer order, its shafts and capitals, the recessed tympanum and the band of shallow panels and pellet ribs. The plain ward head and the appearance of the adjoining return follow the reverse photograph. Fitted blocks run through the depth of the opening so the reveals read consistently during the walk. Their exact stone boundaries, carving profiles and wear are modelled choices. [Gateway reference sheet](south-gateway-reference.md) · [Close portal photograph][portal-close] · [Ward-side photograph][interior-photo] · [Cadw schedule][gm063]

Colour, grain and relief use CC0 surfaces from the Ogmore viewer. The sample distinguishes comparatively pale Sutton stone, variable rubble and recessed mortar. Weathering is concentrated near the modelled grade. The fitted threshold stones and local grade describe one possible medieval approach. The modern steps and door remain reference evidence. AI assistance was used to create the mesh and materials and to compare the sample against the baseline. [Asset credits](../../ogmore/threejs/assets/credits.json) · [Model review](../threejs/review/pass6/README.md)

## Eighth-pass ward masonry

The south gateway’s stone and mortar treatment now extends across the ward. Alternating dressed blocks bond the tower corners. The west slit has a lined splay, and the ward doorway has dressed jambs and a lined arch in the reconstructed layer. When upper masonry is hidden, the low ward face and the exposed chamber returns show fitted rubble and cut cores. The third-pass aperture dimensions, chamber span and adjoining curtain positions still control the geometry. [West tower working dimensions](#third-pass-west-tower-and-curtain) · [West tower photograph][west-tower-photo] · [Royal Commission survey reproduction][south-survey]

The north and east wall finishes follow the registered crest and terrain-facing batter. **Reconstructed masonry** shows larger dressed courses on the long east run. The surviving-masonry view shows a smaller, more uneven rubble core and broken crowns. The reconstructed wall-walk flags, coping stones and crenellations are working choices for the c. 1190 silhouette. The height of lost fabric and the original facing remain interpretive. [Fourth-pass profile controls](#fourth-pass-north-and-east-curtains-and-courtyard-foundations) · [East wall photograph][east-curtain-photo] · [Cadw schedule][gm063]

All three recorded courtyard groups retain their plan lines and breaks. Broken, low stones now cover the width of each surviving trace and texture its exposed ends. The dressed or repaired masonry, exact stone shapes and crown heights in the captures are modelling choices based on the visible fabric. The optional remains layer continues to show traces from several periods. AI assistance was used to model and compare the masonry with photographs. [1949 plan][ministry-plan] · [South-east foundations photograph][east-foundations-photo] · [Pass 8 comparison](../threejs/review/pass8/README.md)

## Ninth-pass Newcastle Hill

The LiDAR height crop and registered castle layout still set the hill and wall toes. The model retains the short illustrative earth grade where today's steps reach the threshold. The worn route curves into the ward, and turf thins around the wall toes and steeper parts of the bluff. The path alignment, surface finishes, vegetation and medieval threshold grade are interpretations. Modern gravel is visible when **Recorded foundations** is on. [South gateway reference](south-gateway-reference.md) · [Landscape comparison](../threejs/review/completion/README.md#pass-9--newcastle-hill)

## Tenth-pass daylight

The two daylight comparisons use Cycles irradiance on the gate passage, selected tower reveals, north and east ward faces and the ground around the gate and ward. Three.js supplies direct sunlight and shadows in both modes. The bake uses the completed masonry enclosure and sampled ground with approximate surface colours. Vegetation casts direct shadows in the viewer. The surviving-masonry and recorded-foundation comparisons use live lighting when either layer changes the enclosure. [Light comparison and build notes](../threejs/review/completion/README.md#pass-10--daylight)

## Survey and sources

- **Primary survey to consult.** Royal Commission on the Ancient and Historical Monuments of Wales, *An Inventory of the Ancient Monuments in Glamorgan*, Volume III, Part 1a, *The Early Castles from the Norman Conquest to 1217* (1991), pp. 326–336. The site record cites these pages. Ask the archive for the measured plan, cross-sections and exterior elevations and check their scale and figure references before tracing them into model geometry. Dylan J. Roberts’s October 1984 photograph record covers the springing of the segmental and round arches. [Inventory catalogue][inventory] · [Newcastle’s Coflein archive entries][archives] · [Gateway archive record][gateway-photo] · [RCAHMW enquiry service][enquiry]
- **Fabric descriptions and phase controls.** Cadw’s scheduled and listed records control site identity, building phases and architectural features. The Cadw conservation case study controls the modern timber door. The 2001 Cadw guide by John R. Kenyon and C. J. Spurgeon is an additional reference listed by the Royal Commission. [Cadw schedule][gm063] · [Cadw listing][listing] · [Door conservation case study][door] · [RCAHMW site record][rcahmw]
- **Research leads.** The Heneb Historic Environment Record entry indexes the Royal Commission survey and associated records. Its access notice specifies that publication of material derived from the Heneb record requires prior written permission. The original drawings here use Cadw and Royal Commission published facts and descriptions. [Heneb HER GGAT00376m][heneb] · [RCAHMW Coflein terms][coflein-terms]
- **Reuse.** The repository diagrams are original and contain no pasted or traced plans or photographs. The linked south exterior photograph by Mark R Nash is marked public domain by its author on Commons. Check the individual reuse terms of any archive or reference image before incorporating it into project files. For production reuse of the terrain, attribute Welsh Government and Natural Resources Wales through DataMapWales under OGL v3.0 and record the tile, capture date and modifications. [Photograph and rights statement][south-photo] · [LiDAR terms][lidar-meta] · [Open Government Licence v3.0][ogl]

AI assistance was used to find sources and prepare these notes and schematics. The geometry in the diagrams is interpretive and carries no survey coordinates. Record any future AI-generated geometry, textures or placements alongside their source checks and assigned confidence level. [Contribution guide](../../../CONTRIBUTING.md#historical-confidence)

Site information derived from information compiled by RCAHMW and/or Crown copyright. [Coflein terms][coflein-terms]

[gm063]: https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354
[listing]: https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11313
[rcahmw]: https://coflein.gov.uk/en/sites/93036
[ministry-plan]: https://commons.wikimedia.org/wiki/File:Newcastle_Bridgend_Plan.jpg
[oneil]: https://archive.org/download/newcastle-bridgend-glamorgan/NewcastleBridgendGlamorgan_Images.pdf#page=6
[inventory]: https://books.google.com/books?id=LOHH20BzfmsC
[archives]: https://coflein.gov.uk/en/sites/93036/archives
[gateway-photo]: https://coflein.gov.uk/en/archives/6253044
[enquiry]: https://rcahmw.gov.uk/services/enquiry-services/
[heneb]: https://archwilio.org.uk/her/chi3/report/page.php?watprn=GGAT00376m
[coflein-terms]: https://coflein.gov.uk/en/legals
[door]: https://cadw.gov.wales/sites/default/files/2022-02/Cadw%20Annual%20Report%20-%20April-2020-March-2021.pdf#page=12
[south-photo]: https://commons.wikimedia.org/wiki/File:Newcastle_Castle_Bridgend.jpg
[south-survey]: https://medievalheritage.eu/en/main-page/heritage/wales/bridgend-newcastle-castle/
[portal-close]: https://commons.wikimedia.org/wiki/File:Romanesque_gateway_to_Bridgend_Castle_-_geograph.org.uk_-_7823273.jpg
[interior-photo]: https://commons.wikimedia.org/wiki/File:Newcastle_Castle,_Bridgend,_Interior_of_south_wall,_Portal_with_mural_towers,_St_Illtyd_Church_behind.JPG
[west-tower-photo]: https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-west-tower.html
[west-curtain-photo]: https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-west-wall.html
[east-curtain-photo]: https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-east-wall.html
[east-foundations-photo]: https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-southeast-foundations.html
[cadw-map]: https://datamap.gov.wales/layers/inspire-wg:Cadw_SAM/metadata_detail
[lidar]: https://datamap.gov.wales/maps/lidar-data-download/
[lidar-meta]: https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023/metadata_detail
[tile-query]: https://datamap.gov.wales/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=geonode%3Awelsh_government_lidar_tile_catalogue_2020_2023&outputFormat=application%2Fjson&srsName=EPSG%3A27700&count=5&BBOX=290220%2C180074%2C290228%2C180082%2CEPSG%3A27700
[dtm]: https://dmwproductionblob.blob.core.windows.net/lidar-zips/2020-22/dtm/wg_del_21_290180_20220113dtm.tif
[dsm]: https://dmwproductionblob.blob.core.windows.net/lidar-zips/2020-22/dsm/wg_del_21_290180_20220113dsm.tif
[ogl]: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
