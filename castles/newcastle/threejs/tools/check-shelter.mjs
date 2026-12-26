import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../../ogmore/threejs/package.json', import.meta.url));
const { build } = require('esbuild');
const bundle = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
    contents: `
      import * as T from 'three';
      import { architecture } from './architecture.js';
      import { present } from './present.js';
      import { shelter } from './shelter.js';
      import { gatePoint, towerPoint } from './site.js';
      import layout from './Layout.json';
      const scene = new T.Scene();
      const maps = Object.fromEntries(['path','gateStone','gateNormal','pores'].map(key => [key, new T.Texture()]));
      const layers = architecture(scene,maps), today = present(scene,maps);
      export const [south,west] = layout.plan.towers;
      export const volume = compact => shelter(scene,layers,today,compact).image;
      export {gatePoint,towerPoint};
    `,
  },
  nodePaths: [fileURLToPath(new URL('../../../ogmore/threejs/node_modules/', import.meta.url))],
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'node20', loader: { '.bin': 'binary' },
});
const { gatePoint, towerPoint, volume, south, west } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

for (const compact of [false, true]) {
  const start = performance.now();
  const { data, width: n, depth } = volume(compact);
  const elapsed = Math.round(performance.now() - start);
  assert.equal(depth,32);
  assert.equal(n, compact ? 128 : 192);
  function sample({x,y,z}) {
    const i = Math.floor((x+32)*n/64), j = Math.floor((z+32)*n/64), k = Math.floor((y+3)*2);
    const offset = 4 * (i + n * (j + n * k));
    return [...data.subarray(offset,offset+4)];
  }
  assert.deepEqual(sample(gatePoint(0,5,9)),[0,0,0,0], 'Open air above the approach');
  const passage = sample(gatePoint(0,1,0));
  const lintel = sample(gatePoint(0,4,0));
  for (const era of [0,1]) {
    assert.ok(passage[era] < 35, 'Opening below the arch');
    assert.ok(passage[era+2] > 45, 'Nearby walls screen part of the sky');
    assert.ok(lintel[era] > 150, 'Stone above the opening');
  }
  for (const [tower,z] of [[south,3.3],[west,3.7]]) {
    const [past, now] = sample(towerPoint(tower,0,8.5,z));
    assert.ok(past > 110 && now === 0, 'No lingering occlusion from the reconstructed ' + tower.name);
  }
  console.log(n + ' × ' + n + ' × ' + depth + ' shelter field verified in ' + elapsed + ' ms');
}
