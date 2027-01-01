// Trace the camera against the wall, tower and courtyard meshes and the market figures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chapters } from '../src/chapters.mjs';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('../../ogmore/threejs/package.json', root));
const { buildSync } = require('esbuild');
const T = require('three');
const bundle = buildSync({
  stdin: { contents: `
    export { route, viewpoint } from './src/routes.js';
    export { height } from './src/site.js';
    export { architecture } from './src/architecture.js';
    export { courtyard } from './src/courtyard.js';
    export { surface } from './src/finish.js';
    export { scenes, settlement } from '../../../scripts/living/company.js';
  `, resolveDir: fileURLToPath(root) },
  loader: { '.bin': 'binary' }, bundle: true, platform: 'node', target: 'es2020', packages: 'external', write: false,
});
const mod = {};
new Function('module', 'require', bundle.outputFiles[0].text)(mod, require);
const { route, viewpoint, height, architecture, courtyard, surface, scenes, settlement } = mod.exports;
const stops = chapters.map(c => c.key === 'ruins' ? 'entrance' : c.key);
const cells = new Map(), radius = .55, hz = 60;
const key = (x, z) => x * 1000 + z;

// Load the actual sellers and customers, including their position within
// each stall. The market is created lazily when the camera can see it.
globalThis.document = { body: { dataset: {} } };
globalThis.location = { search: '' };
const market = new T.Scene(), overhead = new T.PerspectiveCamera(60, 1, .08, 100);
overhead.position.set(3, 20, 0);
overhead.lookAt(3, 0, 0);
const stalls = scenes('newcastle', (x, n) => surface(x, -n)).filter(p => p.kind === 'bread' || p.kind === 'produce');
settlement(T, market, stalls, { lite: true })(overhead, 0, true);
const people = stalls.flatMap(({ label, role, guest }) => [role, guest].map(name =>
  market.getObjectByName(label).getObjectByName('Household · ' + name).getWorldPosition(new T.Vector3())));
assert.equal(people.length, 4);
// Allow 35 cm either side of each standing figure, up to 1.9 m high.
function marketGap({ x, y, z }) {
  return Math.min(...people.map(p => {
    const horizontal = Math.max(0, Math.hypot(x - p.x, z - p.z) - .35);
    const vertical = Math.max(0, p.y - y, y - p.y - 1.9);
    return Math.hypot(horizontal, vertical);
  }));
}

const report = {};
for (const [width, screen] of [[390,844],[320,568],[844,390],[1400,900]]) {
  for (let n = 1; n < stops.length; n++) {
    const from = stops[n - 1], to = stops[n];
    const forward = route(from, to, width, screen), reverse = route(to, from, width, screen);
    // Include the independent walk through the gateway as well as the guided tour.
    const marketPaths = from === 'ward' || to === 'ward'
      ? [forward, reverse, route(from, to, width, screen, false), route(to, from, width, screen, false)] : [];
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
      for (const path of marketPaths) {
        stats.marketGap = Math.min(stats.marketGap ?? Infinity, marketGap(path.sample(t).position));
      }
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
  if (stats.marketGap !== undefined) assert.ok(stats.marketGap >= radius, to + ' too close to a market figure');
}

const scene = new T.Scene();
const maps = Object.fromEntries(['path','gateStone','gateNormal','pores','bark'].map(k => [k, new T.Texture()]));
architecture(scene, maps);
courtyard(scene, maps);
scene.updateMatrixWorld(true);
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
