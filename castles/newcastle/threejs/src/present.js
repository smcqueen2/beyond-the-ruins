import * as T from 'three';
import { gateMaterials } from './gate-materials.js';
import { courses } from './facing.js';
import { gate, point, towerAngle } from './site.js';
import layout from './Layout.json';

// The entrance photographs and Cadw references are in evidence/README.md.
// These later additions stay separate from the medieval daylight bake.
const join = 3.15;
function local(parent, [x, z], angle = 0) {
  const group = new T.Group();
  group.position.set(x, 0, z);
  group.rotation.y = angle;
  parent.add(group);
  return group;
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const stone = new T.Mesh(geometry, surface);
  stone.position.set(x, y, z);
  stone.castShadow = stone.receiveShadow = true;
  parent.add(stone);
  return stone;
}

function block(parent, surface, x, y, z, w, h, d) {
  return mesh(parent, new T.BoxGeometry(w, h, d), surface, x, y, z);
}

// A solid broken wall, with a different line of stone on either face.
// Follow the crest in short, irregular runs of rubble and cap the cut.
function brokenWall(parent, stone, depth, bottom, profile, seed) {
  const last = profile[profile.length - 1];
  const left = profile[0][0], right = last[0];
  const height = x => {
    const index = profile.findIndex(([end]) => x <= end);
    if (index <= 0) return index < 0 ? last[1] : profile[0][1];
    const [x0, y0] = profile[index - 1], [x1, y1] = profile[index];
    return T.MathUtils.lerp(y0, y1, (x - x0) / (x1 - x0));
  };
  const shape = new T.Shape();
  shape.moveTo(left, bottom);
  for (const [x, y] of profile) shape.lineTo(x, y);
  shape.lineTo(right, bottom);
  mesh(parent, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), stone.mortar, 0, 0, -depth);
  for (const side of [1, -1]) {
    const face = side === 1 ? parent : local(parent, [0, -depth], Math.PI);
    // 'runs' needs corresponding endpoints at both heights. Bound each
    // strip independently so that a dip never bridges two peaks.
    for (let i = 1; i < profile.length; i++) {
      let [a, lo] = profile[i - 1], [b, hi] = profile[i];
      if (side < 0) [a, lo, b, hi] = [-b, hi, -a, lo];
      courses(face, stone.rubble, {
        left: a, right: b, bottom, top: Math.max(lo, hi), kind: 'gateRubble',
        seed: seed + i * 133 + side, surface: () => 0,
        runs(y) {
          if (y <= Math.min(lo, hi)) return [[a, b]];
          const cut = T.MathUtils.lerp(a, b, (y - lo) / (hi - lo));
          return [lo > hi ? [a, cut] : [cut, b]];
        },
      });
    }
  }
  const cap = local(parent, [0, 0]);
  cap.rotation.x = -Math.PI / 2;
  courses(cap, stone.core, {
    left, right, bottom: 0, top: depth, kind: 'rubbleCrown', seed,
    surface: (x, z) => height(x) + .06 * Math.sin(seed + 7.2 * x + 4 * z),
  });
}

