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

## Lightweight viewer

The [small head](face-compact.js) has sixteen cross sections. The front
has more samples than the nape to give the cheeks, eye sockets, bridge
and nose room to turn. The positions of the eyes, brows and mouth
follow the surrounding skin. A little more light reaches the cheeks
than the sockets. Shade below the nose follows the individual profile.
Exposed ears, swept hair and cap folds are part of the same costume.

When a speaker is near, the eyes and lips follow the same timing as
the detailed portrait. The compact model moves the visible features
only. It approximates a blink by closing the lid edges together and
speech by moving the lip seam. The chin stays still. Each change uploads
only the 162 vertices of the two eyes, brows and mouth. When the camera
moves away that section returns to its neutral shape once. The same
mechanism works while a portrait loads or if its request fails.

The [fabric sample](cloth-compact.js) is a single 128 by 128 texture
made in memory, shared by the compact cast. The four channels hold
uneven dye, directional grain, flecks and a woven pattern. They use
one mipmapped lookup on the unposed garment so the detail follows
the body. Gold thread appears on marked panels. The clasp on a court
mantle uses the same choice of stone as the larger costume. These
patterns, fastenings and features are artistic choices by the project
with assistance from Codex. They introduce no external media.

## Checks

Run `node scripts/living/compact-test.mjs` for all 56 speakers. The test
checks the shared swatch, movement of both eyes and lips, the joints
and size of the changed section, pauses, seeking, and the return
from distance. Compare the two levels in the viewer as well. Check the
turned face at the second indoor rail at Dinefwr and the forward view
of the falconer at Raglan under all four light settings.

Run `node scripts/living/complexion-test.mjs` from the project root.
The test samples the four local colour maps using the Ogmore installation
of sharp. It compares their calibrated pigment with the median vertex
colour of each exposed area, allowing for the baked shade and the warmth
of the fingers. The actors are the 56 conversation partners, 12 people
beside the vehicles and five passengers. The test operates before scene
lighting and tone mapping. Compare the lit faces, collars and knuckles
in the viewer, including a change of detail while the head turns.
