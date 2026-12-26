# Ogmore residents

At the gate, compare the beard edge, eyes and linked mail under the brim.
In the ward, look for the brass brooch, pouch and buckle against shaded wool.
At the stall, check that the carrier's linen and heavier gown fold differently.
The figures, costumes and gestures remain illustrative.

## References and implementation

- **Skin and eyes.** [The r/threejs showcase](https://www.reddit.com/r/threejs/comments/1huapi3/)
  links to a [refraction demo](https://prizemlenie.github.io/subsurface-refraction-shader/)
  and its [TSL source](https://github.com/prizemlenie/subsurface-refraction-shader/blob/3a22842f254db329e65e874e78433e88335c63ff/src/js/subsurfaceShader.js).
  That technique samples an inner surface with triplanar textures and cube maps.
  The repository has no apparent code licence. The existing heads have fitted UVs
  and the castle uses WebGL, so the example served as a visual reference only.
  Ogmore adapts the light hook in Three's [scattering shader](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/shaders/SubsurfaceScatteringShader.js).
  It warms the transition into shadow and estimates thin skin at the ears and
  nose from the head coordinates. The existing ward panoramas supply a sharper
  reflection on the eyes and a softer one on the skin. Stubble tapers around
  the mouth and chin. These are approximations without a measured thickness map.

- **Expression and motion.** Bandinopla's [X post](https://x.com/i/web/status/2028153635637457351)
  was indexed by [Mike Gold's archive](https://mike.gold/notes/x-bookmarks/web-3d/rapid-face-rigging-with-threejs-mediapipe).
  The archive supplied the post text because X blocked direct viewing.
  The [demo](https://bandinopla.github.io/three-mediapipe-rig/) and
  [face tracker](https://github.com/bandinopla/three-mediapipe-rig/blob/3ab212719826cb762d08b27cd987dba41d96701c/src/tracking/FaceTracker.ts)
  map named blend shapes to a rig. Its [package](https://github.com/bandinopla/three-mediapipe-rig/blob/3ab212719826cb762d08b27cd987dba41d96701c/package.json)
  declares MIT and uses MediaPipe. Ogmore already has named facial controls.
  Short shifts and holds now drive the idle gaze from scene time, preserving
  the authored hand and weapon tracking, blinks, seeking and replay. No camera
  input, tracking library or example code was added.

- **Cloth and armour.** The material uses Three's [Charlie sheen and hemispherical
  response](https://github.com/mrdoob/three.js/blob/r180/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js)
  and adapts its [surface gradient technique](https://github.com/mrdoob/three.js/blob/r180/src/renderers/shaders/ShaderChunk/bumpmap_pars_fragment.glsl.js).
  Height varies across the cloth's cutting pattern and the crossing wires
  of each mail row. Normals follow the posed surface. Brass, mail and steel
  use the same two reflection locations and four lighting presets. The links
  fade at distance and remain surface detail at the silhouette.

Three.js r180 is [MIT licensed](../../THREE-LICENSE.txt). The existing
[face and motion notices](../../WATCHMAN-LICENSE.txt) still apply.
There are no extra asset requests, meshes or render passes. The material
adds fragment shading work, particularly on close views of mail.

Only Ogmore's `detailedHousehold` passes the options in
[`resident-look.mjs`](../../src/resident-look.mjs) to the shared rig and
materials. The ward viewers, Coity and Newcastle retain their existing
defaults. Shader strings, uniforms and cache keys matched the originals
across 18 shared material checks. Facial weights matched for all ten roles
over 31 seconds sampled at 60 Hz.

## Checks

Run from the viewer directory after building.

```sh
node tools/outfit-test.mjs
node tools/attention-test.mjs
node tools/civilian-test.mjs
node tools/household-test.mjs
node tools/realism-review.mjs Ogmore.html work/resident-review ward basket guard face pasture
```

An isolated character comparison in Edge on Intel HD 4600 at 1280 × 720
kept the original draw and triangle counts in all five views. Those counts
do not measure frame time. Inspect the mail during turns, the eyes during a
pause and the hand contacts in playback. Physical handset performance
remains unverified.
