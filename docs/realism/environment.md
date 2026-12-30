# Reviewing the buildings and landscape

The reference for this pass is `78c7f66`. Compare each change against the
same view of that revision. Repeat the reference at the end of a session.
Use the [review brief](brief.md) for new pilots.

## Visual targets

* [Warhorse on building a believable Bohemia](https://news.xbox.com/en-us/2025/02/04/building-an-authentic-bohemia-in-kingdom-come-deliverance-2/)
  provides the architectural benchmark. From the opposite bank, check
  whether the roof pitches and the outline of each tower remain legible.
  At the gate, look for changes in stone size, surface finish and wear
  between the surround and the rubble beside it.
* [Guerrilla on ground cover in Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn)
  informs the placement checks. Look for irregular groups, rooted stems,
  openings along worn paths and a clear line of sight through a gate.
  Check where a group ends as well as where it is thickest.
* [Guerrilla on the skies of Horizon Forbidden West](https://www.guerrilla-games.com/read/nubis-evolved)
  informs the lighting review. Compare the separation of wooded slopes
  in the valley, illuminated and sheltered water, and the falloff of
  contrast towards the horizon. Check the same view facing away from
  the sun and under cloud.

These are visual references. The project uses its existing terrain,
photographic textures, lighting charts and authored plans. This pass
adds procedural surfaces and planting. It imports no game artwork,
new photographs or external models. See [rights](../rights.md) and the
[existing texture register](../../castles/ogmore/threejs/assets/credits.json).

## Evidence and limits

Use the individual records for the appearance and location of the ruins.
[Cadw at Chepstow](https://cadw.gov.wales/visit/places-to-visit/chepstow-castle)
and [the Chepstow evidence](../../castles/chepstow/evidence/README.md)
establish the setting above the Wye. The rock shading suggests weathered
beds. The cracks and thicknesses are illustrative. The two grades of
woodland are seeded scenery. Modern terrain cannot locate medieval trees.

For [Harlech](../../castles/harlech/evidence/README.md), see the entry
on the ditch crossing, the Cadw plan and Ashbee pp. 195–97. The model
already has two movable decks. A short patch of graded earth closes a
rendering gap under the outer board. The patch derives from the existing
road and deck in the model. Its dimensions are not survey measurements.
Check [Pennard](../../castles/pennard/evidence/README.md) and
[Castell y Bere](../../castles/castell-y-bere/evidence/README.md) separately
when comparing their lifting sections. The road ends follow each site's
existing path data.

Keep the [Skenfrith](../../castles/skenfrith/evidence/README.md) ditch
fill and its vegetation in the present-day view. At
[White Castle](../../castles/white-castle/evidence/README.md), distinguish
the dry outer crossing from the wet inner one. Shade near a wall, foam
on an exposed shore, moisture on a path and moss below a sill are
illustrative effects. They do not establish past water levels, weather
or the surviving condition of a masonry course.

For [Kenfig](../../castles/kenfig/evidence/README.md), see the town
perimeter in GM042 and the discussion of buried soils in the Wessex
evaluation, §7.6. The distribution of exposed sand, damp grit and
individual grass stands is an artistic interpretation. In particular,
the pools follow the model's existing water level and ditch profiles.
The vegetation gives no evidence for a particular species or water
level at the end of the 13th century.

See the listing and plan in [Laugharne's evidence](../../castles/laugharne/evidence/README.md)
for the three-storey bay over the gate and the hall oriel. Compare the
south photograph and chapel entry for [Kidwelly](../../castles/kidwelly/evidence/README.md).
The model represents those openings in relief. The choice of glass,
lead pattern and uneven reflections is conjectural. At
[Denbigh](../../castles/denbigh/evidence/README.md), Hemp pp. 91–92
describes the chequerwork above the panels. The colour and continuation
of the pattern below them are artistic choices.

At Kidwelly, [Cadw CM002](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2750)
describes the bank, ditch and two projecting towers of the Great
Gatehouse. Two segments of the model's ditch overlap west of the
bridge, leaving ground below the foot of the western drum and its
neighbour. A local slope closes this gap in both eras. Its section
is illustrative. Check the bridge clearance from down in the ditch.

On the steeper ground below [Dinefwr](../../castles/dinefwr/evidence/README.md)
(CM029) and [Carreg Cennen](../../castles/carreg-cennen/evidence/README.md)
(CM001), follow the same joint beneath the northern drum and rectangular
projection at Dinefwr and the outer ward turret at Carreg Cennen. The
continuation of the slope beneath each tower is inferred. The measured
terrain grids remain unchanged.

[Cadw's listing for Montgomery](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=7947)
identifies a ridge of igneous greenstone. See the [plan and well tower
evidence](../../castles/montgomery/evidence/README.md) for the position of
the tower on its western edge. The crag follows the three stepped ledges
and five smaller blocks already in the model. Its joints, surface colour
and patches of turf are illustrative. At **Water from the rock**, check
the silhouette against the turf and look for straight edges showing
through the face. The well shaft itself remains outside the model.

At **Between the banks**, [Cadw's schedule](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=1976&lang=en)
describes the banks beside the approach and a narrowing at the rock
boss. Compare the verge beneath the palisades with the higher ground by
the ditch. The earthen shoulders follow the original model's steps. Their
section, the extent of the grass and the meeting of the last stakes with
the rock are conjectural. Both wheel tracks should reach the crossing.

In the present-day cut, check the site of the kitchens on
[Cadw's Skenfrith plan](https://www.peoplescollection.wales/items/575302),
the lost halls at [Rhuddlan](../../castles/rhuddlan/evidence/README.md)
and the outer enclosure at [White Castle](../../castles/white-castle/evidence/README.md).
The flat pads that support the model's timber floors disappear with
their buildings. At the latter two sites, turf softens the ends of paths
to conjectural doorways. The resulting grass cover is illustrative.

Light on a small unmapped wall panel can come from the edge of an
adjacent mapped one. Check in both Morning and Overcast that an isolated
bright patch disappears without obscuring the sunlight through an
opening. The approximation cannot reconstruct a sharp shadow boundary
inside a panel that has no lighting samples of its own.

## Matched views

Hold the tour still with reduced motion and use the same stop, era,
lighting preset, crop and drawing buffer on each side. Start with
Afternoon and repeat under Overcast. In Morning, confirm that woodland
shadows change direction with the sun. Compare a slow turn and then
return to the initial view to check the stability of small edges.

| View | Detail to compare | Reject if |
| --- | --- | --- |
| Chepstow, River and Ridge | River cliff, tower silhouettes, valleys and far bank | Regular stripes cross the entire cliff or a bright seam appears at the horizon |
| Raglan, entrance and Palace | Gate reflection in the wet tracks, moat beside the tower and woodland | A reflection follows the reading panel or a shadow floats over a slope |
| Criccieth, entrance and Montgomery, Between the banks | Dark wet silt at the edge of the pools and a change of reflected sky from Morning to Overcast | The far end of a rut breaks into glittering dots, a flat white band covers the mud or water crosses the verge |
| Harlech, entrance, Bridge and Crag | First board, pier, exposed rock and curtain wall | The road projects above the planks or the lifting end digs into the path |
| Tenby, Headland and Lookout | Surf around the stacks, shadow on the summit and the path to the doors | A continuous bright outline traces the coast or a grid covers the summit |
| Rhuddlan, River | Reflection in the open channel and near the bank | The channel appears uniformly lit or bank shade crosses open water |
| Kenfig, entrance, Over the ditch, The castle enclosure and Across the town ditch | Thin wet margin, groups of grass, worn sand on the slopes | A black outline encloses the pools, stems float or the crossing is overgrown |
| Harlech and Pennard, approach | Joints between planks with the bridge up and down | Solid dark dashes cross the boards or the moving deck fails to return flush |
| Stone stairs and landings | Worn upper faces, darker risers and lighter leading edges | A pale strip extends onto a riser, sill or adjacent wall |
| Laugharne, gate and estuary, and Kidwelly, south gate and chapel | Sky reflection across the leaded panes from below and to one side | Slate courses cover the opening, lead shifts between tiers of the arch or glass remains in the modern view |
| Flint, outer drum | Stone courses above and below the slits | Straight dark bands run around the shell, or the sill loses its edge |
| Coity, portal | Gate dressings in raking and diffuse light | The red stone loses its colour or the original opening changes |
| Newcastle, west and bluff | Rubble, plinth and planted base | A band repeats up the wall or growth penetrates the batter |
| Ogmore, outer house and floodplain | Foot of walls, doorway wear, stray bright edge pixels | Door marks remain with the house hidden or the masonry sparkles during a turn |

Desktop comparisons of the shared tours use 1152 × 720. Touch
emulation uses 390 × 844. Both use a device pixel ratio of one.
Test the lightweight viewer separately with `lite=1`. It omits the
additional woodland and screen reflections. The fixed cameras in the
three independent renderers use their own canvas dimensions.

## Repeating the checks

Use Node 24 from the project root. After `npm run setup`, run
`npm run check` and `npm run build`. The latter stages the site locally.
For a focused comparison use the following checks as appropriate.

```sh
node scripts/wards/cloud-light-test.mjs
node scripts/wards/clouds-test.mjs
node scripts/wards/water-test.mjs
node scripts/wards/ground-relief-test.mjs
node scripts/wards/landing-test.mjs
node scripts/wards/tenby-test.mjs
node scripts/wards/banks-test.mjs
node scripts/wards/meadow-test.mjs
node scripts/wards/root-light-test.mjs
node scripts/wards/scrub-test.mjs
node scripts/wards/wind-test.mjs
node scripts/wards/stone-test.mjs
node scripts/wards/stone-contact-test.mjs
node scripts/wards/supported-edges-test.mjs
node scripts/wards/timber-test.mjs
node scripts/wards/edge-map-test.mjs
node scripts/wards/roofs-test.mjs
node castles/coity/threejs/tools/relief-test.mjs
node castles/ogmore/threejs/tools/puddle-projection-test.mjs
node castles/ogmore/threejs/tools/bark-test.mjs
```

The projection test checks the relationship between the camera and
the depth image. A reflection can only show surfaces present in that
image. A missing surface falls back to sky light. The tree shadow test
uses a soft crown on the terrain grid. Fine leaf shadows and shadows on
distant cliff overhangs remain approximate.

AI agents implemented the changes, inspected rendered comparisons and
ran the automated checks. A human should verify the visual choices,
historical interpretation, rights, motion and performance on physical
devices before publication.
