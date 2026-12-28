# Building and repair

The **Workshops** view places a worker in the court. **Under the mallet**
(`#daily-mallet`) brings the visitor close enough to follow the chisel,
wooden punch or hoop driver. Both views use the same worker. Try pausing
the action and changing views.

## What suggested each scene

Every person, working area and episode is imagined. The surviving fabric informed the choice of materials and tools. For
instance, the carved chimney at Grosmont suggests the trefoil on the
spare block. The trial carving leaves the date of the chimney open. A
scaffold socket at Pennard suggests a job for the carpenter, though it
cannot tell us who made the joint or its exact shape.

See the [masonry and carpentry](bench-notes.md) and [cooperage](cooper-notes.md)
notes for each castle’s evidence, the limits of the scene and the construction of the stock, supports and tools.

## Reference and review

Compare workshop placement with Jakub Englický’s
[Tachov Village](https://jakub_englicky.artstation.com/projects/dybwYx)
and preparations in a furnished yard with Matěj Bejček’s
[Semine Fortress](https://matejbejcek.artstation.com/projects/RKeYlA)
from *Kingdom Come Deliverance II*. Can the work be recognised from the
gate? Do the spare supplies and the next job make sense beside it?
For the gestures, compare the mason and carpenter in the
[Guédelon building project booklet, page 3](https://www.guedelon.fr/wp-content/uploads/2024/04/plaquette-2024.pdf#page=3).
Guédelon is an experimental building project in France. The games and
the modern demonstrations provide visual comparisons only.

For close views, use the [Ogmore household study](../../castles/ogmore/threejs/Household-detail.md)
and [Through the Slits showcase](https://skillbay.dev/skills/medieval-knight-pov-battle)
as benchmarks for how clearly a visitor can read hands, cloth and tools.
The [people notes](people.md) describe the local faces and animation
library. Codex assisted the procedural meshes, animation, staging and
tests. No external game art, recordings, code or dependencies were added.

## Timing and checks

[Each worker](guilds.mjs) has a starting phase and speed. The eight
workshop seconds include two taps, a check, a third blow and an
inspection. The left hand steadies the tool. The mallet in the right
hand meets its head. The [animation](artisan-motion.mjs) and
[debris](cuttings.js) share the striking times and working point. The
local clock can stop, jump or rewind without leaving a trail of chips.

At full detail the bench shader darkens the surface near the hands and
tools. A tap on a peg or hoop disturbs a little dust. Stone flakes and
wood splinters follow short arcs only at the four stone benches and the
notch at Pennard. The material stays intact as the demonstration repeats.
Compact mode omits the moving shadows, debris and dust. It keeps both
tools, the workpiece and the timed gestures.

Run the [local checks](README.md#checks). The cast test follows the actual
hand positions at the bench in both views. The cuttings test checks the
three impacts, flight bounds, distance culling, pause and rewind. The
clearance sweep checks a conservative two-metre square and lines of sight
on both terrain settings. Review the full figure as well as the grip in
motion and at rest. A real phone check and human review of historic dress
and craft practice are still needed.
