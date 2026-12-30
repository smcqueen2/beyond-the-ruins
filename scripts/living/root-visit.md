# Enough for supper?

Start [beside the barn](http://127.0.0.1:8795/castles/coity/threejs/Coity.html?explore=1#daily-exchange)
at Coity. A porter raises a basket of roots. The carter turns and
weighs three onions in both hands, looks up and nods. Follow the
porter past the hens to the stall. The gardener turns from the
merchant to answer. The gardener working in the plot continues
tending the beds.

Switch to [the porter's view](http://127.0.0.1:8795/castles/coity/threejs/Coity.html?explore=1#daily-errand)
to look over the basket. Choose [Onions for the barn](http://127.0.0.1:8795/castles/coity/threejs/Coity.html?explore=1#daily-carter)
to stay with the horse and carter. With reduced motion, the scene
opens at the comparison. The motion button starts or pauses the
household. Dragging releases the camera from the walk.

## Evidence and interpretation

[Coity evidence C08](../../castles/coity/evidence/README.md)
cites [Cadw listing 11254](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254)
for the barn with seven bays and a central porch. The people, cart,
market, vegetables, route and gestures are imagined. The timing,
positions and sizes here describe the reconstruction. The staging
and modelling used AI assistance and need human review. The new
geometry uses existing project materials and introduces no media.

## How the scene works

- [The two meetings](root-visit.mjs) use a 28.4 second circuit. Every
  other time the carter weighs the onions, the porter is there to see
  it. The other lift takes place while the porter is away at the stall.
  The people use the same absolute scene time, including after a pause
  or when one of them has been outside the camera view.
- [The carter](people-road.js) grips the dry necks with one hand and
  steadies the bulbs from below with the other. [Two short steps](root-step.mjs)
  turn the load, shoulders and hands together. Each sole settles on
  the terrain before the opposite boot lifts.
- The [woven basket](burden.js) holds four onions, two turnips and
  a beet. [Both wrists](root-pose.mjs) move together to keep the
  lining level. The gardener keeps hold of the hoe while turning from
  the counter. Nobody passes a vegetable from hand to hand.
- [The travelling camera](market-view.mjs) waits for the porter to
  leave, then moves around the cart to see both faces at the stall.
  The first-person view shares the porter's step and glances down
  while the basket is being lowered.

## Checks

Run the [daily life checks](README.md). The clock test samples
the two meetings, the camera path, spacing and visibility in plan
at 120 Hz. Its footprint tests approximate the animals and loads.
The step test follows the actual skinned boots on the viewer terrain,
a flat surface and a test slope. It also checks both hands on the
onion plait and the timing of the reply. The roots test checks the
lining, supports and mesh budgets. The kitchen site test traces the
route and camera against Coity's masonry. The delivery test checks
the fingers, basket and near plane through both turns.

Review both ends in motion. The close models have more detailed
faces and grips than the lightweight versions. The ground contact
checks allow a few millimetres of sole penetration.
