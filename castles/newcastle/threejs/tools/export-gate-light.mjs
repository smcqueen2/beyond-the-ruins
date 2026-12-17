import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { sha, sourceKey } from './gate-bake-files.mjs';

const require = createRequire(new URL('../../../ogmore/threejs/package.json', import.meta.url));
const { build } = require('esbuild');
const output = process.argv[2];
if (!output) throw new Error('Usage: node export-gate-light.mjs scene.json');
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('export-gate-light.js', import.meta.url))],
  nodePaths: [fileURLToPath(new URL('../../../ogmore/threejs/node_modules/', import.meta.url))],
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'node20', loader: { '.bin': 'binary' },
});
const { sceneData } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const data = JSON.stringify({ ...sceneData, sourceKey: await sourceKey() });
await writeFile(output, data);
const triangles = sceneData.context.reduce((sum, mesh) => sum + mesh.faces.length / 3, 0);
console.log('Exported ' + sceneData.surfaces.length + ' gate lightmap surfaces, ' + triangles +
  ' context triangles. SHA-256 ' + sha(data));
