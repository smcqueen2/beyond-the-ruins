# Harnessing the road teams

The seven cart horses and five carriage horses share the [working horse
rig](stud.md) and its materials. These are imagined fittings for the
encounters at the vehicles. The trim, stud counts, position of the
keepers and moments of movement have no documented household or
heraldic significance. The [transport references](stud.md#historical-context)
do not establish local use of a particular harness. The [Skenfrith
evidence](../../castles/skenfrith/evidence/README.md) identifies an
inferred river approach. The weight, reins and exchange are invented.

## What to watch

At Skenfrith choose the carter and enable motion. One ear turns before
the carter feels the tug. Follow the vertical leather grip in the left
hand as the other hand presents an iron weight. At Kenfig look at the
metal guide just above the girth. At Raglan four gold-coloured bosses
on each side of the collar repeat the colours of the covered wagon.

Each rein turns back around the bit ring. It passes outside the collar
through the guide and returns in a hanging fold outside the shaft.
[Draught](draught.js) measures the working length on either side of
the breathing barrel after posing the head and levelling the frame on
the ground. The two almost vertical legs of each fold take up the
slack. The solution uses absolute time and the same [pull](draught-cues.mjs)
as the attendant. Rewinding, stepping into the carriage or changing
camera does not advance a second simulation.

The new leather and hardware share the horse skin. Fewer subdivisions
on the hubs, inner felloe edges and small studs keep the vehicle in its
existing draw and triangle limits. The axle dimensions, relative seat
height, ground contacts and terrain compensation stay unchanged.

## Checks

From the project root run `node scripts/living/draught-test.mjs` and
`node scripts/living/stud-test.mjs` with Node 24. The former checks
both sides on all twelve teams at both detail levels. It tests triangle
contact at the bit, guide and upper keeper in the bind pose, samples
the actual skinned rein length and verifies the moving grip in the yard
frame on a sloping test surface. The measured strip length is an
approximation through the section centres. These checks cannot rule
out every contact at the collar, hand or rail during movement.

Codex assisted the code, modelling and checks. Original geometry uses
the local [Three.js](../../castles/ogmore/threejs/THREE-LICENSE.txt)
and the existing horse mesh builder. No outside assets, recordings or
new packages. Existing credits remain in force. The project
[code](../../LICENSE) and [content](../../LICENSE-CONTENT.md) terms
apply to eligible original work.
