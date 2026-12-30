# Fruit for the hall at Chepstow

In the [local gallery](http://127.0.0.1:8795/life/?activity=exchanges)
choose **Lift the linen**. Start motion to see the server lay the cloth
back over the fruit. The porter returns to the stall, where the merchant
holds up a sample, then walks back to the server. **Fruit for the guests**
looks over the same basket. Pause at either end to compare the two views.

## Evidence and interpretation

The [Chepstow register](../../castles/chepstow/evidence/README.md)
records the service passage between levels under **Lower bailey**
(MM003). **Bigod’s household** identifies the kitchen, service doors
and cross passage from the listing. The scene imagines one small part
of supplying that household. The walk across the open court does not
trace the recorded passage or connect directly to the distant garden.

The people, gestures, clothing, stripes, fruit, stall, distance and
timing are staging choices. Neither the inspection nor a particular
purchase is documented. The merchant keeps the sample and the porter
retains the basket throughout. No new media or recorded dialogue is
used. The server draws on the existing Ogmore portrait sources and
parametric clothing.

## Replaying the gesture

- [The clock](linen-visit.mjs) places the server opposite the route
  endpoint, clear of the knight and scribe. The 34.48 second circuit
  uses separate local times around the two stops. Each participant
  can be built late or rendered on a seek without waiting for a cue.
- [The cover](linen.mjs) bends with five joints inside the basket
  mesh. One edge rests on the load while the opposite corner lifts.
  The [grip transform](linen-contact.mjs) accounts for the porter's
  scale and the difference in ground level. The [server](linen-pose.mjs)
  closes the thumb around the corner before lifting and releases it
  only once the cloth is back down.
- [The side camera](market-view.mjs) moves along the walk and widens
  towards the stall. Neither angle depends on reading a visible rig.
  Both retain their route with the residents hidden.

Run the four `linen` tests in the [local checks](README.md), then
`delivery-test.mjs`, `company-test.mjs` and
`clearance-test.mjs chepstow` in this directory from the project root.
Inspect the raised cloth, the settled hem, the return to the stall and
the hand around the sample at both levels of detail. The folds are
skinned and can stretch locally. Sampled clearances cannot exclude
small intersections between the fingertips and the linen.
