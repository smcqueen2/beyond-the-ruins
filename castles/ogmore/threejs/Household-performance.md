# Movement and character detail at Ogmore

The [SkillBay production notes](https://skillbay.dev/skills/medieval-knight-pov-battle)
describe contact checks, cloth modelling, coordinated reactions and a single timeline.
The [outside camera](https://skillbay.dev/demos/medieval-knight-pov-battle/)
shows the weight transfer, readable equipment and varied silhouettes.
The following work adapts these principles to a quiet garrison. The movements
and costumes are illustrative. No SkillBay assets or code are included.

## Watch the finished sequence

Open [the paired view](Ogmore.html?round=3&play=1#partner) in landscape
or [watch through the helm](Ogmore.html?round=3&play=1#helm). Use the
eye button to hide the controls. The explicit play link waits for the
two fighters to load, with an eight-second fallback. Reduced motion
keeps the viewer paused. Use Play to start it manually. A standalone
offline copy needs `residents=full` for the detailed cast.

| Time in the loop | What to look for |
| --- | --- |
| 0–11.5 s | The pupil sets his feet, lowers his hips and covers with the buckler as he cuts. Watch the instructor's wrist on the reply at 7.51 s. |
| 11.5–23 s | A feint changes the timing. Both blades slide together near the salute. |
| 23–31 s | The instructor steps in. The high cut meets the buckler at 24.74 s. The edges meet at 26.30 s and the pupil answers low at 28.24 s. |

The first two rounds adapt captured motion. Shape-preserving curves
smooth the 20 Hz samples. The final exchange is hand-authored. All three
use the same time for sword position, eyes, cloth, heel lift and contact.
The eyes pick up the opponent's hand before a strike and settle on the
face between attacks. Blinks fall in the recovery. Pausing removes the
short blade exposure so the actual contact is visible.

The camera can see a passing archer and spearman, with one observer on
modest hardware by default. Their signals and reactions are scripted.
The walker passes behind the practice cameras. The carrier adjusts her
hold on the basket, the walker touches his cap and the shepherd looks
toward the ewe. The original four character files are shared across the
cast. Steel samples an additional 37,792-byte reflection atlas made by
`tools/armour-light.mjs` from the ward and wall under four lighting setups.

### Regression checks

Run these commands from the viewer directory with the project dependencies
installed. The mesh checks use the actual GLBs, including the moving sole
vertices, sleeve surfaces and the belt line.

```sh
node tools/household-test.mjs
node tools/guard-fit-test.mjs
node tools/pressure-test.mjs
node tools/shutter-test.mjs
node tools/sleeve-test.mjs
node tools/mantle-test.mjs
node tools/skirt-test.mjs
node tools/boot-test.mjs
node tools/attention-test.mjs
node tools/civilian-test.mjs
node tools/onlooker-test.mjs
```

For a deployed release, pass the site root (including its trailing slash)
and the 16-character viewer bundle hash to `tools/actor-test.mjs` and
`tools/resident-test.mjs`. Pass the viewer URL and the same hash to
`tools/practice-test.mjs` and `tools/round-test.mjs`. The latter two
exercise touch, orientation, pause, replay, stepping and reduced motion
in Edge. Inspect the result on a phone as well. Timing checks establish
contact and repeatability. The impression of weight is a visual judgement.

Use `node tools/practice-performance.mjs VIEWER_URL HASH` on an otherwise
idle GPU to measure automatic quality. This starts the third round from
the public link, waits for both detailed fighters, then samples completed
viewer draws in the paired, helmet and moving views. Each shot gets a
two-second warm-up and nine one-second readings from the viewer's meter.
The reported median is specific to the GPU, resolution and shot. A
fixed-rate recording cannot establish the live frame rate.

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
This was the original solo drill. The releases below extend the same take.

## Paired practice and household reactions

Open **Follow the exchange** with `#exchange` and select **Play scene motion**.
The camera makes one arc over the 8.5-second drill and returns during the
next repetition. Dragging or zooming takes control. **Sword practice**
(`#drill`) and **Shield practice** (`#partner`) hold their positions.

| Time in seconds | Action to check |
| --- | --- |
| 1.55 | The painted shield catches the first high cut. |
| 3.60 | The instructor braces behind the middle of the board. |
| 5.80 | The shield dips to intercept the rising blade. |
| 6.35 | The instructor raises it for the descending return. |
| 7.51 | The instructor steps in. The pupil catches the point on the buckler boss. |

The CMU take still supplies the trainee's principal motion. The partner,
shield targets, return stroke and responses are authored choreography.
Contact checks cover the scheduled strikes, without a general combat
simulation. This is an illustrative practice scene for the reconstruction.

The nine updates in this round cover the following changes.

1. Sample angular velocity and crouch history, turn the head and correct
   the low wrist angle so the point clears the ground.
2. Fit an instructor and his shield to four observed passes of the tip.
   Both soldiers share the same streamed model as the rest of the garrison.
3. Add a return step and a thrust towards the buckler. Test the arm
   lengths, stance and clearance at 120 Hz.
4. Solve two open chains of 13 points for each training surcoat, with
   spring tethers, neighbour constraints and simplified leg and mail
   envelopes. Cache the result across camera changes. Keep the embroidery
   in its original fabric coordinates and update normals with the folds.
5. Add depth-aware background focus to framed close views and improve
   edge reflections. Taking camera control releases focus.
6. Track the wall walks inside the rail. Add the optional moving view
   and allow extra space on narrow phones.
7. Have the carrier check the top apple at about six seconds on `#carrier`.
   The basket must rest on the ground before the right hand lets go.
8. Derive small dust puffs from seven landings, weather the lower hems
   and boots and add fine scratches to steel.
9. Follow the walker on `#walker` through the entire route. Look for a
   glance on the first pass and a hand raised to the cap around 19.5 seconds.

Run `node tools/practice-test.mjs` after building for the touch, camera,
rotation and pause checks. It also accepts a hosted viewer URL and an
optional expected bundle hash. `tools/resident-test.mjs` exercises all
twelve Household links, including delayed and failed model loads.

## Ward follow-up

1. All seven garrison roles now blink on separate schedules. Look for the
   carrier's gaze rising to the apple at six seconds, the walker's smile
   as he raises his hand and the sentries focusing during signals.

2. The 8.5 second exercise now leads into a three second exchange of
   salutes. The instructor lifts his sword first, the pupil answers and
   both nod. The camera still takes 17 seconds so successive exchanges
   are seen from different angles. Sample the entire 11.5 seconds in
   the cloth, landing and contact checks.

3. Each archer turns the bow in his grip, follows the string with his
   eyes and runs his free hand along it during the first halt. The check
   is clearest at 2.4 seconds on #bowman and 5 seconds on #archer. Both
   levels of detail use the same bow orientation and hand targets.

4. The two practice surcoats now have separate spring rows at thigh
   and hem heights, each fitted to the leg at that height. A shear
   spring couples the rows, leaving the slits free and the belt fixed.
   The cached samples still support seeking, late loads and replay.

5. Mail rows follow the coif and mantle in garment coordinates with
   distance filtering. The practice swords have wire-bound grips and
   worked guard ends. The heater has leather backing strips and nails.
   These additions share the existing prop draws and textures.

6. Watch through 14.5 seconds for the second round. The instructor
   threatens a high cut, drawing the buckler up before the next attack.
   This pass changes tempo through the hesitation and paired cuts.
   Both roles, cloth and landings read the same scene clock. At 23
   seconds the instructor takes the initiative for an eight-second
   exchange. The full practice routine repeats at 31 seconds.

7. Open #lesson for a fixed close study of the combatants. In portrait
   the camera steps back so both fit. This is the 76th viewpoint and
   thirteenth Household link. Previous numbers are unchanged. As with
   #partner and #exchange the two performers share one soldier asset.

## Movement and contact

1. Watch #partner from 1.9 to 5.1 seconds. The instructor opens his
   stance, shifts weight, brings the other foot across and steps back.
   The sole contacts trigger four additional dust events per pass. Both
   feet are tested in world coordinates across both rounds at 120 Hz.

2. Around 21 seconds on #lesson both swords turn into a high bind,
   slide along their tapered edges, and disengage. World-space grips
   are solved from a shared point, accounting for the guard and wrist
   offsets. The edge separation during the slide is 1.2 mm.

3. Both fighters now resolve garment contacts after applying the live
   morph weights and the blended belt and hem pose. The two legs use
   tapered capsules with separate knee plates. The wool sits farther
   out than the mail. This tests garment vertices against body shapes,
   without a full triangle or self-collision solver. Spring pressure
   follows the cloth outward so it cannot flip through a bent knee.
   Run node tools/skirt-test.mjs to check the real GLB at 60 Hz.

4. All seven soldiers now share the posed contact pass. Resolve mail
   first and use its actual deformed edge to support the overlying wool.
   The patrols retain their stride and wind morphs, and can load without
   computing the practice scene. Run the skirt test across each route.

5. On #flock watch the shepherd brace, bend and stroke the nearest
   ewe around four seconds. She raises her head into his palm before
   he turns. The hand follows the moving fleece on successive passes.
   Both pasture links prioritise the detailed animal on modest hardware.

6. On #watchman raise the bridge using B or the bridge control.
   The guard signals first, the lookout answers, and the guard shifts
   his spear inward and braces it with both hands. Lowering the bridge
   releases the grip. The gesture follows bridge progress even during
   a reversal or when the rest of the scene is paused.

Immersion 1. The practice pair wear illustrative open shin and forearm defences with raised medial ridges, turned edges, pins and leather ties. The shin is batched into the knee mesh. Two additional arm draws per detailed fighter follow the original bind frames. No changes to distant patrols or model downloads.

Immersion 2. The measured offset of each of four cuts drives the shield rotation and the instructor’s gaze. The wrist takes the initial load while the board stays square until the point clears. A blade morph vibrates on cuts and on the buckler reply. The 120 Hz pose test checks the actual tilted plane and entry beats through both rounds.

Immersion 3. Through the helm (view 77, #helm) reconstructs the pupil’s eye from the same pose before model selection. A soft rim, restrained roll and an aim biased to the instructor keep the exchange legible. It opens paused and releases on orbit, zoom or flight. Both actors retain the light fallback.

Immersion 4. The inside of the buckler has a padded seam, stitches, iron handle tangs and pins. The larger board has a fine inner border, split grain and persistent scars located in shield space from the four measured hits. The blade has narrower bevels, a fuller and a bronze socket. All are batched in the existing prop draws.

Immersion 5. The five practice viewpoints share a clock and playback strip. Restart plays from zero, speed cycles through normal, half and quarter speed, Next hit pauses at the next contact (including the buckler and blade bind), and the camera toggles the helm and last outside angle. The speed resets on flight or leaving the practice views. Seek times invert the second round’s tempo curve.