function southTower(parent, stone) {
  const tower = layout.plan.towers[0];
  const shell = local(parent, point(tower.centre), towerAngle(tower));
  const w = tower.width / 2, z = tower.length / 2;
  const [south, east, north, west] = tower.wallDepths;
  const face = local(shell, [0, z]);
  // The large opening in the surviving south wall belongs to the domestic
  // conversion. Leave a real aperture through the thickness of the wall.
  const sill = 4.22, lintel = 5.74, half = .71;
  for (const [a, b, low, high] of [[-w, w, join, sill], [-w, -half, sill, lintel], [half, w, sill, lintel]]) {
    block(face, stone.mortar, (a + b) / 2, (low + high) / 2, -south / 2, b - a, high - low, south);
    courses(face, stone.rubble, { left: a, right: b, bottom: low, top: high,
      kind: 'gateRubble', seed: Math.round(1180 + a * 31 + low * 13), surface: () => 0 });
  }
  for (const side of [-1, 1]) for (let row = 0; row < 6; row++) {
    const h = (lintel - sill) / 6;
    block(face, stone.wardDressings[row % 3], side * (half + .072), sill + (row + .5) * h,
      -.17, .18, h - .009, .4);
  }
  for (const y of [sill - .06, lintel + .06]) {
    block(face, stone.sutton[2], 0, y, -.17, 1.86, .13, .42);
  }
  brokenWall(face, stone, south, lintel, [
    [-w, 6.04], [-3.1, 6.31], [-2.16, 6.48], [-1.78, 7.05], [-.53, 7.13],
    [.19, 7.38], [1.33, 7.52], [2.81, 7.33], [3.26, 7.08], [w, 7.27],
  ], 1582);
  const rear = -z + north, front = z - south;
  for (const side of [-1, 1]) {
    const edge = local(shell, [side * w, z - south / 2], side * Math.PI / 2);
    courses(edge, stone.rubble, {
      left: -south / 2, right: south / 2, bottom: join, top: side > 0 ? 7.27 : 6.04,
      kind: 'gateRubble', seed: 1544 + side, surface: () => 0,
    });
  }
  brokenWall(local(shell, [w, 0], Math.PI / 2), stone, east, join, [
    [-front, 7.27], [-.83, 7.19], [.55, 6.9], [1.35, 5.96], [-rear, 4.65],
  ], 1593);
  brokenWall(local(shell, [-w, 0], -Math.PI / 2), stone, west, join, [
    [rear, 3.58], [-1.2, 4.1], [.38, 5.56], [front, 6.04],
  ], 1596);
  brokenWall(local(shell, [0, -z], Math.PI), stone, north, join, [
    [-w, 4.65], [-2.78, 4.02], [-1.14, 3.27], [1.3, 3.38], [w, 3.58],
  ], 1599);
}

export function present(scene, maps) {
  const stone = gateMaterials(maps);
  const ruins = local(scene, [0, 0]);
  const access = local(scene, gate.position, gate.angle);
  ruins.name = 'Broken south curtain and converted tower';
  access.name = 'Modern entrance steps and open gate';
  southTower(ruins, stone);
  const south = local(ruins, gate.position, gate.angle);
  const portal = local(south, [0, gate.depth / 2]);
  brokenWall(portal, stone, gate.depth, gate.threshold + 5.5, [
    [-3.67, 7.04], [-2.77, 6.98], [-2, 6.46], [-1.28, 6.29],
    [.09, 5.68], [.94, 5.72], [1.83, 5.97], [2.55, 5.94],
  ], 1144);
  brokenWall(portal, stone, gate.depth, layout.plan.curtain[0][0][2], [
    [2.55, 5.94], [3.11, 6.11], [3.95, 6.85], [4.69, 6.87],
    [6.39, 6.37], [8.12, 6.21], [10.2, 6.04], [12.78, 6.29], [14.1, 5.89], [15, 4.74],
  ], 1186);
  // Eight modern treads sit just above the provisional medieval grade.
  // The slope steepens towards the foot of the steps. Fit each tread
  // to the grade so the grass stays below the stone at the inner edge.
  const edges = [1.06, 1.58, 1.95, 2.28, 2.59, 2.88, 3.17, 3.46, 3.74];
  const rise = .14;
  const stairs = local(access, [0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = edges[i], b = edges[i + 1];
    block(stairs, stone.paving[i % 4], 0, gate.threshold - i * rise - .18, (a + b) / 2,
      1.91, .36, b - a - .005);
  }
  const leaves = [];
  for (const side of [-1, 1]) {
    block(stairs, stone.sutton[2], side * 1.01, -.45, 2.40, .12, .39, 2.90).rotation.x = Math.atan(.427);
    const leaf = local(access, [side * .98, -.08], side * .22);
    leaves.push(leaf);
    const iron = new T.MeshStandardMaterial({ color: '#2e3935', roughness: .74, metalness: .41 });
    for (let i = 0; i <= 10; i++) block(leaf, iron, 0, 1.51, -.61 + i * .122, .034, 2.7, .034);
    for (const y of [.34, 1.17, 2.69]) block(leaf, iron, 0, y, 0, .055, .064, 1.29);
  }
  return { ruins, access, join, leaves, stairs, weathering: { value: 1 } };
}
