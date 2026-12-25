# Movement and character detail at Ogmore

The [SkillBay production notes](https://skillbay.dev/skills/medieval-knight-pov-battle)
describe contact checks, cloth modelling, coordinated reactions and a single timeline.
The [outside camera](https://skillbay.dev/demos/medieval-knight-pov-battle/)
shows the weight transfer, readable equipment and varied silhouettes.
The following work adapts these principles to a quiet garrison. The movements
and costumes are illustrative. No SkillBay assets or code are included.

## Release plan

1. Change the walking model. Verify foot contacts, terrain and joint lengths.
2. Give the soldiers individual faces, clothing and equipment. Inspect close
   views in the passage and on the walls, including the shadowed side.
3. Coordinate gestures, attention and equipment with the patrols. Check
   deterministic replay, distance swaps, phone controls and loading.
4. Bring the flock up to close-view detail and frame the interaction with
   the shepherd. Check foot placement and the distant fallback.

## Walking

The first and last steps cover half a stride. A stance position is fixed in
route coordinates while the pelvis accelerates over it. Both feet finish
together before a turn. The upper body counter-rotates, the pelvis moves
up to 32 mm towards the supporting leg and the airborne boot pitches for
toe clearance and landing. The existing CMU curves supply arm swing and
foot clearance. The two tracking cameras share the new travel function.

Run node tools/household-test.mjs to check the movement at 60 samples per
second, including consecutive stationary contacts to a tolerance of 0.1 mm
on the two civilian walks. This measures ankle anchors, not every point of
the sole on rough ground. Also run node tools/outfit-test.mjs before building.

## Garrison

The five heads use different samples of the Google GNM identity basis.
Regenerate with tools/fit-gnm.py before running the guard exporter, as
described in Household-patrol.md. The gate guard is the base. Four sparse
shape keys alter the other profiles without another texture download.
Each retains independent expression weights. The underlying face texture
is shared, with variations in facial hair applied in the shader.

The surcoat is open at front and back over the mail. The lower panels have
independent gathers for each leading knee. The trim is decorative and
does not assert a specific coat of arms. Spearmen have sheathed sidearms.
The hangers, scabbard and hilt form one mesh. These close details are
omitted from the lightweight figures.

## Patrol signals

Select Play scene motion. From a fresh start the watchman signals during
the first two seconds and the lookout answers just after him. The wall
archer signals at about 16 seconds and the nearby sentry replies at 18.
The shepherd extends a hand about four seconds in and the nearest sheep
looks up. These are invented interactions on the scene clock. They do
not reconstruct a documented signalling system.

The free forearm articulates about the moving elbow. Both levels use the
same shoulder and hand transform. The shaft tilts about the closed grip.
The tests sample elbow and shoulder lengths, the contact of spearhead,
hand and shaft, plus the speed and repeatability of the signals.

## At pasture

Open `?residents=full#flock` and play from the start. The shepherd
approaches the nearest sheep and extends his hand. Four instanced meshes
serve all three sheep at close range. The body and neck include fleece
relief, the neck follows the head and each leg is fitted to the ground.
The first visit within 13 metres builds the geometry locally. The flock
returns to the small household batches beyond 17 metres or outside the
camera frustum. No additional download is required. The animals graze
in place. Their motion is illustrative, without a roaming simulation.

## Sword practice and the garrison

Open `?residents=full#drill` and select **Play scene motion**. The initial
guard, extended cuts, low recovery around 5.4 seconds and return step are
part of one 8.5-second cycle. The ward is a practice setting. No battle
or specific event at Ogmore is implied. The fittings and the gold design
on blue wool are original interpretations.

The eight releases can be reviewed independently from the main branch.

1. The walker, shepherd and patrols use nine more channels from CMU 02_01.
   Stride distance determines the motion phase. The planted shoe still
   anchors the leg while the hips, shoulders and neck counter-rotate.
2. Damped springs sample the preceding two thirds of a second of the path.
   The surcoat panels, hems, scabbard and quiver respond to wind and turns.
   These are limited deformations, without fabric collision simulation.
3. Close actors receive eye reflections and a soft occlusion patch under
   each boot and the basket. Terrain and deck heights control the patches.
4. A sixth soldier uses the same streamed file. The extra movement tracks
   come from [CMU 02_09](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/002/02_09.bvh).
   Put that file in `work` and run `node tools/prepare-drill.mjs` to rebuild
   the compact keys. The importer checks the input hash and fixes foot
   anchors. The wrist angle, blade direction and final return are authored.
5. The great helm, knee guards and blade are built locally when this soldier
   loads. The eye slits open through the helmet to the face behind it.
6. The new wrist and elbow also keep the spear and bow attached through
   shoulder roll. Re-export `tools/guard.py` for changes to mail or cuffs.
7. The buckler follows a guided version of the captured free hand. An arm
   solve maintains both segment lengths and leaves clearance for the blade.
8. A chosen Household viewpoint loads its subject even on an older GPU
   before there is a moving frame rate. The usual download limits remain
   in force on the tour. Use `?residents=lite#drill` to force the fallback.

Run `node tools/household-test.mjs` and `node tools/outfit-test.mjs` before
building. The drill checks include 511 samples at 60 Hz, with speed bounds,
blade length, shield clearance, stance, terrain and the return pose.
Check `#watchman`, `#archer` and `#carrier` for grip, cloth and contact
changes. The lightweight mode retains the movement with simplified kit.
The drill is solo choreography. Paired blade contact and an opponent
reacting to a hit remain outside this sequence.
