# Horses, tack and transport

These animals and their equipment are speculative reconstructions of everyday activity. A horse at a particular gate, luggage on the bench of a covered wagon, cargo contents, a coloured saddlecloth or a workshop beside a stall are artistic decisions. None identifies a specific owner, coat of arms, breed, journey or historical event.

## Historical context

- [The Size of a (War)Horse, University of Exeter Warhorse Project](https://medievalwarhorse.exeter.ac.uk/2022/07/09/the-size-of-a-warhorse/) discusses the modest stature of medieval horses. The model uses a compact frame with its shoulder about 1.46 m high. The pack and stall variants can be smaller. These are modelling dimensions.
- [Reading Museum Service, Coaching Inn, H198/A, p. 1](https://collections.readingmuseum.org.uk/pdfs/H198A.pdf#page=1) compares a fourteenth-century farm wagon with an aristocratic covered vehicle. Passenger travel in these vehicles was unusual. The single horse, axle spacing, harness, loading, trim and fabric canopy are illustrative. Treat earlier scenes with particular caution.
- [Carreg Cennen, outer gate](../../castles/carreg-cennen/evidence/README.md) distinguishes the possible uses of the enclosure from the imagined packhorse. At [Dinefwr](../../castles/dinefwr/evidence/README.md) the long range has a conjectural use. [Candleston](../../castles/candleston/evidence/README.md) records later stabling outside the pictured phase. A visiting pack animal need not imply that the later building already existed.

## Art direction and rights

[Paweł Kurowski's horse equipment](https://pfpictor.artstation.com/projects/mAL8KE) and [horse market](https://pfpictor.artstation.com/projects/K3vB59) for *Kingdom Come: Deliverance II* guided the review of coat variation, equipment and the silhouette of carts in a working yard. [Tobias Kleanthous's GDC 2021 talk on horses in Red Dead Redemption II](https://media.gdcvault.com/GDC%2B2021/making_horses_gdc2021.pdf) supplied benchmarks for gait, rider synchronisation and variation between animals. The talk's sections 3, 4 and 7 are particularly relevant. These are visual and technical references only. The source contains no game code, artwork, models or recordings from either title.

Codex assisted the modelling, materials, motion, tests and review. All horse, cargo, harness and vehicle geometry, fibres and animation here are generated in Three.js. The approach extends Ogmore's [flock profiles](../../castles/ogmore/threejs/src/flock.js), [procedural fibres](../../castles/ogmore/threejs/src/fleece.js) and [skinned batching](../../castles/ogmore/threejs/src/stand-ins.js). It reuses the project's Three.js installation and notices. No additional files need fetching at runtime. Eligible project code and model designs follow the existing [code](../../LICENSE) and [content](../../LICENSE-CONTENT.md) licences. Rider and other resident assets retain their existing credits.

## What each household is carrying

The `site` option selects a load in [stud-loads.js](stud-loads.js). The choices follow the [cast](cast.mjs), [working scenes](work.mjs), [trades](craft.mjs) and [household encounters](portraits.mjs). They are imagined details of those stories. These scripts supply no historical evidence for the goods, the journeys or the colours.

| Transport | Visible details |
| --- | --- |
| Pack animals | At Candleston a linen case balances an empty basket. Dolwyddelan has bread and room for another load. At Dinefwr the traveller carries rolls and bread. Carreg Cennen pairs iron fittings with grain, Dolforwyn with a chest. |
| Market panniers | Cilgerran has fish hampers, Montgomery apples, Newcastle onions and leeks, Pennard straw-packed pots, Swansea wool and a pitcher. The pitcher uses the [workshop's jug profile](trade-workshop.js). |
| Two-wheeled carts | Coity has produce and sacks, Flint pottery and casks, Kenfig a partly unloaded cart and a pair of jugs. Ogmore's rolls lie high above a chest alongside provisions. Rhuddlan carries ironwork and timber. At Skenfrith the fish basket rides behind grain sacks. Tenby has bread, casks and a coil of rope on each side. |
| Covered wagons | Chepstow has a trunk and blue trim, Denbigh bread and roundels, Kidwelly linen and a gold canopy, Laugharne apples and green curtains, Raglan dyed rolls and burgundy panels. The curtains part behind a seated guest. The high side opening lets the guest see the street. |

All loads share the original horse skin and vehicle frame. The site selection leaves the gait and animation seed unchanged. Omitting `site` keeps the generic equipment for stand-alone use.

## Working with the packhorse

[The pannier fittings](stud-packs.js) illustrate small incidents along the way. They hang on the outer slat between the straps. Walk around the animal to see the outside of its load. The close view at the head favours the handler and bridle.

| Site | Detail on the pack |
| --- | --- |
| Candleston | Three cut linen ties hang through the slats. |
| Carreg Cennen | A worn horseshoe hangs from two cords on a leather flap. |
| Cilgerran | A shuttle wound with twine rests against a piece of net. |
| Dinefwr | A spoon and narrow case sit under a patched strap. |
| Dolforwyn | The broken faces of a hasp catch the light above an empty staple. |
| Dolwyddelan | A pierced wicker lid hangs open beneath the bread. |
| Montgomery | One apple has slipped from the near basket into the sling below. |
| Newcastle | A split wooden clip holds herbs for the cook. |
| Pennard | Two stitches hold torn padding together around loose straw. |
| Swansea | Matching cuts on a split tally line up if the lower half slides back up. |

The six pack grooms hold the lead in their left hands. When the horse turns towards a groom, the right hand follows its cheek piece. The pilgrim at Cilgerran, archer at Dolforwyn and porters at Dinefwr and Pennard stay with their own belongings. The figures and their possessions are imagined. For example, the [oven at Dolwyddelan](../../castles/dolwyddelan/evidence/README.md) is of uncertain date, and the [west entrance at Dolforwyn](../../castles/dolforwyn/evidence/README.md) supplies the setting for the packhorse. Neither record establishes a particular cargo.

Update the animal first. The unbound function `cheek(out,up,normal)` returns `out` at the centre of the stroke in the yard, in metres. The two optional vectors receive unit directions along the strap and away from the cheek. It uses the current pose directly, before the next renderer traversal, and returns `null` outside a pack with a negative lead side. The stall function `feeding()` gives the current neck dip from zero to one. It returns zero away from the stall. After posing the groom, pass the left palm in yard coordinates to `hold`. The loose loop pays out as the bit moves away. This is an approximation of the hanging line.

Run `node scripts/living/stud-care-test.mjs` with Node 24. It checks the callback frame, independent feeding phases, contact with the lower slat, geometry bounds and both triangle budgets. It also samples the working end of the lead, its attachment to the halter and hand, foot placement and the palm's approach to the cheek in the six scenes. Use the actual viewer to inspect the fingers, cloth and fittings under different lighting and at both camera distances.

## In the saddle

Eleven riders pause beside someone in the yard. Eleven others exercise their horses on a circuit. Coity, Flint, Harlech, Llanblethian, Rhuddlan and White Castle have both. These are imagined encounters. The [saddlecloth and fittings](trappings.js) follow the animal's surface. A signed turn selects the exercise horse's equipment and indicates the inside of its bend. The stationary horses can carry a breast strap fitted to the moving sections of their own neck and shoulders. The designs are decorative and carry no claim to heraldry.

The [riding reins](ridden-tack.js) meet the back of each bit ring with a folded leather end and a stud. The two sides follow the throat and neck, pass through the rider's gloves and join ahead of the pommel. When the horse reaches forward the wrists follow and the fold beneath the hands shortens. The inside hand checks the turn slightly. The stirrups follow the outward angle of the toes, with the iron beneath the ball of the boot. All of this equipment shares the horse mesh.

Update the horse before the rider. For `mode:'mount'`, `grip(side,out)` writes a palm target to a supplied Three.js vector in metres relative to the saddle. Use −1 for the left hand and +1 for the right. The callback can be passed directly to the person rig. It reads the current pose, so pausing or seeking requires no simulation steps. The curve approximates a hanging length of leather. Its total length can change slightly. The separate line from a groom's hand to the bit remains independent.

Run `node scripts/living/ridden-tack-test.mjs` with Node 24. It checks triangle contact between reins and rings and the stirrup assembly in the bind pose, then follows the skinned reins, grips and hands on both detail settings over the stationary meetings and circuits. It also checks the change in length, sampled lateral room around the neck and a jump back to the original time. The neck samples exclude the mane and head. Run `node scripts/living/saddle-test.mjs` to check the camera, glove and helmet margins. For a visual review, look at Flint's meeting, Ogmore's reins in profile and Harlech's saddle view. Check the leather against both the lit and shaded coat.

## Passenger benches

[The interior](wagon-interior.js) includes supports, a backrest, stitched upholstery and contact shading for the guest and two sets of belongings. The five covered wagons already had a load on one bench. Chepstow, Denbigh and Kidwelly now seat a passenger facing backwards on the front bench. Laugharne and Raglan seat one facing forwards at the rear. These journeys and seating plans are invented. The fabrics and fittings carry no heraldic or historical attribution.

[The bench position](wagon-seat.mjs) and direction set a local origin on the cushion. The guest and belongings attach to the same rigid frame as the coachwork. The frame and cabin camera use the same samples of ground height at the wheels. The local +Z axis of the bench points out over the guest's knees. Its top is 0.3965 m above the deck in model units.

Run `node scripts/living/wagon-seat-test.mjs` with Node 24 to check both detail levels. It probes the assembled skinned geometry, guest and parcel space, floor and cushion contact, overhead clearance, frame tilt on sloping ground, and sightlines from inside the wagon and from the five street approaches on level ground. The test uses clearance boxes for the guest and parcels. For review, check the actual animated hands, clothes, belongings and eye line in each scene.

## Feeding at the rails

At Carreg Cennen, Coity, Dinefwr, Kidwelly, Ogmore, Rhuddlan and White Castle the [stall](trade-yard.js) already has hay on the horse's left. The two indoor stalls and one outdoor stall at Dinefwr share this layout. The second indoor groom stands on the opposite side from the first. The ring, the feeding routine and the division of labour remain illustrative.

[stud-feed.js](stud-feed.js) uses the idle horse with a site and a groom's lead. Each animal takes a few seconds to reach over the crib, crop hay and chew. Its ears turn first. A few stems follow the lower lip as it lifts its head. The pitch adjusts for the height of the pony. A loop in the groom's hand shortens as the halter draws the rope through an iron eye. This approximates the slack in the line without a rope simulation. The hay in the crib stays in place.

All extra geometry is part of the existing horse draw. There is no independent clock. Freezing the viewer time fixes the pose, including the lip, stems and lead. The mounted and draught animals keep their original bridles and movement.

Run `node scripts/living/stud-feed-test.mjs` with Node 24. It builds the nine stalls through the viewer's placement code in both detail modes, using the local distance costume and a gentle test slope outside the level stalls. It checks the palm, halter, planted feet, muzzle, hay contact and lead against samples of the skinned horse and the stall dimensions. These checks do not cover every point on the skin or the surrounding buildings. For visual review, compare Dinefwr's first stall at 0, 6.7 and 10 seconds, then check the opposite lead at 3 seconds. Inspect the actual castle walls, the groom and the whole stall in both orientations.

## Looking closely at the horses

At Kidwelly, compare the pale patches on the grey's hindquarters with
the short hairs above its nose. Watch the head turn. The pattern should
move with the animal and remain visible under the lighter rendering
setting. At Dinefwr the second horse catches light along its shoulder
inside the stable. Try the horse on the terrace too. The stall doors and
the sky give it a different light.

At Dolwyddelan look down the forehead as the groom raises a hand.
The forelock emerges below the browband and the strap follows the
curve of the cheek to the bit. At Kenfig look for the reflection on the
dark neck behind the draught collar. At Raglan follow both reins up
to the rider's hands. These views test the same model under very
different loads. None establishes the appearance of a particular
historical animal.

[The coat](stud-coat.js) uses one locally generated 256 × 256 tile of
pigment, guard hairs, mottling and texture for the surface roughness.
Each animal samples its own patch. The front and side projections
blend over the shoulder using the resting surface normals. Sampling
before the bones move keeps the short hair still relative to the skin.
The sky reflection uses the viewer's indirect light. The horse,
headstall and metal fittings share one skinned draw.

Run `node scripts/living/coat-test.mjs` to check the seam along the
back, the direction of the fine hair, the shared tile, the two detail
settings and the separate path for other animals. The company check
compares the coat selections across both settings at all 28 castles.
Check the silhouettes in the viewers as well, particularly the contact
of the forelock with the browband and the cheek strap during a turn.

## Model and checks

- [stud.js](stud.js) builds the horse around a +Z forward axis. The origin is on the hoof plane below the seat. A saddle group carries the rider. While walking, forward distance determines both wheel travel and the four-beat gait. For a circular route, pass the signed inverse radius in `turn` to keep each planted hoof fixed as the body turns. Short strides near a stop blend into a resting stance. A ground function receives local horizontal offsets in metres and returns height relative to the origin.
- [stud-face.js](stud-face.js) shapes the eyes, eyelids, nostril rims, lips and ears. The skin at the edges blends into the neighbouring skull surface. A small painted reflection on the cornea closes with the upper lid. Its colour is an artistic approximation. The seed varies iris colour, coat warmth, markings, the fullness of the shoulder and rump, the fall of the mane and the length and curl of the tail. These visual choices imply no particular breed or sex.
- [stud-rest.js](stud-rest.js) times each animal's blinking, breathing, chewing and tail movements. A horse can prick an ear and then turn towards a groom. The lead hand remains fixed to the actor while the bridle follows the head. A mounted or harnessed animal has less freedom to reach. These timed gestures are illustrative. They do not simulate reactions to the visitor.
- [stud-mesh.js](stud-mesh.js) makes one skinned mesh per animal, including its equipment. The compact version reduces the profile and strand counts. It uses two bytes per vertex for the hair coverage and material finish and omits the separate fine normal map and UV coordinates. The full model adds one byte per vertex for hair coverage. One transparent draw covers the body, harness, vehicle, hooves and tyres. Each patch follows a grid of terrain samples. The dark centre fades as each hoof lifts, leaving a broader, softer shadow. The planted sole tilts with the nearby ground. Resting horses reuse these samples.
- [stud-tack.js](stud-tack.js) adds a bridle, double reins, stirrups, saddle, panniers, two-wheel cart or covered wagon. The girth follows the actual rib sections on each model. Its edges turn under the coat, and the saddlecloth widens behind the seat. An optional lead runs from the bit to a groom's moving hand. Pass the palm position relative to the horse's parent after updating the actor. A site stall uses the feeding rig to guide the lead over the rail.
- Run `node scripts/living/stud-test.mjs` with Node 24 after project setup. The test checks every site load against the cast, compares the rig with the generic animal and checks bounds, geometry variety and triangle budgets at both detail levels. It probes the girth from beneath the belly and checks the rear corners of the cloth in the unposed model. It also samples tail clearance during a walk, independent resting gestures, the return to walking, leg lengths and planting at a steady walk, headings and planted toes on each exercise circuit, flat-ground clearance, wheel rotation and tyre placement, stance on a sloping turn, saddle height, repeated poses, terrain patches and hand attachment after rotation and scaling. Sampled clearance measures the model only.
- Review the mounted guard at Harlech, the pack animal at Carreg Cennen, a stall at Dinefwr, the cart at Skenfrith and a covered wagon at Raglan. Compare desktop and phone framing, light and full visuals, still and moving subjects and both eras. Watch the ground at the feet and wheel rims as well as the rider's hands.

The animation is designed for a walk on gentle terrain. The [draught reins](draught.md) run through guides at the girth. A hanging fold beside each shaft pays out as the horse turns its head. The riding reins and the leads held by stable and pack grooms have moving loops. Extreme poses can intersect nearby objects. Each axle seat takes up a small change of crossfall beneath the rigid bed. Sharp changes of level or rocky ground can still leave a rim clear of the road. Dense close-ups can reveal individual locks and profile rings. A human reviewer should check the target scenes and period interpretation.
