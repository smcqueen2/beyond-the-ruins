import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('../../ogmore/threejs/package.json', root));
const { build } = require('esbuild');
const T = require('three');

// Parse the same licensed face geometry and expression keys offline. Skip
// only image decoding here. The browser test compiles the textured materials.
const walker = await readFile(new URL('../../ogmore/threejs/assets/walker.glb', root));
const { outputFiles } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL('src/', root)),
    contents: `
      import * as T from 'three';
      import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
      GLTFLoader.prototype.loadAsync = function (data) {
        this.register(() => ({ name:'OfflinePortrait', loadTexture:async () => new T.Texture() }));
        return this.parseAsync(data,'');
      };
      export { attendant } from '../../../../scripts/wards/attendant.js';
      export { fitSentry } from './sentry.js';
      export { gate, gatePoint } from './site.js';
      export { surface } from './finish.js';
    `,
  },
  nodePaths: [fileURLToPath(new URL('../../ogmore/threejs/node_modules/', root))], loader: { '.bin': 'binary' }, bundle: true,
  external: ['three'], platform: 'node', format: 'cjs', target: 'es2020', write: false,
});
const mod = {};
new Function('module','require','window',outputFiles[0].text)(mod,require,
  { RESIDENTS:{ walker:walker.buffer.slice(walker.byteOffset, walker.byteOffset + walker.length) } });
const { attendant, fitSentry, gate, gatePoint, surface } = mod.exports;
for (const compact of [false,true]) {
  const { group, ready, update } = attendant('newcastle',compact);
  const post = gatePoint(1.06,0,-4.47);
  post.y = surface(post.x,post.z);
  group.position.copy(post);
  group.rotation.y = gate.angle-.28;
  await ready;
  fitSentry(group);
  group.updateMatrixWorld(true);
  const body = group.children.find(m=>m.isSkinnedMesh);
  const shade = group.children.find(m=>m.material?.isShaderMaterial);
  const point = new T.Vector3(), v = new T.Vector3();
  function gap(p,mesh) {
    point.copy(p).applyMatrix4(mesh.matrixWorld);
    return point.y-surface(point.x,point.z);
  }

  const p = body.geometry.attributes.position;
  const feet = [0,0];
  let staff = 0;
  for (let i=0; i<p.count; i++) {
    v.fromBufferAttribute(p,i);
    if (v.y>.06) continue;
    const d = gap(v,body);
    assert.ok(d>=-.0021, 'Boot or staff buried');
    if (d>0) continue;
    if (v.x<-.29) staff++;
    else feet[Number(v.x>0)]++;
  }
  assert.ok(staff>=12 && feet.every(n=>n>=18), 'Staff and both heels must enter the slope');

  const q = shade.geometry.attributes.position, idx = shade.geometry.index.array;
  const a = v.clone(), b = v.clone(), c = v.clone();
  for (let i=0; i<idx.length; i+=3) {
    a.fromBufferAttribute(q,idx[i]);
    b.fromBufferAttribute(q,idx[i+1]);
    c.fromBufferAttribute(q,idx[i+2]);
    for (let j=0; j<=4; j++) for (let k=0; k<=4-j; k++) {
      v.copy(a).multiplyScalar(1-(j+k)/4).addScaledVector(b,j/4).addScaledVector(c,k/4);
      const h = gap(v,shade);
      assert.ok(h>0 && h<.005, 'The penumbra follows the visible terrain');
    }
  }
  const face = group.getObjectByName('Face');
  const cornea = face.geometry.attributes.cornea.array;
  assert.ok(cornea.includes(1) && cornea.includes(0),'Separate eye and skin highlights');
  const tags = body.geometry.attributes._surface.array;
  assert.deepEqual([...new Set(tags)].sort(), [0,1,2,3,4,6,7,8]);
  // Each pad must reach the viewer-facing half of the shaft. The pole
  // has a 19 mm radius. Check the nearest vertex at each knuckle height.
  const pads = [Infinity,Infinity,Infinity,Infinity];
  for (let i=0; i<p.count; i++) {
    if (tags[i] !== 4 || p.getZ(i) < .300) continue;
    const finger = Math.round((p.getY(i)-1.198)/.0205);
    if (finger < 0 || finger > 3) continue;
    const radius = Math.hypot(p.getX(i)+.342,p.getZ(i)-.283);
    pads[finger] = Math.min(pads[finger],radius);
  }
  assert.ok(pads.every(r => r >= .019 && r < .0204), 'Four fingers within 1.4 mm of the shaft');
  const gaze = new Set();
  for (const t of [0,2.95,2.83,4.72,10.68,16.4]) {
    update(t);
    group.updateMatrixWorld(true);
    body.skeleton.update();
    for (let i=0; i<p.count; i++) {
      body.getVertexPosition(i,v);
      assert.ok(body.boundingSphere.containsPoint(v),'Glancing and breathing stay inside the culling sphere');
    }
    const key = name => face.morphTargetInfluences[face.morphTargetDictionary[name]];
    assert.ok(face.morphTargetInfluences.every(w => w >= 0 && w <= 1));
    assert.equal(key('Blink'),t===2.95 ? 1 : 0);
    gaze.add(key('Left')-key('Right'));
  }
  assert.ok(gaze.size > 3, 'Moving gaze');
  console.log((compact ? 'Compact' : 'Desktop')+' verified planted soles, staff, contact shadow and six poses.');
}
