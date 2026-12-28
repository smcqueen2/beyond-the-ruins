# Poultry in the yards

The hens, cockerels, feed and their positions are imagined details. The [Chepstow evidence](../../castles/chepstow/evidence/README.md) and [Coity evidence](../../castles/coity/evidence/README.md) inform the surrounding buildings and terrain. The illustrated birds do not establish the breed, flock size, location of a poultry yard or date of an event at either castle.

## Model and animation

[The flock](poultry.js) uses the [profile surfaces from Ogmore](../../castles/ogmore/threejs/src/flock.js) as its starting point. It shares the [horse model's surface builder](stud-mesh.js) for the curved geometry, skin weights, procedural fibre texture and material. The breast, neck, comb, eye, beak, wing, tail, legs and each toe are three-dimensional. Individual overlapping feathers form the folded wings and tail fan. The cockerel has a larger comb, longer wattles, spurs and sickle feathers.

A single skinned mesh holds the birds and grain. A second transparent draw projects soft contact shadows beneath the feet and bodies. Compact mode uses fewer feather rows and surface sections, fewer kernels and no normal map. The two levels share the same clock, paths and poses.

Call `poultry(T,{seed,ground,lite,count})` and add its `root` to the scene. The default group consists of a cockerel and three hens. The count includes the cockerel and can range from one to six. Reserve a 1.35 m radius of open ground around the local origin. Supply `ground(x,z)` in local metres relative to that origin and avoid steps or steep slopes.

The host supplies elapsed scene seconds to `update(seconds)`. Pause by holding that time fixed. The flock starts at zero and uses no independent timer. Each bird turns in short alternating steps, walks between five patches, pecks, looks about and flutters its wings. The peck height and the placement of grain use the same local terrain samples. The joint motion is an approximation. The grain remains in place during the feeding loop.

## Review

Run `node scripts/living/poultry-test.mjs` with Node 24 after project setup. It samples each flock size at both detail levels on level or gently sloping terrain. It checks the geometry, replay and detail consistency, footprint, foot planting, distance between the bill and a kernel during pecks, turns and wing and tail motion. The sampled bounds describe the model. They do not verify clearance from surrounding props or scenery.

Inspect the yard in still and moving views on desktop and phone. Check the legs, beak, tail fan, ground shadows and sightlines around nearby stalls. Look for stones, tall grass and steep terrain that may hide the birds. A human should verify the visual result and historical interpretation.

## Credits

Codex assisted the original models, motion, tests and visual review. All geometry, colours, fibres and animation are generated locally using the project's existing Three.js dependency. There are no new external assets or runtime requests. The project's [code licence](../../LICENSE) and [content licence](../../LICENSE-CONTENT.md) apply to eligible work.
