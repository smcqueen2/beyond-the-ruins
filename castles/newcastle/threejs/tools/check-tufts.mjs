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
      export { hillside } from './hillside.js';
      export { gate, gateOffset, height } from './site.js';
      export { surface, bluff } from './finish.js';
    `,
  },
  loader: { '.bin': 'binary' }, bundle: true, external: ['three'],
  platform: 'node', format: 'cjs', target: 'es2020', write: false,
});
const mod = {};
new Function('module', 'require', outputFiles[0].text)(mod, require);
const { hillside, gate, gateOffset, height, surface, bluff } = mod.exports;

for (const compact of [false,true]) {
  const scene = new T.Scene();
  for (const name of ['Tapered branches and roots','Alpha-cut foliage sprays','2022 LiDAR terrain with illustrative approach']) {
    const mesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial());
    mesh.name = name;
    mesh.geometry.setAttribute('cover',new T.Float32BufferAttribute(new Float32Array(16),4));
    scene.add(mesh);
  }
  hillside(scene,compact);
  const m = new T.Matrix4(), p = new T.Vector3(), camera = new T.PerspectiveCamera();
  let total = 0, byGate = 0, patches = 0, byBluff = 0;
  scene.traverse(mesh => {
    if (mesh.name !== 'Tufts on the batter and verge') return;
    patches++;
    const { index, attributes: { position, color } } = mesh.geometry;
    assert.ok(mesh.isInstancedMesh && mesh.receiveShadow && !mesh.castShadow);
    assert.equal(index.count, compact ? 84 : 144);
    const perBlade = 6;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i,m);
      p.setFromMatrixPosition(m);
      assert.ok(Math.abs(p.y - surface(p.x,p.z)) < .00002);
      const [u,v] = gateOffset(p.x,p.z);
      const outside = u>2.32 && v<0;
      if(outside){
        assert.ok(u>bluff.toe && v>=bluff.start && v<=bluff.end, 'Keep the east foundations clear');
        byBluff++;
      }
      assert.ok(Math.abs(u) >= 1.19 || Math.abs(v) >= 6, 'Keep the threshold and path clear');
      if (v > 0 && Math.abs(Math.abs(u)-(gate.outerRadius-.025)) < .16) {
        assert.ok(v > gate.depth/2 + .11, 'Shaft bases stay clear of rooted tufts');
      }
      if (Math.abs(u) < 4 && v >= .8 && v < 4) byGate++;
      for (let j = 0; j < position.count; j += perBlade) {
        p.fromBufferAttribute(position,j).applyMatrix4(m);
        assert.ok(p.y < surface(p.x,p.z), 'The blade enters the terrain');
        if(outside)for(let k=0;k<perBlade;k++){
          p.fromBufferAttribute(position,j+k).applyMatrix4(m);
          assert.ok(gateOffset(p.x,p.z)[0]>bluff.toe, 'The whole blade clears the batter');
        }
        if (Math.abs(u) < 2 && Math.abs(v) < 6.5) {
          for (let k = 0; k < perBlade; k++) {
            p.fromBufferAttribute(position,j+k).applyMatrix4(m);
            const [x,z] = gateOffset(p.x,p.z);
            assert.ok(Math.abs(x) > 1.18 || Math.abs(z) > 1.1, 'Keep the full gateway clear');
          }
        }
        assert.ok(color.getY(j) < color.getY(j+1) && color.getY(j+2) < color.getY(j+4));
      }
      total++;
    }
    for (const [distance, count] of [[0,index.count],[21,72],[39,36],[0,index.count]]) {
      mesh.boundingBox.getCenter(camera.position);
      camera.position.x = mesh.boundingBox.max.x + distance;
      mesh.onBeforeRender(null,scene,camera);
      assert.equal(mesh.geometry.drawRange.count,count);
      assert.equal(count%12,0, 'The draw range ends at a complete blade');
    }
  });
  assert.equal(total-byBluff,compact ? 1951 : 4201);
  assert.equal(byBluff,compact ? 408 : 799);
  assert.equal(byGate,compact ? 117 : 301);
  assert.equal(patches,17);
  console.log(total + ' hill tufts, including '+byBluff+' beyond the bluff, in '+patches+' patches. Checked the surface, gate clearance and all three draw distances.');

  const branches=scene.getObjectByName('Distant trunks');
  const trunk=new T.Matrix4(), axis=new T.Vector3(), root=new T.Vector3();
  assert.equal(branches.geometry.index.count/3,26);
  let trees=0;
  for(const name of ['Woodland beyond the hill','Far valley trees']) {
    const crowns=scene.getObjectByName(name);
    assert.equal(crowns.geometry.index.count/3,6*(name==='Far valley trees' ? 9 : compact ? 19 : 28));
    for(let i=0;i<crowns.count;i++) {
      crowns.getMatrixAt(i,m);
      branches.getMatrixAt(trees++,trunk);
      root.setFromMatrixPosition(trunk);
      assert.ok(Math.abs(height(root.x,root.z)-root.y)<.0001, 'Trunk pivot is on the terrain');
      assert.ok(root.equals(p.setFromMatrixPosition(m)), 'Canopy pivots about the same root');
      axis.setFromMatrixColumn(trunk,1);
      assert.ok(axis.equals(p.setFromMatrixColumn(m,1)), 'Trunk and crown lean in the same direction');
      assert.ok(axis.normalize().y>=Math.cos(.15));
      const [u]=gateOffset(root.x,root.z);
      if(root.z>12 && root.z<68) assert.ok(Math.abs(u)>=6, 'Keep the south approach clear');
      if(root.x< -30 && root.x> -76) assert.ok(Math.abs(root.z-8)>=13, 'Keep the west tower study clear');
    }
  }
  assert.equal(trees,branches.count);
  console.log(trees+' tree crowns checked against their trunks, ground and study corridors.');
}
