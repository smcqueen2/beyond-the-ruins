# An apple for the road

At Kenfig, open [the stall view](http://127.0.0.1:8795/castles/kenfig/threejs/Explore.html?explore=1#daily-exchange)
or [the porter's view](http://127.0.0.1:8795/castles/kenfig/threejs/Explore.html?explore=1#daily-errand)
on the local review server. With reduced motion, the first frame holds
the apple in the light. Switch on motion to see the pilgrim put it
back, wait for the porter to pass and walk away. Drag to leave the
tracking view.

## Interpretation

The [Kenfig evidence notes](../../castles/kenfig/evidence/README.md)
cite the town evaluation, sections 7.3.1 and 7.4.1–2 and figure 2,
for street alignments and surfaces. The particular stall, journeys,
fruit, people and gestures are imagined. The coordinates and timings
below are staging choices. The scene uses existing in-project figures,
costumes, materials and basket geometry. It adds no external media.

## Timing and contact

[Errands](errands.mjs) gives two routes a shared 24.8 second cycle.
The extra time is spent standing still. The feet keep their usual pace
and pivot. The second Kenfig porter carries cloth on an independent
route. The scene reads the absolute viewer clock, so going back to
a stopped frame does not replay the action.

[Market visit](market-visit.mjs) finds the apple from the porter's
size, breathing, basket height and both actors' ground levels. The
pilgrim bends and reaches before the apple moves. A separate joint in
the porter's costume moves just that apple, including its stalk and
leaf at full detail. The pilgrim follows the same position as the
wrist turns. The binding stays with the basket throughout. No extra
fruit or draw call is needed. The [view from the stall](market-view.mjs)
follows the porter from one fixed eye position.

## Review

The clock test samples both journeys at 120 Hz, including their stops,
spacing, resets and long seeks. Its stall and basket distances use
simplified footprints. The staff test follows the base of the walking
stick through the two turns. It should stay planted as the pilgrim
reaches and lift clear when the feet turn. The stick can settle about
5 mm into the ground at rest. The clearance test checks the pan through the
built street. The fruit, pose and reach tests check the skinned meshes,
including the approach, release and the return to the same socket.
The compact hand can show a small gap near the apple's dimple, up
to about 10 mm in the sampled poses. Check both levels by eye, especially
as the fingers open. The delivery test checks the first-person camera,
grips and near plane. Run the commands in the [review notes](README.md).
