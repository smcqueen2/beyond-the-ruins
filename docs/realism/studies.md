# Coity and Newcastle · material trials and next assignments

[Method](README.md) · [Task template](brief.md) · [Kit source](../../tools/realism/)

Reviewed 17 December 2026 against the checkout at `2badb4b`. The later remote banner change at `6a74402` is outside these scenes. The figures about existing bakes below come from the checked-in releases. The paired images are new local Edge captures from disposable builds. Both sides use live light. **A on the left** uses the original material and **B on the right** adds the mineral finish. No exposure, geometry, camera or historical layer changed between A and B. These are proposals for review.

## Coity · start at the north-east gate

[Release and measurements](../../castles/coity/threejs/review/release/README.md) · [Site evidence](../../castles/coity/evidence/README.md) · [Plan](../../castles/coity/threejs/Photorealism-plan.md) · [Original viewer](../../castles/coity/threejs/Coity.html#portal)

Passes 8–10 already include the two wards, gate passages, roof variants, vaults, west approach, planting and a daylight bake. Preserve the c.1500 interpretation, the evidence control and alternative chapel roof. The 768 × 824 atlas combines 569 gate charts, a terrain chart and a two-height grid. Default Daylight uses the compatible bake. Raking and diffuse presets use live lighting. Upper vault inspection light is a viewing aid.

![Coity north-east gate in raking sun. Original left, trial right.](Coity-portal-raking-pair.webp)

[Same gate in diffuse light](Coity-portal-diffuse-pair.webp) · [Original shaded passage](../../castles/coity/threejs/review/release/gate-passage.webp) · [Ditch](../../castles/coity/threejs/review/release/bank.webp) · [Overview](../../castles/coity/threejs/review/release/overview.webp)

**Read the image.** The original front has distinct reddish beds and chipped silhouettes, but many stones have almost uniform centres. B brings texture across the return and retains the red courses. The dark rectangular surround, dressed arch and passage lining are still smoother. Coity's original [gate shader](../../castles/coity/threejs/src/facing.js) uses local Y minus 2.35 for part of the damp effect. The trial adds terrain-relative variation. Remove overlapping damp treatments before adopting it.

**Next task for a contributor**

1. Restrict an experiment to the north-east gate. Keep the reddish beds and dressing hierarchy. Start with B at 0.7 and 1.0 strength on rubble, then test much subtler, finer grain on the cut arch and lining. Inspect the return and bridge abutment before extending anything. See [north-east-gate.js](../../castles/coity/threejs/src/north-east-gate.js) and the [palette](../../castles/coity/threejs/src/app.js).
2. Compare `portal`, `gate-passage`, `gate-reverse` and `bank` with locked exposure. If the shaded passage still loses the stone courses, check chart coverage and indirect energy before raising overall exposure. Repeat the original passage and sill clearance checks.
3. In a separate pass, break up the evenly spaced outer tree line in the [overview](../../castles/coity/threejs/review/release/overview.webp). Use small groups, gaps, mixed heights, darker root contact and sparse ditch-edge tufts. Keep the two wards, ditch and four approach axes readable. [Ground](../../castles/coity/threejs/src/ground.js) · [planting](../../castles/coity/threejs/src/landscape-detail.js)
4. Re-export and validate the daylight inputs after approval. Check the earlier chapel, hidden roofs, supplies and evidence states for live fallback. Keep uncertainty about the east curtain, historic thresholds and lost fabric explicit.

## Newcastle · start at the west tower

[Release and measurements](../../castles/newcastle/threejs/review/completion/README.md) · [Site evidence](../../castles/newcastle/evidence/README.md) · [Plan](../../castles/newcastle/threejs/Photorealism-plan.md) · [Original viewer](../../castles/newcastle/threejs/Newcastle.html#west)

Passes 9–11 include the hill, south portal, broken foundations, separate core and reconstructed facing, the guided walk and two optional 1024 × 672 daylight atlases. Each has 14 charts concentrated on passages, selected reveals and wall faces, and nearby ground. Preserve the c.1190 interpretation and the separate recorded-remains view. The published measurements leave roughly 71 kB below the 4.5 MB review budget for the original file.

![Newcastle west tower under overcast light. Original left, trial right.](Newcastle-west-overcast-pair.webp)

[Same tower in side light](Newcastle-west-sun-pair.webp) · [Newcastle and Ogmore views](../../castles/newcastle/threejs/review/completion/ogmore-comparison.webp) · [Landscape](../../castles/newcastle/threejs/review/completion/landscape.webp)

**Read the image.** The plinth and corner stones already establish the tower's shape. B varies the broad face and tracks the grade at its foot. The grass still ends at a hard line. The pale corner dressings and slit remain distinct. The [existing shader](../../castles/newcastle/threejs/src/gate-materials.js) already varies pores and roughness, and [the generator](../../castles/newcastle/threejs/src/facing.js) already tints lower stones. Check for excessive darkening when combining them.

**Next task for a contributor**

1. Pilot the west tower rubble and batter only. Retain the Sutton stone hierarchy around the south gateway. Keep the exposed core, crown, carvings, arch and recorded foundations out of this treatment. Compare `west`, `west-ward` and `gateway` in both lights. Look through the slit from both sides.
2. Test the foot of the east batter at `bluff`. [site.js](../../castles/newcastle/threejs/src/site.js) keeps turf away from curtains and towers. Add an explicit narrow transition outside the masonry with broken soil, grit and short irregular clumps rooted to the slope. Mask the footings, path and entrances. Recheck `north` and `foundations` with completion both on and off.
3. Compare both baked presets after any accepted change. Recheck the fallback when masonry is hidden or foundations shown. Test the camera walk and bluff orbit. Do not infer lost building heights or eastern phasing from the new look.
4. **Account for size.** The lossless trial mask is about 482 kB before base64. Try reusing existing grain maps, reducing resolution, or replacing another map. Measure the fully baked standalone build before adopting anything. A live-only preview omits the existing atlases and cannot establish a size or performance win.

**Shared dependency** — Coity imports `courses` from [Newcastle's facing.js](../../castles/newcastle/threejs/src/facing.js). A change there can affect geometry, random sequences and both bake keys. Prefer site-specific options with unchanged defaults. Rebuild and test both sites if changing the shared generator. See [Coity's key](../../castles/coity/threejs/tools/gate-bake-key.mjs) and [Newcastle's key](../../castles/newcastle/threejs/tools/gate-bake-files.mjs). Include newly adopted shader and material inputs in the bake provenance.

## Use the material kit

From the repository root with Node 22.23.4 or a compatible current Node, npm and Edge installed, run the following. The two `npm ci` commands install the locked dependencies in clean viewer directories. Skip them when those dependencies are already installed.

```sh
npm ci --prefix castles/ogmore/threejs
npm ci --prefix castles/coity/threejs
node tools/realism/make-mask.mjs --check
node tools/realism/preview.mjs
node tools/realism/check.mjs
```

Open `_build/realism/Coity.html` and `_build/realism/Newcastle.html` directly. Click the study button or press **V** to change the finish in place. Orbit and switch sun presets. The default B applies across selected rubble and plinth materials to reveal repetition at scale. Use a smaller selection for a production pilot. The adapter stages copies and patches known source anchors in `_build/realism/`. Re-running replaces those generated copies. If an anchor changes, review the target and update [the adapter](../../tools/realism/preview.mjs). It also uses `fileURLToPath` for Coity's Windows entry point.

[The check](../../tools/realism/check.mjs) uses the existing Playwright dependency. Set `CHANNEL=chrome` in the environment for an installed Chrome, or `SOFTWARE=1` for a software-rendered diagnostic. It checks for browser errors, network requests, visible pixel differences and exact A → B → A restoration. Outputs include lossless frames, paired centre crops and `checks.json`. To refresh this page, review the new crops before copying `*-pair.webp` here. Compare only frames from the same run. A pixel change proves the effect is active. A reviewer still needs to judge the result.

On Windows with headless Edge 159.0.4402.55, all four comparisons restored the A frame exactly. Coity captured at 1390 × 602 and Newcastle at 1163 × 772. The two previews exclude baked maps, so they do not test production bake compatibility, hardware speed, physical phones or final download size. The paired images here use WebP display compression. The equality tests use the original screenshot pixels.

### Adapt the finish to another ruin

The [mask](../../tools/realism/mineral-mask.webp) packs greyscale rock in red, fine plaster in green and softened rock in blue. [make-mask.mjs](../../tools/realism/make-mask.mjs) verifies source files against Ogmore's credits, resizes to 512², centres channel medians and scales the central 96% of each distribution. Run without `--check` to regenerate. It is data for material variation, with no measured medieval colours or joints.

```js
import { wallFinish } from './wall-finish.mjs'

// Resolve the image through the local bundler for a standalone viewer.
const mask = await new THREE.TextureLoader().loadAsync(maskDataURL)
const walls = []
scene.traverse(mesh => {
  if (mesh.isMesh && mesh.userData.finish === 'outer-rubble') walls.push(mesh)
})
const amount = wallFinish(THREE, walls, (x, z) => terrainHeight(x, -z), mask)
amount.value = 0.7
```

Call once after final transforms and terrain creation, before first draw or creating lightmapped variants. Supply unique static geometry and dedicated single `MeshStandardMaterial` instances for the selection. Materials can be shared **within** the selection. The callback returns world Y in metres. Only negate Z when the sampler expects north. Use `height(x,z)` at Newcastle and `surfaceHeight(x,-z)` at Coity. Recompute the per-vertex offset after terrain or transform changes. Use a different implementation for moving or instanced panels. Chain existing shader hooks and test both light paths. The [module](../../tools/realism/wall-finish.mjs) targets the project's WebGL Three r180 chunks and adds one float per vertex and four fragment texture reads. Zero strength keeps that shader cost, so benchmark against a clean build.

### Sources and rights

The kit derives its neutral data from [Rock Pitted Mossy](https://polyhaven.com/a/rock_pitted_mossy) by Dimitrios Savva and Rico Cilliers and [White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01) by Rob Tuytel, both Poly Haven CC0. [Original file credits and hashes](../../castles/ogmore/threejs/assets/credits.json). The comparisons are generated from the project scenes with AI-assisted code and review. Retain each castle's evidence, terrain attribution, original asset credits and Three.js MIT notice. The repository's [rights guidance](../../CONTRIBUTING.md) applies to the other material.
