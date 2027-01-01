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
      export { architecture } from './architecture.js';
      export { present } from './present.js';
      export { finish, footingContact } from './finish.js';
      export { point, height } from './site.js';
      export { detail } from './detail.js';
      export { compactFacing } from './facing.js';
      export { bedCoordinates, portalBeds, portalContact } from './mortar.js';
    `,
  },
  loader: { '.bin': 'binary' }, bundle: true, external: ['three'],
  platform: 'node', format: 'cjs', target: 'es2020', write: false,
});
const mod = {};
new Function('module', 'require', outputFiles[0].text)(mod, require);
const { architecture, present, finish, detail, compactFacing, bedCoordinates, portalBeds, portalContact } = mod.exports;

// Probe all three comparison groups in registered plan coordinates.
const { point, height, footingContact } = mod.exports;
function trace(u,v) {
  const [x,z] = point([u,v]);
  return footingContact(x,height(x,z),z);
}
assert.equal(trace(655,513),1, 'Detached north wall');
assert.equal(trace(756,581),1, 'North-east return');
assert.equal(trace(778,901),1, 'Exposed end of the south-east cross-wall');
assert.equal(trace(841,902),0, 'Buried part of the same wall');
assert.ok(trace(765,900)<.22, 'Gap between the south-east footings');
assert.equal(trace(805,865),0, 'Open floor');

function checkArea(geometry) {
  const { index, attributes: { position, uv } } = geometry;
  const a = new T.Vector3(), b = a.clone(), c = a.clone();
  const order = index.array;
  for (let i = 0; i < order.length; i += 3) {
    const u = order[i], v = order[i+1], w = order[i+2];
    a.fromBufferAttribute(position, u);
    b.fromBufferAttribute(position, v);
    c.fromBufferAttribute(position, w);
    const area = b.sub(a).cross(c.sub(a)).length();
    if (area < 1e-6) continue;
    const mapped = Math.abs((uv.getX(v)-uv.getX(u))*(uv.getY(w)-uv.getY(u)) -
      (uv.getY(v)-uv.getY(u))*(uv.getX(w)-uv.getX(u)));
    assert.ok(mapped / area > .1, 'A face, cap or return collapses in UV space');
  }
}

for (const compact of [false,true]) {
  const scene = new T.Scene();
  const maps = Object.fromEntries(['path','gateStone','gateNormal','pores','bark'].map(key => [key,new T.Texture()]));
  compactFacing(compact);
  const terrain = new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial());
  terrain.name = '2022 LiDAR terrain with illustrative approach';
  scene.add(terrain);
  const layers = architecture(scene, maps);
  const today = present(scene, maps);
  const beds = portalBeds(scene);
  const portal = scene.getObjectByName('Romanesque south gateway');
  assert.equal(beds.size, 4);
  // Two wall cores, three ashlar meshes and the rubble are the only direct
  // receivers at the gate. The shafts, carvings and flags keep their light.
  const receivers = portal.children.filter(child => child.isMesh && beds.has(child.material));
  assert.equal(receivers.length, 6);
  assert.equal(receivers.filter(m => m.name.startsWith('gateAshlar facing')).length, 3);
  assert.equal(receivers.filter(m => m.name.startsWith('gateRubble facing')).length, 1);
  assert.equal(receivers.filter(m => m.geometry.type === 'ExtrudeGeometry').length, 2);
  const panels = portal.getObjectsByProperty('name', 'Recess and pellet rib');
  assert.equal(panels.length, 16 + 2 * 13);
  const seat = panels[0].children[0].material;
  assert.ok(!beds.has(seat));
  const panelUVs = panels.map(group => group.children[0].geometry.attributes.uv.array.slice());
  let seats = 0;
  scene.traverse(mesh => {
    if (mesh.material === seat) seats++;
  });
  assert.equal(seats, panels.length, 'Only the recessed floors use this finish');
  const originals = new Map();
  let vertices = 0;
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.map !== maps.gateStone || mesh.isInstancedMesh) return;
    const g = mesh.geometry;
    if (!g.attributes.uv) {
      assert.ok(beds.has(mesh.material) && !mesh.material.vertexColors);
      const { position, normal } = g.attributes;
      const points = position.array.slice(), normals = normal.array.slice();
      originals.set(mesh, { g, points, normals });
      vertices += position.count;
      return;
    }
    const uv = g.attributes.uv;
    bedCoordinates(g);
    assert.equal(g.attributes.uv, uv, 'Existing coordinates are preserved');
  });
  assert.equal(originals.size, 9);
  assert.equal(vertices, 375);

  // In the live-only build there is no lightmap to separate batches.
  // Assigning UVs in finish() would merge three of the battered plinths
  // with unrelated stone pieces in the south tower. Exercise the actual
  // grouping path and check that each bed stays in its local frame.
  finish(scene, maps, today, layers, compact, []);
  const pocket = { ...T.ShaderLib.standard, uniforms: {} };
  seat.onBeforeCompile(pocket);
  const depth = pocket.uniforms.panelDepth.value;
  assert.ok(Math.abs(depth - .018) < 1e-6);
  assert.match(pocket.vertexShader, /attribute vec2 panelSpan/);
  assert.match(pocket.fragmentShader, /halfPanel-abs\(seat\+shift\)/);
  assert.ok(!pocket.uniforms.gateBed.value);
  // The flake and its cavity share a single normal read. The local sky
  // correction must coexist with the panel shadow and the wall shelter.
  const surface = pocket.fragmentShader;
  assert.equal(surface.match(/texture2D\(normalMap,/g).length, 1);
  assert.match(surface, /float recess = \(relief\.a/);
  assert.match(surface, /reflectedLight\.indirectDiffuse \*= 1\.\+split\*clamp\([^;]*lipSky[^;]*recess/);
  assert.ok(surface.indexOf('float lipSky') > surface.indexOf('#include <lights_fragment_end>'));
  assert.ok(surface.indexOf('float lipSky') < surface.indexOf('float openSky'));
  let panelVertices = 0;
  for (const [i, panel] of panels.entries()) {
    const [floor, side, end, ...trim] = panel.children;
    assert.equal(floor.material, seat);
    for (const part of [side, end, ...trim]) assert.ok(!part.geometry.attributes.panelSpan);
    const { panelSpan, uv, position, normal } = floor.geometry.attributes;
    assert.deepEqual(uv.array, panelUVs[i]);
    assert.equal(panelSpan.count, position.count);
    assert.equal(panelSpan.array.byteLength, 2 * position.count);
    panelVertices += position.count;
    // A single material supplies the depth to all 42 floors. The front
    // face UVs also have to retain the scale used by the ray projection.
    const face = floor.position.z + floor.geometry.boundingBox.max.z;
    for (const rim of [side, end]) {
      assert.ok(Math.abs(rim.position.z + rim.geometry.boundingBox.max.z - face - depth) < 1e-6);
    }
    const x = -(side.position.x + side.geometry.boundingBox.max.x);
    const y = -(end.position.y + end.geometry.boundingBox.max.y);
    for (let j = 0; j < position.count; j++) {
      assert.ok(Math.abs(x - panelSpan.getX(j) / 4000) <= .000126);
      assert.ok(Math.abs(y - panelSpan.getY(j) / 4000) <= .000126);
      if (normal.getZ(j) > .99) {
        assert.ok(Math.abs(uv.getX(j) * 2.7 - position.getX(j)) < 1e-6);
        assert.ok(Math.abs(uv.getY(j) * 2.7 - position.getY(j)) < 1e-6);
      }
    }
  }
  for (const { g } of originals.values()) assert.ok(!g.attributes.uv);
  detail(scene, maps.gateStone, compact);
  const batches = portal.children.filter(child => child.material === seat);
  assert.equal(batches.length, 1);
  assert.equal(batches[0].geometry.attributes.panelSpan.count, panelVertices);
  const decks = [];
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.map !== maps.bark) return;
    assert.equal(mesh.parent.parent, layers.completion, 'Only speculative upper-storey decks receive wood');
    const {position, deckMargin} = mesh.geometry.attributes;
    assert.equal(deckMargin.count,position.count);
    checkArea(mesh.geometry);
    // Opposing signed margins sum to the clear span at every vertex.
    const wide = deckMargin.getX(0) + deckMargin.getY(0);
    const deep = deckMargin.getZ(0) + deckMargin.getW(0);
    assert.ok(wide>4 && wide<5.2 && deep>4 && deep<5.2);
    for (let i=0; i<position.count; i++) {
      assert.ok(Math.abs(deckMargin.getX(i)+deckMargin.getY(i)-wide)<1e-5);
      assert.ok(Math.abs(deckMargin.getZ(i)+deckMargin.getW(i)-deep)<1e-5);
    }
    decks.push(mesh.material);
  });
  assert.equal(decks.length,2);
  assert.equal(decks[0],decks[1], 'Both decks share a single timber finish');
  // All four upper faces share one projection, including the arch
  // extrusion over the west door. Check the actual batched coordinates.
  scene.updateMatrixWorld(true);
  for (const [name,top,count] of [
    ['South tower upper storey and parapet',10.8,30],
    ['West tower reconstructed upper masonry',9.15,24],
  ]) {
    const upper=scene.getObjectByName(name), inverse=upper.matrixWorld.clone().invert();
    let projected=0;
    upper.traverse(mesh=>{
      if (!mesh.isMesh) return;
      const material=Array.isArray(mesh.material) ? mesh.material[1] : mesh.material;
      if (!material?.customProgramCacheKey().endsWith('|tower-walk')) return;
      const frame=inverse.clone().multiply(mesh.matrixWorld);
      const {position,normal,uv}=mesh.geometry.attributes;
      const p=new T.Vector3();
      for (let i=0;i<position.count;i++) {
        if (normal.getY(i)<.99) continue;
        p.fromBufferAttribute(position,i).applyMatrix4(frame);
        if (Math.abs(p.y-top)>.001) continue;
        assert.ok(Math.abs(uv.getX(i)*2.7-p.x)<1e-5 && Math.abs(uv.getY(i)*2.7+p.z)<1e-5);
        projected++;
      }
    });
    assert.equal(projected,count);
  }
  for (const [mesh, { g, points, normals }] of originals) {
    assert.ok(mesh.parent, 'The plinth has not been batched with fittings');
    assert.equal(mesh.geometry, g);
    assert.equal(g.attributes.uv.count, g.attributes.position.count);
    assert.deepEqual(g.attributes.position.array, points);
    assert.deepEqual(g.attributes.normal.array, normals);
    checkArea(g);
  }
  const shader = { ...T.ShaderLib.standard, uniforms: {} };
  portalContact(shader, true);
  assert.ok(shader.uniforms.gateBed.value);
  assert.ok(shader.fragmentShader.includes('#include <aomap_fragment>'));
  assert.match(shader.fragmentShader, /reflectedLight\.indirectDiffuse\s*\*=/);
  console.log((compact ? 'Compact' : 'Desktop') + ' verified nine separate beds after grouping, 375 UVs, two tower decks and walks, six portal receivers and 42 recessed panels.');
}
