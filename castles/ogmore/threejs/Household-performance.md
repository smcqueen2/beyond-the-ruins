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
