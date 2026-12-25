# Ogmore household · close views

## Diagnosis at fa8a3e5

The viewer retained a neutral, textured head from each Rocketbox input and
discarded its expressions, normal field and roughness. All four source models
have 67 facial shapes. Body movement, clothing, props and lighting are
independent of those meshes. Replacing the head alone would leave the
smooth tunics, rigid folds and simple props unchanged.

[Through the Slits](https://skillbay.dev/skills/medieval-knight-pov-battle)
describes timed facial actions, real motion, cloth folds and distance-dependent
geometry in a choreographed battle. Free flight in Ogmore exposes quiet figures
in daylight and lets the visitor stop next to them. Check those views without
relying on the battle's camera shake, blur or mist.

The [GNM model](https://github.com/google/GNM) offers control of face shape and
expression. Changing to it would also require fitting the head openings and
neck, providing skin and hair appearance, and testing the new expressions.
Start with the controls already in the [licensed avatars](https://github.com/microsoft/Microsoft-Rocketbox).
Use a small set of named movements in the viewer so that future heads can use
the same timing with different source meshes. Reconsider GNM if the eyelids,
gaze or identity range still fail close inspection.

## Three releases

1. **Faces.** Restore surface maps and eight sparse facial controls. Check
   a blink, gaze changes, facial tension, pause and deterministic replay.
2. **Clothing.** Improve the silhouette and depth of the layers, seams,
   fastenings and wear. Inspect the shoulder, collar, elbow and belt under
   both sun and shade. Preserve one garment draw per walking resident.
3. **Props and motion.** Give near objects credible construction and make
   posture, gaze and cloth respond to the work. Keep the lightweight
   figures, terrain contacts and the existing 14-second basket cycle.

Each phase gets an independent main commit and a Pages deployment. Check
the live viewer and all four content hashes. Test failed loads and replay on
the final site. Use the existing scene cameras and Play scene motion.
For rollback deploy the complete earlier revision to keep assets and code together.

## Authoring

Start from [the existing asset preparation](Household-rollout.md). Run
`node tools/prepare-guard.mjs`, repeat with `--residents`, then run
`node tools/prepare-faces.mjs` before either Blender exporter.
The last step checks each vertex against the prepared bind pose, samples
paired expression shapes in world space and extracts the face maps. Only
the cropped geometry and sparse changes above 0.08 mm go to the viewer.
The browser receives no full avatar rig. Rebuild with Node 24 and run
`node tools/outfit-test.mjs` and `node tools/household-test.mjs`.

All four people and their actions are illustrative. The authoring tools,
costume choices and animation were developed with AI assistance. No code
or models from SkillBay are included.
