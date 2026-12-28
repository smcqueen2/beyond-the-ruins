# People beside the wagons

The twelve errands are imagined. The [vehicle notes](stud.md) discuss
the historical comparisons and their limits. Neither the cargo nor
the people meeting it are evidence for a particular castle household.
Codex assisted with the poses, costume choices and checks. The figures
reuse the [Ogmore portraits, cloth and hand models](people.md) and the
[passenger study](arrival.md). No external models or recordings were added.

## What to watch for

| Yard | Action |
| --- | --- |
| Coity | One hand takes the braid of onions, the other supports the bulbs. |
| Flint | A carter steadies a jug by the handle and turns the rim towards the light. |
| Kenfig | A trader shifts the weight of two rolls across both palms. |
| Ogmore | A tilt of the bundle shows the wool under the wrapping. |
| Rhuddlan | The archer holds a staple up for inspection while keeping the bow clear. |
| Skenfrith | The left hand follows the moving harness while the right presents a weight. |
| Tenby | The carter turns a wheel chock in both hands. |
| Chepstow | The visitor looks out before examining the seal. Her host smooths the gloves. |
| Denbigh | The stylus touches the wax, then lifts as the clerk looks out. |
| Kidwelly | The visitor waves. Her host answers and brings a hand to his chest, keeping the other on the rail. |
| Laugharne | The visitor studies an apple as the woman below raises a cutting. |
| Raglan | The host holds up a braid with a diamond pattern echoed in the guest’s clothing. |

## Timing and fit

[Roadside poses](people-road.js) bind the hands to the same moving
load before solving the elbows. The keeper and the rail use points on
the tilted vehicle instead. Each carter has an offset in a 14.2 second
sequence. Skenfrith shares its [pull cue](draught-cues.mjs) with the horse.

Both sides of the window use [the passenger clock](passenger-motion.mjs).
Within its 15.6 second cycle the passenger mouths a greeting from 9.08 to
10.28 seconds. The host answers from 10.34 to 11.82 seconds. These are
silent facial cues. Both costumes use the same elapsed time, even after a
change of view.

Run `node scripts/living/people-road-test.mjs` for both levels of detail
on sloping ground. The check samples wrist joins, hand travel, harness
contact, alternating jaw movements, head directions and replay. It also
samples skinned vertices against simplified vehicle surfaces. Review the
actual views for eye direction, cloth intersections and occlusion between
samples. [The goods checks](road-goods-test.mjs) measure the hand targets
against the carried objects. [Passenger checks](passenger-test.mjs) cover
the seated poses and clearances inside the wagon.
