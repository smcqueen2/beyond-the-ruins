# Mortar relief samples

These two 192 × 192 unsigned byte fields freeze the green channel from the project's earlier [Old Stone Wall](https://polyhaven.com/a/old_stone_wall) diffuse samples by Charlotte Baglioni, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The project [texture register](../../../castles/ogmore/threejs/assets/credits.json) identifies the source. Each file contains one byte per sample in top-to-bottom row order, without a header or colour conversion. The `-small` field comes from the compact JPEG.

Codex captured the samples using the original canvas operation in Edge 159 on Windows, with the surface pack from `9a18411`. `rubble.js` preserves the previous transfer curve, UV wrap and Y orientation. Pale joints are an artistic estimate of recess depth. They contain no measured masonry or survey data.

Use `node scripts/heritage/pointing-reference.mjs` after `npm run build` to compare both fields with the current packaged JPEGs. An optional argument selects a baseline `castle-surfaces` directory. The script needs Edge and writes its samples only under `_build`. Other decoders can resample differently. A future colour grade is expected to change the comparison. Keep the reference fields fixed unless the geometry change itself has been reviewed.

Each detailed viewer that uses the field fetches one 36 KiB file for the CPU. The lightweight path skips it. Without the field the underlying flat faces remain in place. The site build checks both byte counts and digests.
