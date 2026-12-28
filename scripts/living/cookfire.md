# The outdoor cooking scenes

The hearths, meals and cooks illustrate the imagined scenes in
[kitchens.mjs](kitchens.mjs). The hearth locations, vessel designs,
ingredients and cooking techniques are artistic choices. They make no
claim about excavated kitchens, surviving vessels or local recipes.

## References and placement

Museum Wales's [catalogue note on cauldrons](https://museum.wales/collections/online/object/77223850-2ba0-33c7-8e0c-856e4df10c74/Post-Medieval-copper-alloy-cauldron/)
discusses their earlier use as well as a later example. The
[account of cawl](https://museum.wales/collections/welsh-foods/?id=1)
provided a later comparison for serving broth in bowls. Neither
establishes where a cook worked in these yards. At Kidwelly the study
places a kitchen in the gatehouse. This outdoor cooking fire for an
arriving party is a separate imagined event.

For a benchmark for firewood, soot and the spacing of the stones, see
[the camp props in Red Dead Redemption 2](https://www.artstation.com/artwork/KOERLr).
Two Kingdom Come Deliverance II studies informed other choices.
[Tomáš Svojša's produce and barrels](https://svojto.artstation.com/projects/3EZkZJ)
show how to vary provisions, colours and wear, and
[Matěj Bejček's work on Semine Fortress](https://matejbejcek.artstation.com/projects/RKeYlA)
shows how preparations for an event fill a courtyard.
Here, the cook, destination and [ingredients](scullery.md) tell one
story in each location. Only the references are linked. The cooking
scenes contain no game media from those titles.

## Animation and checks

Each cast cauldron has three feet and a carrying handle lowered against
the front. In the local coordinate system the centre is 16 cm to the
cook’s left. The rim is 79 cm above the staging plane and the contents
reach 75.8 cm. These figures set the clearances for animation.

[The stirring cycle](cook-motion.mjs) drives the wake and the cook’s
arm. A turn of the ladle carries the surface through a quarter turn.
Small waves and bubbles use the same scene clock. In the detailed scene
the steam, flame and sparks share one transparent draw. The lighter scene
keeps the glowing coals and still contents. [Hearth assembly](hearth.js)
adds the serving table, contact shadows and local warmth. The local
light uses the existing forge shader with both sources at the embers
and a separate flicker cycle. It affects only the cook and equipment.
The two views share the same clock offset, which varies by household.

Codex assisted with the original geometry, particle effects, materials
and checks. The billets reuse the local CC0 wood maps documented in
[the fittings credits](trade.md#design-and-rights). The particles adapt
the camera-facing approach of [the smith’s fire](trade-yard.js). No
outside media or new texture downloads are needed.

Run `node scripts/living/cookfire-test.mjs` after setup. It builds all
seven hearths at both levels of detail on a test slope. It checks the
footprint and mesh budget, pot support, broth level, shaft clearance,
pause and replay. The shaft check uses the intended spoon path. Inspect
the hand grip, the actual spoon, vegetation and local slopes in the
viewer. On a narrow screen, check that steam stays clear of the cook’s
face and that the bowl and pot remain distinct in both views.
