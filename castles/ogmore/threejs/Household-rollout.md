# Ogmore household · phased release

The working date is c. 1280. Individuals, colours, gestures and tasks are illustrative.
The comparison with [working figures in the Morgan Picture Bible](https://www.themorgan.org/collection/crusader-bible/34)
informs the silhouettes. This Paris manuscript is not evidence for a particular resident of Ogmore.
The [SkillBay production notes](https://skillbay.dev/skills/medieval-knight-pov-battle)
suggest offline draping, solved contacts and distance-dependent detail. All implementation
here is independent, with AI assistance for geometry, motion, shading and tests.
The original face credits remain in WATCHMAN-LICENSE.txt.

## Release sequence

1. **Basket reach.** Give the carrier a repeatable squat with planted feet, a basket
   that comes closer to the waist, fixed arm lengths and elbows solved from the two grips.
   Check all 840 samples of the 14-second cycle, including ground contact and both levels of detail.
2. **Carrier clothing.** Shape soft linen around the face, gather a longer wool gown
   and apron, and blend the sleeve across the elbow. Simulate folds during authoring.
   Inspect the carry, bend, ground and lift poses from several angles.
3. **Household tailoring and materials.** Extend cloth construction to the walker,
   shepherd and guard. Distinguish woven surfaces, hide and fittings in the light.
   Retain existing model loading, shared shadows and lightweight fallback.
4. **Movement and checks.** Fit reusable movement to the household, including the
   walking figures and handling of props. Assess capture sources for licensing and fit.
   Test the actual viewer for pause, model failures, tour transitions and timing.

Publish each tested change separately from `main` using the [Cloudflare Pages guide](../../../scripts/cloudflare/README.md).
Verify the production bundle and models against the staged files. Inspect the live
viewer at `?residents=full#carrier`, `#walker`, `#shepherd` and `#tour-entrance`.
For a regression revert the affected change and its dependent changes in reverse order,
then deploy main again. Preserve the resident assets together with their matching runtime.

## Rebuilding the clothing

Prepare the same private bind inputs described in review/household/README.md.
Run `blender -b --factory-startup --python-exit-code 1 -P tools/residents.py`
from this folder. The apron is a position-based cloth simulation with a pinned
waist and an elliptical gown collider, baked once during export. The kerchief,
collar and sleeves are shaped directly. The skirt weights gather the panel
during the bend. No per-frame cloth simulation or texture download is needed.
Use `node tools/household-test.mjs`, `npm run build` and `node ../../../scripts/stage-viewers.mjs`.
The site build uses the viewer source and the checked-in GLBs.

Rebuild the guard with the same Blender options and `tools/guard.py`.
Each garment exports a per-vertex surface class (wool, linen, hide, brass or
skin). The material uses rest coordinates for filtered weave and varies
roughness and metalness without splitting a garment into additional draws.
Run `node tools/outfit-test.mjs` to check Three.js attribute loading, face
separation, draw counts and the presence of blended weights. The texture
stub in that test only applies to Node. Verify real decoding in the browser.

## Motion capture and contact

The authoring inputs are [CMU 115_06](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/115/115_06.bvh)
and [CMU 02_01](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/002/02_01.bvh)
from the [Bruce Hahne BVH conversion](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt).
Place both BVHs in work and run `node tools/prepare-motion.mjs` to verify the
source digests and regenerate src/household-motion.json. Normal builds need
only the checked-in curves. WATCHMAN-LICENSE.txt credits both sources.

The lift uses separate timing for descent and return from a box pickup.
Body inclination is blended with hip height to suit the basket. The two
walking residents take foot clearance and opposite arm swing from a single
stride. Their routes and planted feet remain in castle coordinates. Both
walking figures solve bent limbs from their end points, with blended boot
openings. The watchman's fingers are fitted directly around the shaft.
This is a partial retarget. The raw skeleton, capture files and unmodified
animation clips are not distributed.

The household test samples the carrier for 14 seconds and the walking
residents for 25.4 seconds at 60 Hz. It checks joint distances and target
positions. Check garment intersections visually as well. The tests do
not certify every possible angle or a physical handset's performance.
