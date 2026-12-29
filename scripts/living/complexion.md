# Skin and silhouette

Compare the warmth of an archer's knuckles with the back of the
hand, then follow the light from the mouth to the neck at the collar.
Grosmont and Flint are useful for the join at the throat. The rolled
sleeves at Coity, Tenby and Skenfrith show the wrists in daylight.

## Colour

The [four original portraits](people.md) supply the cheek and neck
colours. Each swatch is the median sRGB colour of five by five pixel
patches at selected UVs on that part of the source head. The neck swatch
avoids the beard and the shadow inside the mouth. The [fitter](face-detail.js)
uses the same seeded tint for the face map and for the bare skin in
both [costume meshes](people-tailor.js). It converts the swatches to
linear colour before tinting. No texture needs to load for the distant
head. A small amount of the original skin colour remains in the cheek
and hand swatch. The throat narrows under the jaw and takes the darker
shade already used there by Ogmore's portrait material.

## Recognition

Look at the ladies in the conversations at Coity, Dinefwr and Kidwelly.
The jaw, cheek volume, chin projection and nose now vary together. A
seed selects the outline while preserving individual adjustments, the
wearer's stature, eye line, animation and costume choices. These are
fictional people. Codex assisted with the fitting and checks. The
source heads, face maps and their credits are unchanged.

## Checks

Run `node scripts/living/complexion-test.mjs` from the project root.
The test samples the four local colour maps using the Ogmore installation
of sharp. It compares their calibrated pigment with the median vertex
colour of each exposed area, allowing for the baked shade and the warmth
of the fingers. The actors are the 56 conversation partners, 12 people
beside the vehicles and five passengers. The test operates before scene
lighting and tone mapping. Compare the lit faces, collars and knuckles
in the viewer, including a change of detail while the head turns.
