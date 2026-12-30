# Stalls, kitchen plots and work in the yard

The household scenes are speculative illustrations. A cloth seller, the
contents of a cart or a horse at a rail cannot establish the trade or use
of a particular building. Distances in the code are staging dimensions in
metres. They do not describe archaeological measurements.

## Evidence and limits

| Place | What the record supports | Artistic choices |
| --- | --- | --- |
| Carreg Cennen | [Cadw CM001, outer ward](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3300&lang=en) suggests stabling and smithing in the outer enclosure. | The horse stall, anvil, hearth and placement of both trades. |
| Dinefwr | [Cadw CM029, east approach](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=678&lang=en) suggests several service trades in the terraced ward. [The site study](../../castles/dinefwr/evidence/README.md) explains the limitations of the account of buildings in 1282. | Which buildings housed the horses, the stall partitions, equipment and the work shown. |
| Criccieth | [Cadw CN015, southern postern](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=294&lang=en) discusses possible evidence for a kitchen. | The fish delivery, stock, net and seller. |
| Laugharne | [Cadw CM003, late sixteenth-century alterations](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3078&lang=en) records gardens under Perrot and a later formal layout. | The beds, crops, frame and gardener. The glazed cover is an imaginative addition and may be anachronistic. |
| Rhuddlan | [The outer ward](../../castles/rhuddlan/guide.md#plan) describes accounts of stables and a forge. | The two trades share an open work area beside a reconstructed range. The location, arrangement and staff are conjectural. |
| Chepstow | The [upper crossing scene](../../castles/chepstow/scene.mjs) interprets the route to the gardens and farm. | The specific plots and equipment beyond the crossing. The same caveat about glass applies here. |

All placements elsewhere are imagined too. Chepstow has a tall, open-front
greenhouse over peas, leeks and cabbages. Laugharne has a low timber
growing frame with an open sash. Both are creative additions. Neither is
documented for the place or period.

The four open plots have woven boundaries and pea trellises. Candleston
has kale and turnips beside a reel of twine. At Coity a bowl of onions
sits beside the cabbages and beets. Chepstow has a water bucket among
the leeks and a second bed under glass. At Laugharne the chard and
turnips grow beside a green jug and a separate glazed bed shelters
young plants. These planting plans, stages of growth, tools and crops
are artistic choices. They imply no evidence for a particular cultivar
or harvest at any of the castles.

The goods at each stall illustrate the conversations in
[work.mjs](work.mjs). At Kenfig a pair of green jugs share a pale
zigzag pattern. Two baskets with handles stand ready at Montgomery.
The pilgrim at Denbigh is looking at a smaller loaf. At Kidwelly the
weaver has folded the table linen, while at Laugharne only a few fish
remain on the boards. The displays, colours, stock and shelter designs
are all imagined for these scenes.

The nine fish stalls use [individual lots](trade-fish.js). At Criccieth
the small fish suggested for broth lie on striped linen. At Skenfrith
one fish sits in a pan opposite the weight. The porter at Harlech has
one fish wrapped and tied. These examples illustrate the imagined
exchanges in [craft.mjs](craft.mjs). The markings, sizes and handling
of the catch are artistic choices. They do not establish which species
were sold at any site.

### At the horse rails

The nine [rail fittings](yard-kit.js) illustrate the imagined visits in
[horse care](horse-care.mjs). Each reference below concerns the setting.
The objects, owners, journeys and use of each rail are speculative.

| Study and evidence | What the visitor sees |
| --- | --- |
| [Carreg Cennen, CM001, outer gate](../../castles/carreg-cennen/evidence/README.md#L31) suggests stabling and smithing. | Hair catches in the teeth of an iron currycomb. |
| [Coity, listing 11254, C08](../../castles/coity/evidence/README.md#L83) records a seven-bay barn. Its contents are unknown. | Some husks remain in a hanging grain scoop. |
| [Dinefwr, CM029, two working terraces](../../castles/dinefwr/evidence/README.md#L30) suggests service trades. The purposes of individual buildings remain uncertain. | One saddle pad is buckled, a second hangs loose, and a punched strap remains on the outside rail. |
| [Kidwelly, plan and listing 11876](../../castles/kidwelly/evidence/README.md#L38) place the possible great stable later than this scene. | A pair of guest browbands hang on temporary rails. |
| [Ogmore, GM184](../../castles/ogmore/evidence/README.md#L11) records the crossing. Its medieval use is uncertain. | A damp rubbing cloth and twisted wisp suggest a muddy journey. |
| [Rhuddlan, FL004, two circuits](../../castles/rhuddlan/evidence/README.md#L33) identifies workshops and stores. | A messenger leaves a capped leather case behind. |
| [White Castle, MM006, water crossing](../../castles/white-castle/evidence/README.md#L31) identifies a drawbridge. | A rider leaves a wool hood on a peg before crossing on foot. |

At Dinefwr the [report of five buildings in 1282](../../castles/dinefwr/evidence/README.md#L30)
comes from a secondary account. The stable, shutter construction, pads
and work along the aisle are imagined. The ten shutters have uneven
boards and narrow joints. [Indoor lighting](stable-light.js) approximates
the light that passes between the boards, using the viewer’s sun direction
and a regular spacing for the joints. Light from the aisle and the warm
reflection from the litter are artistic estimates. There is no extra
shadow pass. The two indoor horses share this treatment with their
grooms and fittings. The third horse stands outside in the terrace light.

Across all nine stalls, [the crib](yard-bed.js) uses the lower lip on the
horse’s moving jaw to press the hay and part the loose stalks. During a
pull the detailed version throws a few short pieces back into the rack.
Each pose starts with the same undisturbed hay, so seeking, pausing or
changing cameras cannot build up a permanent dent. Scattered litter
follows the individual triangles of its bed. The aisle beyond the rail
has a thinner scattering from the groom’s feet.

## Design and rights

Codex assisted with the mesh designs, material treatment, animation,
assembly and tests. The fittings use original Three.js geometry in the
project's existing coordinate conventions. There is no new binary media
or remote request. The full version reuses Rob Tuytel's
[Medieval Wood](https://polyhaven.com/a/medieval_wood), supplied by
[Poly Haven under CC0](https://polyhaven.com/license) and recorded in
[Ogmore's asset credits](../../castles/ogmore/threejs/assets/credits.json).
The builder remaps the existing diffuse and normal textures to individual
boards. A seeded grain and a woven texture are made in memory. The forge
adapts the camera-facing smoke technique from [Ogmore's breeze module](../../castles/ogmore/threejs/src/breeze.js).

The visual references for portable stalls and bundled produce were the
artists' descriptions of work for *Kingdom Come Deliverance II* in
[Luca Eliseo's city shops](https://skav.artstation.com/projects/JrgVkR)
and [Tomáš Svojša's buildings and props](https://svojto.artstation.com/projects/3EZkZJ).
No game files, images or geometry are included. These portfolios inform
art direction only. They provide no evidence for the Welsh sites.

The hearth and iron share a single batch with the sparks. A dark
crust over a broken bed of embers leaves the hotter edges visible.
The short flames and smoke share one transparent mesh. At full detail,
[local firelight](forge-light.js) warms the smith, the anvil and the
fittings. It falls off with distance from the coals and the iron.
The flash on impact follows the same clock as the hammer and sparks.
There are no additional scene lights or shadow passes.

The [bedding and manger](yard-bed.js) share one small texture generated
in memory. Cut straw builds up against the rails and lies flat under
the horse's feet. The manger follows the slope of the spindles. Water
in the pail has a dark wet edge and fixed arcs of reflected light.
The lighter version keeps these shapes with fewer stems and folds.

## Reviewing the scenes

Run `node scripts/living/trade-test.mjs` from the project root after setup.
The checks cover both rendering modes, mesh indices, finite attributes,
seeded replay, sample floor offsets, space for the horse and seller, and
spark timing. The cloth and leaves move only with the supplied scene
clock. The smith hits the work at 1, 2.25 and 3.5 seconds of a seven-second
cycle. The lighter version keeps the main silhouettes and omits small
moving effects.

For each of the 35 stalls, the test builds the display in both modes
using its site seed. It checks that the seller has room behind the
counter and that a ray down through the point shared by the two
speakers touches stock within 25 mm of the intended height. It also
checks that each display fits into four draws, including the shadows
under the furniture.

Run `node scripts/living/yard-test.mjs` to check all nine stable layouts
at both detail levels. The test checks accessory placement, the hay
and water heights, room for shadows under the hooves and four draws
per stall. It also samples the distance from the horse, lead and
groom's distance mesh to the fittings over 24 poses. Another 241 poses
per case cover compression, release, the limits of the scattered stems,
repeatable playback and the moving contact shadow in the indoor stalls. Run
`node scripts/living/stud-feed-test.mjs` to check the moving horse
and lead against the rails. Inspect both sides of the aisle at Dinefwr.
Watch the horse reach into the manger and check that the groom's hand
rests on the timber clear of each buckle.

Run `node scripts/living/fish-test.mjs` to check each fish display in
both modes. This tests the spacing of the fish and their wrappings,
their contact with the slats or lining, and the geometry budget. A
level-ground camera approximates the wide illustrations to check that
the hanging fish keep their heads in view. Check the actual crop on
sloping ground and inspect the scale pans and baskets separately.

The same test builds the six planted plots with their site seeds in
both modes. It checks the bounds of the crop meshes and tests the tool
paths against triangles in two poses. Downward rays check that the blade
can reach soil at the expected height. Review the gardener in motion
to judge the grip and the distance to the edge of the bed.

Run `node scripts/living/clearance-test.mjs` for the 25 shared viewers.
Append one or more site IDs to check a smaller area. This builds the
architectural triangles and both terrain profiles locally. It samples
the new paths at intervals of up to 14 cm, compares oriented boxes for
travellers and work areas with other occupants and walls, and checks
the central sightlines for the new viewpoints. It checks the original
walker, provisions and practice cameras with the same visibility rules
as the viewer. The original stop and transition checks compare both
terrain profiles with the new performers and equipment. The indoor
stall test also checks that the upper boards
clear the speculative shutters and the central doorway remains open.
The tests approximate body and prop sizes. They cannot catch every turn,
moving hand, sword, cloth fold or obstruction at the edge of a frame.

Compare the market at Kenfig, the anvil at Llanblethian, the growing
frame at Laugharne and the stalls at Dinefwr. Inspect the counter and
vendor's hands from both sides, the horse's muzzle at the front of the
stall, the contacts on sloping ground and the view after returning to the
ruins. Check a narrow phone view, keyboard navigation and reduced motion.
An isolated mesh test cannot verify those interactions or establish
historical accuracy. Human review is still required.
