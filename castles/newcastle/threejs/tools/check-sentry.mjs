import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('../../ogmore/threejs/package.json', root));
const { build } = require('esbuild');
const T = require('three');

// Exercise the actual shared rig without a DOM or an image decoder. The
// visitor test verifies the textured face in the standalone HTML.
const portrait = {
  name: 'sentry-portrait',
  setup(api) {
    api.onResolve({filter:/GLTFLoader[.]js$/},()=>({path:'portrait',namespace:'test'}));
    api.onLoad({filter:/.*/,namespace:'test'},()=>({contents:`
      import * as T from 'three';
      export class GLTFLoader {
        register(){ return this; }
        async loadAsync(){
          const material = new T.MeshStandardMaterial({ map:new T.Texture({}) });
          const face = new T.Mesh(new T.PlaneGeometry(.1,.1),material);
          face.name = 'Face';
          face.morphTargetInfluences = [0];
          return { scene:new T.Group().add(face) };
        }
      }
    `}));
  },
};
const { outputFiles } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL('src/', root)),
    contents: `
      export { attendant } from '../../../../scripts/wards/attendant.js';
      export { fitSentry } from './sentry.js';
      export { gate, gatePoint } from './site.js';
      export { surface } from './finish.js';
    `,
  },
  plugins: [portrait], loader: { '.bin': 'binary' }, bundle: true,
  external: ['three'], platform: 'node', format: 'cjs', target: 'es2020', write: false,
});
const mod = {};
new Function('module','require','window','document',outputFiles[0].text)(mod,require,
  { RESIDENTS:{ walker:'' } }, { createElement:()=>({ getContext:()=>({ drawImage(){} }) }) });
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
  for (const t of [0,1.73,2.83,4.72,10.68,16.4]) {
    update(t);
    group.updateMatrixWorld(true);
    body.skeleton.update();
    for (let i=0; i<p.count; i++) {
      body.getVertexPosition(i,v);
      assert.ok(body.boundingSphere.containsPoint(v),'Glancing and breathing stay inside the culling sphere');
    }
    assert.equal(face.morphTargetInfluences[0],t===1.73 ? 1 : 0);
  }
  console.log((compact ? 'Compact' : 'Desktop')+' verified planted soles, staff, contact shadow and six poses.');
}
