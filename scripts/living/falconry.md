# The falcon on the glove

The nine keepers are invented members of the households at Chepstow,
Denbigh, Dinefwr, Harlech, Laugharne, Llanblethian, Ogmore, Raglan and
White Castle. A falcon at a particular spot, the colours of the keeper's
clothes and each [short incident](falconry.mjs) are artistic choices.
These scenes make no claim about the ownership of birds at those sites.

## Reference points

A [Psalter-Hours at the Morgan Library, M.729 fol. 10r](https://ica.themorgan.org/manuscript/page/12/128492)
shows a bird held on the left glove, with the keeper managing the straps
in the other hand. The [Morgan Psalter, M.106 fol. 3r](https://ica.themorgan.org/manuscript/page/5/77044)
gives a second example of the raised fist. These informed the pose.
The [RSPB peregrine profile](https://www.rspb.org.uk/birds-and-wildlife/peregrine-falcon/)
informed the dark cap, cheek marks, eye rings and yellow feet.
The compact model retains a narrow ochre eye ring and the dark cheek
mark. In the close model a shaded brow covers the top of the eye and
the upper bill curves down over a separate moving lower bill.

[Ubisoft Saguenay's account of animating birds](https://saguenay.ubisoft.com/en/one-of-ubisoft-saguenays-well-kept-secrets/)
provided a game animation benchmark. Review the still silhouette first.
Then watch the head move separately from the breast before the wings
rise and settle. The feet should remain on the glove through each motion.
No game assets, images, recordings or animation data were taken from
these references.

## Fit and review

The [procedural peregrine](falcon.js) reuses the horse sculpting tools,
including the fibre map and the skinned draw shared with its own straps.
The breast and cap use coloured cross sections. The folded wings have
separate overlapping flight feathers and short shoulder feathers.
A second set of texture coordinates gives the breast its markings and
the flight feathers a lighter central shaft with fine barbs. All nine
birds share the same small generated pattern. Compact models keep
their markings in the geometry and skip this texture.
The two wrists lift together. The bell of the left gauntlet follows
the forearm while the folded fingers stay under the talons. The keeper
holds the ends of the two leathers in the right glove. When the fist
rises, the wings part unevenly and the tail shifts for balance.

## What the bird sees

The [attention cues](falcon-watch.mjs) follow the [existing
routes](errands.mjs). Look for a short turn of the bird's head,
then the keeper's eyes following the movement. A person may be outside
the close camera's frame. Both performers use the passer's position
on the viewer clock, even while the person is off screen.

| Court | What to watch |
| --- | --- |
| Ogmore | The groom walks across the yard by the riding party. |
| Dinefwr | The archer crosses the terrace as the glove comes down. |
| Raglan | A porter passes the court with a load. |
| Denbigh | The bird follows a rider on the near part of the circuit. |
| Chepstow | A pilgrim crosses the lower court. |
| Harlech | A porter walks by the gate. |
| Llanblethian | An archer turns near the edge of the bird's view. |
| White Castle | A groom walks through the outer ward. |
| Laugharne | The paths are further away. Both look down at the straps. |

These actions, the glove construction and the cuts of the folded caps
and mantles are imagined. The positions and timings belong to the model.
The bird stays on the glove throughout.

## Checking the encounter

Select **Falconry** in the [local gallery](http://127.0.0.1:8795/life/).
At Ogmore the riding party remains in view. At Dinefwr inspect the
talons and the folds at the cuff. Try both normal and lightweight
rendering and use the motion control to pause and inspect the pose.
Run `node scripts/living/falcon-test.mjs` for contact, framing, replay
and the direction of the posed bill during each passage. The compact
rig also runs for 42 seconds per court to catch the return journeys.
`node scripts/living/clearance-test.mjs` casts rays from the glove
to the paths against the shared courts' static architecture on both
terrain profiles. This excludes Ogmore's separate viewer and does
not test occlusion by other moving people.

Codex assisted with the original geometry, animation, placement and
tests. The keeper uses the existing Ogmore portrait library and its
[asset credits](people.md). No additional downloads are required.
