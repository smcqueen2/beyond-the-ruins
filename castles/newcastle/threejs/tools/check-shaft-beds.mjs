import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('../../ogmore/threejs/package.json', root));
const { build } = require('esbuild');
const T = require('three');
const { outputFiles } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL('src/', root)),
    contents: `
      export { courtyard } from './courtyard.js';
      export { gate, gateOffset } from './site.js';
      export { surface } from './finish.js';
    `,
  },
  loader: { '.bin': 'binary' }, bundle: true, external: ['three'],
  platform: 'node', format: 'cjs', target: 'es2020', write: false,
});
const mod = {};
new Function('module', 'require', outputFiles[0].text)(mod, require);
const { courtyard, gate, gateOffset, surface } = mod.exports;
const scene = new T.Scene();
const maps = Object.fromEntries(['path','gateStone','gateNormal','pores','bark'].map(key => [key,new T.Texture()]));
const yard = courtyard(scene, maps);
yard.visible = false;
scene.updateMatrixWorld(true);
let count = 0;
scene.traverseVisible(mesh => {
  if (mesh.name !== 'Bedding under south portal shaft') return;
  count++;
  const { width, height, depth } = mesh.geometry.parameters;
  const top = mesh.position.y + height / 2, bottom = top - height;
  assert.ok(top > gate.threshold && top < gate.threshold + .01);
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
    const p = new T.Vector3(width*(i/24-.5),0,depth*(j/24-.5)).applyMatrix4(mesh.matrixWorld);
    const [x,z] = gateOffset(p.x,p.z);
    assert.ok(Math.abs(Math.abs(x)-(gate.outerRadius-.025)) < .15);
    assert.ok(Math.abs(z-(gate.depth/2-.034)) < .14);
    assert.ok(Math.abs(x) > gate.clearWidth/2, 'Doorway stays clear');
    assert.ok(bottom < surface(p.x,p.z)-.02, 'Each shaft bed enters the actual rendered grade');
  }
});
assert.equal(count, 2);
console.log('Both south portal shaft bases are supported with the medieval yard hidden.');
