// Trace the actual camera against the wall, tower and courtyard meshes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chapters } from '../src/chapters.mjs';
import { cast } from '../../../../scripts/living/cast.mjs';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('../../ogmore/threejs/package.json', root));
const { buildSync } = require('esbuild');
const T = require('three');
const bundle = buildSync({
  stdin: { contents: `
    export { route, viewpoint } from './src/routes.js';
    export { height, point } from './src/site.js';
    export { default as layout } from './src/Layout.json';
    export { architecture } from './src/architecture.js';
    export { courtyard } from './src/courtyard.js';
  `, resolveDir: fileURLToPath(root) },
  loader: { '.bin': 'binary' }, bundle: true, platform: 'node', target: 'es2020', packages: 'external', write: false,
});
const mod = {};
new Function('module', 'require', bundle.outputFiles[0].text)(mod, require);
const { route, viewpoint, height, point, layout, architecture, courtyard } = mod.exports;
const stops = chapters.map(c => c.key === 'ruins' ? 'entrance' : c.key);
const cells = new Map(), radius = .55, hz = 60;
const key = (x, z) => x * 1000 + z;
const report = {};
// The bread customer is placed by company.js in local stall coordinates.
// The household isn't part of the static triangle checks below.
const [, stallEast, stallNorth, yaw] = cast.newcastle.find(row => Array.isArray(row) && row[0].startsWith('bread:'));
const customer = new T.Vector3(.86, 0, 1.31)
  .applyAxisAngle(new T.Vector3(0, 1, 0), T.MathUtils.degToRad(yaw))
  .add(new T.Vector3(stallEast, 0, -stallNorth));
for (const [width, screen] of [[390,844],[320,568],[844,390],[1400,900]]) {
  const { position, target } = viewpoint('ward', width, screen, true);
  const heading = target.sub(position).setY(0).normalize();
  assert.ok(customer.clone().sub(position).dot(heading) < -.6, 'Keep the bread customer behind the ward camera');
  for (let n = 1; n < stops.length; n++) {
    const from = stops[n - 1], to = stops[n];
    const forward = route(from, to, width, screen), reverse = route(to, from, width, screen);
    const { seconds, sample } = forward;
    assert.equal(seconds, reverse.seconds);
    assert.deepEqual(sample(0), viewpoint(from, width, screen, true));
    assert.deepEqual(sample(seconds), viewpoint(to, width, screen, true));
    if (to === 'bluff') {
      const mid = sample(seconds / 2);
      assert.ok(mid.target.z > mid.position.z, 'The north circuit must face the castle');
    }
    const stats = report[to] ??= { seconds, peakSpeed:0, peakPan:0, minHeight:Infinity };
    let prev, last;
    for (let i = 0; i <= hz * seconds; i++) {
      const t = i / hz;
      const { position, target, fov } = sample(t);
      const heading = target.clone().sub(position).normalize();
      assert.ok(fov > 35 && fov < 105 && heading.length() > .99 && Math.abs(heading.y) < .989);
      assert.ok(reverse.sample(seconds - t).position.distanceTo(position) < 1e-6);
      if (prev) {
        const speed = position.distanceTo(prev) * hz;
        const pan = T.MathUtils.radToDeg(heading.angleTo(last)) * hz;
        if (i === 1 || i === hz * seconds) assert.ok(speed < .15 && pan < 1, to + ' starts or stops abruptly');
        stats.peakSpeed = Math.max(stats.peakSpeed, speed);
        stats.peakPan = Math.max(stats.peakPan, pan);
      }
      const { x, y, z } = position;
      stats.minHeight = Math.min(stats.minHeight, y - height(x, z));
      const cell = key(Math.floor(x), Math.floor(z));
      if (!cells.has(cell)) cells.set(cell, []);
      cells.get(cell).push({ to, t, position });
      prev = position;
      last = heading;
    }
  }
}
console.table(report);
for (const [to, stats] of Object.entries(report)) {
  assert.ok(stats.peakSpeed < 20 && stats.peakPan < 40 && stats.minHeight > .7, to);
}

