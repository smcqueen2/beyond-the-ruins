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
      export { gatePoint } from './site.js';
      export { surface } from './finish.js';
    `,
  },
  loader: { '.bin': 'binary' }, bundle: true, external: ['three'],
  platform: 'node', format: 'cjs', target: 'es2020', write: false,
});
const mod = {};
new Function('module','require',outputFiles[0].text)(mod,require);
const { courtyard, gatePoint, surface } = mod.exports;
const maps = Object.fromEntries(['gateStone','gateNormal','pores','bark'].map(k=>[k,new T.Texture()]));
const court = courtyard(new T.Scene(),maps);
const meshes = court.children.filter(m=>m.name==='Cart, casks and pottery');
assert.equal(meshes.length,2);
const [wood,iron] = meshes;
const casks = court.userData.contacts.filter(([,,,strength])=>strength===.86);
assert.equal(casks.length,6);

// Check all six ground contacts against the same sampled slope as the turf.
const p = wood.geometry.attributes.position;
for (const [x,z,width] of casks) {
  let floor = Infinity;
  const radius = width/2.13;
  for (let i=0; i<p.count; i++) {
    if (Math.hypot(p.getX(i)-x,p.getZ(i)-z)<radius*.83) floor=Math.min(floor,p.getY(i));
  }
  const depth = surface(x,z)-floor;
  assert.ok(depth>0 && depth<.06,'Cask rests in the ground');
  for (let i=0; i<64; i++) {
    const angle = i*Math.PI/32;
    const y = surface(x+radius*.81*Math.cos(angle),z+radius*.81*Math.sin(angle));
    assert.ok(y>=floor,'No suspended edge on a downslope');
  }
}

// Shoot horizontally through the gateway cask. At every angle, including
// the joints, the wood backs the four bands and meets their turned edge.
const c = gatePoint(-7.18,0,-5.27);
c.y = surface(c.x,c.z)-.045;
for (const t of [.08,.28,.72,.92]) {
  for (let i=0; i<64; i++) {
    const angle = i*Math.PI/32;
    const r = new T.Vector3(Math.cos(angle),0,Math.sin(angle));
    const origin = c.clone().addScaledVector(r,.397);
    origin.y += .98*t;
    const ray = new T.Raycaster(origin,r.negate(),0,.2);
    const a = ray.intersectObject(wood)[0], b = ray.intersectObject(iron)[0];
    assert.ok(a && b,'Continuous cask and bands');
    const distance = a.distance-b.distance;
    assert.ok(distance>.006 && distance<.014,'Close-fitted iron hoops');
  }
}
console.log('Verified two equipment batches, six cask footings and four fitted bands.');
