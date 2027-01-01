# People at work

## Reading the scene

The people, activities, colours, clothes and equipment are **speculative**.
Each site casts its own companies in [cast.mjs](cast.mjs) and chooses
routes in [errands.mjs](errands.mjs). A drawing of a market or an armed
escort cannot establish that the depicted individuals, occupations or
journeys were present at that location. The geometric embroidery and
surcoat devices are invented. They carry no family attribution.

The belted surcoat, mail hood, leggings and distinction between a war hat
and an enclosed helm draw on Dirk H. Breiding's account of earlier
European equipment in [Fashion in European Armor, 1000–1300](https://www.metmuseum.org/essays/fashion-in-european-armor-1000-1300),
particularly the paragraph on the mail shirt and outer tunic.
[London Museum's wool cap, object 5011](https://www.londonmuseum.org.uk/collections/v/object-440380/cap/)
is a later, sixteenth-century comparison for heavy knitted wool and a
turned brim. These general comparisons do not document any castle's
household. The shared costume library spans different dates and regions.
A period-specific dress review remains necessary.

## Design and reuse

The public description of [SkillBay's Through the Slits](https://skillbay.dev/skills/medieval-knight-pov-battle)
and the [Ogmore household study](../../castles/ogmore/threejs/Household-detail.md)
provided reference points for faces, cloth motion and steel in close views.
Warhorse's [GDC presentation on the character system in Kingdom Come Deliverance II](https://www.gdcvault.com/play/1035519/Dressed-to-Quest-Achieving-Dynamic)
informed the use of material classes, costume layers and levels of detail.
No code, scenes or game assets from these external examples are included.

Codex assisted with the character designs, geometry, shader, pose
controls and tests. The new equipment and clothes are generated in
Three.js. The actor uses the project's existing browser-side
[portrait materials](../../castles/ogmore/threejs/src/resident-materials.js),
[expression curves](../../castles/ogmore/threejs/src/expression.mjs),
[cloth response](../../castles/ogmore/threejs/src/drape.mjs),
[hinge solver](../../castles/ogmore/threejs/src/joints.js) and
[garrison equipment](../../castles/ogmore/threejs/src/equipment.js).
No modelling application, external service or extra model download is
needed to author a new cast.

The close actors reuse the four local Ogmore GLBs. These contain the fitted
Microsoft Rocketbox faces and maps, with GNM displacement profiles on
the watchman. Each new actor has its own fitted head geometry, material
and expression weights. The jaw, cheek and nose adjustments, proportions,
hair, clothing cuts, dyes and movement timing derive from the local
casting seed. [Face fitting](face-detail.js) varies the chin, lip width,
nose bridge, cheeks, brow arch and eye spacing together. It shifts
each eye and its lids as a unit and fades the fit out beneath the
headdress. Small differences in the two sides of the smile and brow
lift accompany individual resting expressions. The speaker's lip line
comes from the source mesh before fitting.

Eye colours use the motion of the original eye spheres. The two sets
of 73 vertices move more than 0.8 mm in the left glance in these four
sources. The upper lids move much less, so they keep a matte finish
when closed. If a source changes, verify this threshold before reuse.
The painted fringe on the carrier follows the colour of the fitted hair.
Some faces have a dusting of freckles across the cheeks and nose. These
details use the existing face material, with no extra meshes or maps.

The same seed chooses a colour for the wool facing and another for the
cap. A scribe might have an undyed linen coif tied beneath the chin or
a narrow felt cap. The coif curves around the temples and follows the
forehead of each portrait base and the compact head. Its edging and
ties move with the head. Archers may wear a turned brim, or carry a hood down
their back. A courtier may wear a fine band over longer hair. The hair
fits under the crown, with shorter cuts and curls among the workers.
[Six more headdresses](headwear.js) fit the Ogmore carrier. Two arrange
plaits around the head, one with a mantle. The other four use a longer
pinned veil, a plain tied kerchief, a linen cap or a narrow fillet over
a coil of hair. These invented styles share the costume draw and use
the existing dressing shader.

[Working clothes](people-collar.js) use six invented cuts. A facing
follows the tunic opening. Other outfits have a laced insert, a pinned
kerchief, a leather strap with a buckle, a folded hood or a short mantle.
The strap and facing follow the actual triangular panels of the tunic,
including the coarser folds in the compact model. Merchants and
fishmongers keep their shoulders free to reach across the counter.
The short cloaks have a centred or offset fastening. These details share
the costume mesh and require no further maps.

Ogmore's beard shader follows the fitted face as the jaw moves. Six
cuts vary the cheek line, breadth of the beard and moustache coverage,
with individual amounts of stubble and grey. The [compact face](face-compact.js)
uses the same individual measurements for the shape of the chin, cheeks,
nose, eye spacing and lip line. These clothes and colours are artistic
choices. Related faces may still be recognisable, particularly where
multiple workers use the single female source. The walkers retarget the
existing CMU motion curves. Preserve the
[household credits and licences](../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt)
and [Three.js licence](../../castles/ogmore/threejs/THREE-LICENSE.txt) with
the distribution.

## Animation and review

The actor faces local +Z, with Y up and dimensions in metres. A rider's
origin lies on the saddle and a passenger's on the cushion. Other
origins lie at the ground. Pass scene
seconds to `update(t, near, route)`. The host controls visibility, pause
and camera range. Close portraits load on demand. A compact costume
with an integral head remains visible during loading, on failure and
in lightweight mode. The detailed outfit and tools use one skinned
draw, with a separate face and a contact shadow for standing figures.

In the lightweight viewer, try the portrait at Raglan and turn motion
on. Watch for the blink, the glance towards the other speaker and the
movement of the lower lip. The [compact fitting](complexion.md#lightweight-viewer)
keeps the face and clothing in the same draw. At Kenfig compare the
archer’s grip on the staff with the cook’s hand on the spoon. In the
Raglan carriage look at the guest’s fingers resting across the lap.

For a stationary actor `ground(x,z)` gives the height relative to the
actor's origin in local metres. Both boots are fitted to the grade from
55 samples shared between the close and compact costumes. The body
shadow and tighter heel and toe shadows [share one draw](people-contact.js).
Walkers reuse the grade under each foot. The shadow turns with the sole
and lightens as the foot lifts. The fit assumes a continuous surface
underfoot and does not model stair edges.

For a walker set `walking: true` and provide the length and distance of
the current straight section in metres, speed in metres per second, a
ground-height offset function in local coordinates and a signed
half-turn angle in radians. The stride is measured in distance and the
feet alternate while turning. Moving riders use distance and speed to
counter the saddle roll. The hand coordinates follow the same rein and
lead attachment points as the horse.

The eleven mounted meetings and eleven exercise circuits cast separate
riders across sixteen castles. Six castles have both. The [mounted
cast](rider-motion.js) selects a head covering, shoulder cut, colours
and an acting cue by site and task. The [riding clothes](rider-clothes.js)
reuse the Watchman portrait, Ogmore great helm, mail and leather shaders.
Open head coverings expose the existing face in portrait mode and a
shaped face in the compact mesh. The split surcoat rises over the front
and back of the saddle. The coat colours, embroidery, fittings, duties
and exchanges are artistic choices without heraldic attribution.

At a meeting both actors get the same scene time. `rider.id` identifies
the site and `rider.role` identifies the person on foot. That person
gets `attendant: true` and looks up while the rider turns and listens.
On a circuit set `rider.patrol` and supply the signed curvature as
`rider.turn`. The rider may follow an optional `route.attention` target
with relative turn and downward pitch in radians and a weight between
zero and one. Update the animal first. The horse's `grip(side,out)`
callback supplies each moving hand position in metres relative to the
saddle, with −1 on the left. The wrist rotates around this point.

At the nine stalls and ten packhorses, the host updates the horse
before its [attendant](handler-motion.js). The `handler` option gives
the actor's position and yaw in the yard. At a rail, `feeding()` returns
the depth of the horse's dip from zero to one. The groom lifts the coil
and braces a hand on the timber as the animal feeds. At six packhorses,
`cheek(out,up,normal)` gives a point beside the cheek strap, an upward
direction along it and an outward direction from the horse. The hand
turns to follow the strap as the horse comes into reach. The wrist
distance determines when to draw back. After posing the groom, pass
the left palm to the horse's `hold` function to place the loose end.

At the four other packhorses the pilgrim signals with his staff planted
at Cilgerran, the archer examines a broken hasp at Dolforwyn and two
porters support their loads with both palms. The loaf at Dinefwr, jug
at Pennard and other [hand props](handler-props.js) are generated in
the existing costume mesh. The tasks and contents of each load are
illustrative. No goods change hands or disappear from the baskets.

Up close, each [cloth panel](cloth.js) checks its folds against
[other parts of the same cut](cloth-contact.js). The solver uses the
previous pose to keep the two sides apart. Tight fits against a body
or prop take priority. Separate garments can still intersect.
[Fitted sleeves](sleeve-cloth.js) keep both ends sewn down. Between
those seams, rings turn around the elbow and the fabric settles
against the upper arm and forearm. Mail and distant sleeves follow the
rig. The [Ogmore residents](../../castles/ogmore/threejs/src/resident-sleeves.js)
use the same sleeve solver on their existing skinned meshes.

The five [passengers](passenger-motion.mjs) take the carriage's second
casting seed and `seat.site`. Their [seated clothes](people-passenger.js)
follow the bent knees, flatten over the bench and fall just ahead of the
edge. Both soles stay on the deck. Up close, the [fabric over the
lap](seated-cloth.js) hangs from the belt, settles under gravity and
responds to pressure from the hands. The knees, boots and cushion support
the cloth. The edging moves with the hem. Distant garments keep the
fitted pose. The hands hold the seal and folded letter at Chepstow,
the clerk's roll at Denbigh and the apple at Laugharne. The Kidwelly traveller opens her
hand to greet someone. A guest at Raglan wears an embroidered coat, a
ring and a jewelled clasp. All five visits and their belongings are
imagined. No identification of a traveller or seal is intended.

`company.js` gives each pair the same scene time and a shared offset
in seconds. Its `partner` option gives the other actor's local X and Z
offsets, their eye height above the current actor's ground (`dy`), the
shared `beat`, speaking `side` (1 or −1), the other role (`mate`) and
whether the pair are at a counter (`wares`). `eyeLevel(role,seed)`
uses the fitted model's neutral height. Each pair takes turns to gesture
and listen. A glance leads a head turn, and a buyer follows the seller's
gaze to the goods. The scribe looks back to the scroll. These are silent,
invented exchanges. At portrait distance the eight existing facial
controls are supplemented with a small jaw motion fitted to each of the
four lip lines. This suggests speech without attributing words or
dialogue to anyone. The movement is independent of tour narration.

At a market, `partner.market` adds the site, stall kind and the featured
stock position in the actor's local frame (`subject`, in metres). The
seller lifts a small loaf, a piece of fruit or a bowl. The weaver measures
from a bobbin and the fishmonger indicates the catch. The samples stay
in hand throughout. No objects are taken from the counter. The customer
looks down at the same stock and hesitates before a second offer. A
porter hitches up the load instead of letting go. The stallholders'
linen colours, gestures, hand shapes and samples are artistic choices,
generated with the existing costume tools and cast seeds.

At the forge, `forgeDy` gives the anvil base height relative to the
smith's feet. The tongs hold the cooler end of the bar from both sides,
leaving the hot centre clear for the hammer. The height correction moves
both tools while the boots remain planted.

At the ten [workshops](guilds.mjs), `artisan.site` selects the task and
`artisan.dy` gives the bench base height relative to the boots. Each
[mallet, chisel or drift](people-tools.js) is cut in the palm frame.
The [workshop motion](artisan-motion.mjs) keeps the left tool on the
workpiece through the blows. It solves the right grip backwards from the
centre and normal of the striking face. The worker bends both knees,
looks at the cut, shifts the mallet aside and lifts the tool to reset.
The chips and arms use the same eight-second clock. `tip(out)` and
`striker(out)` return the edge and face centres in the workshop frame.
Tool dimensions, activities and the workers' appearances are imagined.

At a [cooking fire](cookfire.js), `cook.dy` measures the hearth base
above the cook's feet. The [spoon path](cook-motion.mjs) is in metres
relative to the centre of the cauldron and the height of its base plane.
The broth and the spoon use the same scene time. Four strokes lead into
a pause to inspect the spoon and draw the aroma closer with a free hand.
The arm solver works back from the hollow of the spoon to the hand.
An oblique grip keeps the wrist straighter on the far side of the pot.
The [turned sleeves and spoon](people-kitchen.js) share the clothing draw.
The cook stands with one foot back and gathers the front hem clear of
the stones. The actions, clothes and seven meals are imagined.

Only gardeners beside planted beds receive the `garden` option, with
the site, kind of bed, tall frame flag and the difference in height
between bed and worker (`dy`). A short hoe runs through an open strip
in the kitchen beds and the walk-up greenhouse. At the lower glazed
frame the worker rests a hand on the front timber and tends the
seedlings through the open sash with a slender trowel. The hands
follow each tool's cutting edge. The pelvis lowers as both knees bend
over planted feet. These actions leave the customers at stalls unchanged.

After project setup run `node scripts/living/people-test.mjs`. The test
loads the actual local model files, substitutes a bitmap decoder stub
and checks mesh attributes, joints, late portrait registration, level
changes, hammer strikes, rein grips, falconer wrist spacing, standing
boots on uneven ground, stride and shadow placement on a sloping test
plane, signed turns and repeatable poses. Fifteen portrait seeds check
headwear size, eye clearance and variety in cut and dye. The first
speaker in every court and market scene is checked for eye selection,
independent expression shapes, consistent cap clearance and variation
in hair, eyes, beard and smile. Seven pairs exercise
turn taking, gaze direction, listening nods, arm reach, held props,
mouth motion and exact replay on changing levels of detail. The garden
checks sample each planting scene on two grades, with both levels of
detail, for three strokes, a fixed grip, steady boots and sash clearance.
Every market pair is checked for wrist angles, hand placement, sightlines,
clearance above the table and replay. Forge checks sample the hammer
sweep, the positions of both jaws and the three strikes at three ground
offsets. These checks cover selected contacts and positions.

Run `node scripts/living/headwear-test.mjs` to check the fit of all six
styles over the eyes and hair at both levels of detail.
`node scripts/living/cloth-contact-test.mjs` folds a strip back over
itself and checks contact, free edges and the wrapped seam.
`node scripts/living/sleeve-cloth-test.mjs` tests the elbow, shoulder
and cuff through motion, pauses and changes in frame rate.
`node scripts/living/seated-cloth-test.mjs` checks the moving lap, belt
seam, trim, cushion and sampled crossings with shoes, hose, hands and
props. It also checks a pause, a seek and a return from the distant rig.
`node scripts/living/passenger-test.mjs` checks both wagon meshes and
their passengers. It measures the seat, deck and canopy in bench
coordinates, tests both wrists through a gesture cycle and samples
clearance against the walls and the allowance for luggage. The samples
do not establish continuous clearance of every garment or finger.
`node scripts/living/coif-test.mjs` measures the linen opening against
the forehead on both heads of each coif wearer, including walkers and
cooks. It checks that both stitched edges meet above the brows on the
portrait mesh. The measurements sample the opening in head coordinates.
`node scripts/living/shoulder-test.mjs` checks both working costumes
for each casting seed. It follows the seams to the hidden neck edge,
checks the raised shoulders against the hood or mantle at fourteen
moments, and reports the free edge separately. A sleeve may extend
past the narrow binding as an arm swings. This test samples the upper
arm and does not establish continuous collision clearance.
`node scripts/living/cook-test.mjs` checks the seven cooks at both
levels of detail on three ground offsets. It samples the fingers around
the handle, wrist bends, spoon position, rim and bowl clearances, free
hand, hem and shoe clearances, and continuity over a fourteen-second
cycle. The tests use the kettle profile and hearth dimensions in metres.
Recheck those measurements when changing the pot or table.
`node scripts/living/artisan-test.mjs` samples the ten workshop casts
at both detail levels on three terrain offsets. It checks 180 strikes
against vertices on the actual working faces, along with 120 grips,
wrist angles, head separation, the cutting point and pose replay.
The 48,060 poses sample an eight-second cycle at hundredths of a
workshop second, including both endpoints. Head separation measures
the centres of the mallet and head. It is not a surface collision test.
`node scripts/living/delivery-test.mjs` checks the positions of the hands
and handle loops, triangle counts and the continuity of 30 porter routes.
It projects each of the 28 delivery views at desktop and two phone sizes
on a test slope. The other two porters at Kenfig and Rhuddlan are seen
from outside. Check the lens settings in the test when changing any
of the four viewers.

`node scripts/living/handler-test.mjs` exercises all nineteen attendants
on a test grade in both detail modes. It checks the posed wrist joints,
arm and sleeve clearance at the rail, lead attachment, planted staff,
bow and hasp separation and support under both carried loads. The cheek
check projects the moving fingers onto the cheek and strap triangles
along the horse's local X axis. It samples the nearest contact during
each approach and allows a few millimetres for the softness of the
hand and coat. Inspect the approaching arm, thumb and muzzle from the
side as well. Run `node scripts/living/stud-feed-test.mjs` to check
the other end of the lead, the crib and the horse's feet.

`node scripts/living/rider-test.mjs` checks the eleven mounted meetings
at both levels of detail. The 8,382 paired poses cover a turn, gaze,
listening, alternating facial cues and a return to the opening frame.
The test probes the sight openings, wrists, saddle contact, boot
soles and sleeve clearance beneath the mantle.
`node scripts/living/saddle-test.mjs` checks a further 8,382
moving poses across the eleven circuits. It tests the maximum head turns
against the near plane, the two hand centres against the live grips and
the placement of palms and ears in the saddle view. These checks sample
particular contact points. Inspect the moving cuffs, leather and cloak
in both the wide view and the close view.

Inspect the restored scene in a browser as well. Check the stirrups and reins at Harlech, the
three forge strikes at Llanblethian, the two sides of a trade at
Kenfig, and the moving porters from side and front. Repeat with
`?residents=lite`, reduced motion and an interrupted download.
The fitted garments can still intersect at extreme angles and the
tests do not establish obstacle clearance at an individual site or
performance on a physical handset.