const scene = new T.Scene();
const maps = Object.fromEntries(['path','gateStone','gateNormal','pores','bark'].map(k => [k, new T.Texture()]));
const { footings } = architecture(scene, maps);
const yard = courtyard(scene, maps);
scene.updateMatrixWorld(true);

// Compare the physical buildings with the original survey, independently of
// the chapter captions. No new volume should be on the modern layer.
const buildings = yard.getObjectByName('Interpreted courtyard buildings');
const [north, hall, remnant] = buildings.children;
const traces = layout.plan.footings;
assert.equal(footings.children.length, 3);
assert.equal(buildings.children.length, 3);
function ray(group, origin, direction, far) {
  return new T.Raycaster(origin, direction.normalize(), 0, far).intersectObject(group, true);
}
function crest(group, p) {
  const [x,z] = point(p);
  const hit = ray(group, new T.Vector3(x,12,z), new T.Vector3(0,-1,0), 16)[0];
  assert.ok(hit, 'Missing structure over plan point '+p);
  return hit.point.y-height(x,z);
}
assert.ok(crest(north,[710,470])>3);
assert.ok(crest(hall,[818,680])>5);
assert.ok(crest(remnant,[719,829])<1);
const gap = traces[1].runs[0].axis.at(-1), next = traces[1].runs[1].axis[0];
const [doorX,doorZ] = point([(gap[0]+next[0])/2,(gap[1]+next[1])/2]);
const across = new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld);
const along = new T.Vector3(1,0,0).transformDirection(hall.matrixWorld);
const threshold = new T.Vector3(doorX,hall.position.y+1.45,doorZ).addScaledVector(across,-1);
for (const offset of [-1.1,0,1.1]) {
  const hits = ray(hall,threshold.clone().addScaledVector(along,offset),across,2);
  assert.equal(hits.length===0,offset===0,'A clear doorway between two solid wall panels');
}
console.log('Both roofs, the low return and the west doorway match their plan locations.');
const face = new T.Triangle(), near = new T.Vector3(), matrix = new T.Matrix4();
const { a, b, c } = face;
// At less than 20 m/s the eye can move at most 17 cm between any point
// and its nearest 60 Hz sample. The near clip plane is 8 cm away.
function check(mesh) {
  const { index, attributes: { position } } = mesh.geometry;
  const vertex = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    vertex(a, i);
    vertex(b, i + 1);
    vertex(c, i + 2);
    const low = Math.min(a.y,b.y,c.y) - radius, high = Math.max(a.y,b.y,c.y) + radius;
    const x1 = Math.min(a.x,b.x,c.x) - radius, x2 = Math.max(a.x,b.x,c.x) + radius;
    const z1 = Math.min(a.z,b.z,c.z) - radius, z2 = Math.max(a.z,b.z,c.z) + radius;
    for (let x = Math.floor(x1); x <= x2; x++) for (let z = Math.floor(z1); z <= z2; z++) {
      const candidates = cells.get(key(x,z));
      if (!candidates) continue;
      for (const { position: p, to, t } of candidates) {
        if (p.y > high || p.y < low || p.x < x1 || p.x > x2 || p.z < z1 || p.z > z2) continue;
        face.closestPointToPoint(p,near);
        assert.ok(near.distanceTo(p) >= radius, to + ' at ' + t + 's too close to ' + mesh.name);
      }
    }
  }
}
scene.traverse(mesh => {
  if (!mesh.isMesh) return;
  if (!mesh.isInstancedMesh) { matrix.copy(mesh.matrixWorld); check(mesh); return; }
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    matrix.premultiply(mesh.matrixWorld);
    check(mesh);
  }
});
console.log('All seven moves passed in both directions at four sizes.');
