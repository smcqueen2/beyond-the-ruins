import * as T from 'three';
import layout from './Layout.json';
import { gate, height, point, towerAngle } from './site.js';
import { courses } from './facing.js';
import { gateMaterials } from './gate-materials.js';

const { plan } = layout;
const palette = {};

function material(colour, maps = {}) {
  return new T.MeshStandardMaterial({ color: colour, roughness: 0.92, ...maps });
}

function add(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, surface);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function frame(parent, name, [x, z], angle = 0, y = 0) {
  const group = new T.Group();
  group.name = name;
  group.position.set(x, y, z);
  group.rotation.y = angle;
  parent.add(group);
  return group;
}

// Texture scale is metric on the large stone surfaces.
function box(parent, surface, x, y, z, w, h, d) {
  const shape = new T.BoxGeometry(w, h, d);
  const uv = shape.attributes.uv;
  const dimensions = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = dimensions[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * u + x + z) / 2.7, (uv.getY(i) * v + y) / 2.7);
  }
  return add(parent, shape, surface, x, y, z);
}

function extruded(parent, outline, depth, z, surface, bevel = 0) {
  const shape = new T.Shape();
  shape.moveTo(...outline[0]);
  for (const pair of outline.slice(1)) shape.lineTo(...pair);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth, bevelEnabled: Boolean(bevel), bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  });
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.7, uv.getY(i) / 2.7);
  return add(parent, geometry, surface, 0, 0, z);
}

function dressedBlock(parent, surface, x, y, z, w, h, d, bevel = 0.006) {
  const a = w / 2 - bevel, b = h / 2 - bevel;
  const clip = Math.min(a, b) * 0.23;
  const stone = extruded(parent, [[-a + clip, -b], [a - clip, -b], [a, -b + clip],
    [a, b - clip], [a - clip, b], [-a + clip, b], [-a, b - clip], [-a, -b + clip]],
  d - 2 * bevel, z - d / 2 + bevel, surface, bevel);
  stone.position.x = x;
  stone.position.y = y;
  return stone;
}

function roundBand(parent, surface, centreY, centreZ, r, thickness, start = 0, sweep = Math.PI, sections = 48) {
  const geometry = new T.TorusGeometry(r, thickness, 10, sections, sweep);
  const mesh = add(parent, geometry, surface, 0, centreY, centreZ);
  mesh.rotation.z = start;
}

function archProfile(halfOpening, spring, rise) {
  const radius = (halfOpening ** 2 + rise ** 2) / (2 * rise);
  return [radius, spring + rise - radius];
}

function archWall(parent, surface, width, bottom, top, halfOpening, spring, rise, depth, z, offset = 0) {
  const [radius, centreY] = archProfile(halfOpening, spring, rise);
  const outline = [[-width / 2, bottom], [offset - halfOpening, bottom]];
  for (let i = 0; i <= 24; i++) {
    const x = halfOpening * (2 * i / 24 - 1);
    outline.push([x + offset, centreY + Math.sqrt(radius ** 2 - x ** 2)]);
  }
  outline.push([offset + halfOpening, bottom], [width / 2, bottom], [width / 2, top], [-width / 2, top]);
  extruded(parent, outline, depth, z, surface);
  return [centreY, radius, Math.acos(halfOpening / radius)];
}

function ringStones(parent, { centre, radius, from, to, width, z, depth, count, stones,
  decorated = false, worked = false, roll = 0 }) {
  const polar = (r, a) => [r * Math.cos(a), centre + r * Math.sin(a)];
  for (let i = 0; i < count; i++) {
    const joint = worked ? 0.006 / radius : 0.0013;
    const attack = boundary => worked && boundary > 0 && boundary < count ?
      Math.sin(boundary * 41.23) * 0.09 / count : 0;
    const a = T.MathUtils.lerp(from, to, i / count + attack(i)) + joint;
    const b = T.MathUtils.lerp(from, to, (i + 1) / count + attack(i + 1)) - joint;
    const middle = (a + b) / 2;
    const surface = stones[(i * 7 + Math.floor(i / 4)) % stones.length];
    const shoulder = worked ? width + 0.017 * Math.sin(i * 2.33) : width;
    const outline = [polar(radius, a), polar(radius + shoulder, a), polar(radius + shoulder, middle),
      polar(radius + shoulder, b), polar(radius, b), polar(radius, middle)];
    const faceDepth = depth + (worked ? 0.007 : 0.004) * Math.sin(i * 23);
    extruded(parent, outline, faceDepth, z, surface, worked ? 0.003 : 0);
    if (roll) roundBand(parent, surface, centre, z + faceDepth - 0.039,
      radius + 0.005, roll, a, b - a, 4);
    if (decorated) {
      const [x, y] = polar(radius + width * 0.53, middle);
      carvedPanel(parent, x, y, z + faceDepth + 0.004, middle - Math.PI / 2,
        (b - a) * (radius + width * 0.55) * 0.96, width * 0.82, surface);
    }
  }
}

function carvedPanel(parent, x, y, z, angle, width, length, surface) {
  const panel = frame(parent, 'Recess and pellet rib', [x, z], 0, y);
  panel.rotation.z = angle;
  const relief = 0.030;
  const border = Math.min(width * 0.24, 0.041);
  const innerWidth = width - 2 * border;
  dressedBlock(panel, palette.gateway.pocket, 0, 0, 0.006, innerWidth, length - 0.040, 0.012, 0.003);
  for (const sign of [-1, 1]) {
    dressedBlock(panel, surface, sign * (width - border) / 2, 0, relief / 2, border, length, relief, 0.004);
    dressedBlock(panel, surface, 0, sign * (length - 0.028) / 2, relief / 2,
      innerWidth, 0.028, relief, 0.003);
  }
  for (const dot of [-1, 0, 1]) {
    const bead = add(panel, pellet, surface, (width - border) / 2, dot * length * 0.24, relief - 0.001);
    bead.scale.set(1, 1.05, 0.70);
  }
}

let pellet;

function gradeAgainst(face) {
  face.updateWorldMatrix(true, false);
  const matrix = face.matrixWorld.elements;
  return x => height(matrix[12] + x * matrix[0], matrix[14] + x * matrix[2]) - matrix[13];
}

function surroundEdges(y) {
  const { outerRadius, outerRing, spring, ashlarEdges } = gate;
  if (y >= spring + outerRadius + outerRing + 0.10) return [0, 0];
  const radius = outerRadius + outerRing + 0.12;
  const round = Math.sqrt(Math.max(0, radius * radius - Math.max(0, y - spring) ** 2));
  const shoulder = 1 - T.MathUtils.smoothstep(y, spring + 0.31, spring + radius);
  const stitch = 0.13 * Math.sin(Math.floor(y / 0.24) * 2.45) * shoulder;
  return ashlarEdges.map(edge => Math.sign(edge) * (T.MathUtils.lerp(round, Math.abs(edge), shoulder) + stitch));
}

function gateway(base, completion) {
  const { clearWidth, spring, rise, outerRadius: outer, outerRing, recess, ashlarEdges } = gate;
  const portal = frame(base, 'Romanesque south gateway', gate.position, gate.angle, gate.threshold);
  const upper = frame(completion, 'Masonry above the south gateway', gate.position, gate.angle, gate.threshold);
  const half = clearWidth / 2;
  const front = gate.depth / 2;
  const backset = front - recess;
  const coreTop = 5.5;
  const finish = palette.gateway;
  const [radius, centre] = archProfile(half, spring, rise);
  const angle = Math.acos(half / radius);
  archWall(portal, finish.mortar, gate.span, -1.5, coreTop,
    half + 0.012, spring + 0.011, rise, gate.depth - recess, -front);
  archWall(portal, finish.mortar, gate.span, -1.5, coreTop,
    outer, spring, outer, recess, backset);

  // The tympanum and its low segmental doorway sit behind the round order.
  const roundWidth = (r, y) => Math.sqrt(Math.max(0, r * r - Math.max(0, y - spring) ** 2));
  const decoratedHead = radius + 0.207;
  const tympanum = { left: -outer, right: outer, bottom: spring, top: spring + outer,
    surface: () => backset + 0.008, kind: 'gateAshlar', seed: 1191, breaks: [centre + decoratedHead] };
  courses(portal, finish.tympanum, { ...tympanum, runs: y => {
    const reach = roundWidth(outer, y);
    const hole = Math.min(reach, Math.sqrt(Math.max(0, decoratedHead ** 2 - (y - centre) ** 2)));
    return [[-reach, -hole], [hole, reach]];
  } });
  // Below springing the stepped wall returns into the recessed jamb.
  courses(portal, finish.ashlar, { ...tympanum, bottom: 0, top: spring, seed: 3663, breaks: [],
    runs: () => [[-outer, -half], [half, outer]] });

  const ring = outer + outerRing;
  courses(portal, finish.ashlar, {
    left: ashlarEdges[0] - 0.17, right: ashlarEdges[1] + 0.17, bottom: -0.27, top: spring + ring + 0.10,
    surface: () => front + 0.003, kind: 'gateAshlar', seed: 6301, ground: gradeAgainst(portal),
    runs: y => {
      const [left, right] = surroundEdges(y);
      const opening = y <= spring ? outer : roundWidth(ring, y);
      return [[left, -opening], [opening, right]];
    },
  });
  const gateRubble = (parent, bottom, top) => courses(parent, finish.rubble, {
    left: -gate.span / 2, right: gate.span / 2, bottom, top, surface: () => front,
    seed: 4319 + Math.round(bottom * 100), kind: 'gateRubble', ground: gradeAgainst(parent),
    runs: y => {
      const [left, right] = surroundEdges(y);
      return [[-gate.span / 2, Math.max(-gate.span / 2, left)],
        [Math.min(gate.span / 2, right), gate.span / 2]];
    },
  });
  gateRubble(portal, -0.10, coreTop);

  ringStones(portal, { centre: spring, radius: outer + 0.008, from: 0, to: Math.PI,
    width: outerRing, z: front - 0.038, depth: 0.082, count: 23, stones: finish.sutton, worked: true, roll: 0.050 });
  roundBand(portal, finish.sutton[2], spring, front - 0.034, outer + 0.091, 0.016);

  ringStones(portal, { centre, radius: radius + 0.009, from: angle, to: Math.PI - angle,
    width: 0.21, z: backset - 0.04, depth: 0.079, count: 16, stones: finish.sutton, decorated: true, worked: true });
  roundBand(portal, finish.sutton[1], centre, backset + 0.035,
    radius + 0.024, 0.020, angle, Math.PI - 2 * angle);

  for (const side of [-1, 1]) {
    const shafts = outer - 0.025;
    for (let row = 0; row < 13; row++) {
      const h = (spring - 0.19) / 13;
      const y = 0.12 + (row + 0.5) * h;
      const surface = finish.sutton[(row * 3 + (side > 0 ? 1 : 0)) % finish.sutton.length];
      dressedBlock(portal, surface, side * (half + 0.119), y, backset + 0.023, 0.227, h - 0.005, 0.073);
      carvedPanel(portal, side * (half + 0.118), y, backset + 0.061, side * Math.PI / 2, h * 0.88, 0.169, surface);
    }
    const trunkHeight = spring - 0.44;
    for (let row = 0; row < 7; row++) {
      const h = trunkHeight / 7;
      add(portal, new T.CylinderGeometry(0.080 + (6 - row) * 0.002, 0.083 + (6 - row) * 0.002, h - 0.004, 20),
        finish.sutton[row % 3], shafts * side, 0.21 + (row + 0.5) * h, front - 0.038);
    }
    dressedBlock(portal, finish.sutton[2], shafts * side, 0.062, front - 0.034, 0.32, 0.124, 0.29);
    add(portal, new T.CylinderGeometry(0.10, 0.139, 0.098, 16),
      finish.sutton[0], shafts * side, 0.163, front - 0.038);
    add(portal, new T.CylinderGeometry(0.135, 0.083, 0.14, 12),
      finish.sutton[0], shafts * side, spring - 0.19, front - 0.036);
    dressedBlock(portal, finish.sutton[1], shafts * side, spring - 0.074, front - 0.036, 0.29, 0.078, 0.29);
    for (const curl of [-1, 1]) {
      add(portal, new T.TorusGeometry(0.041, 0.012, 7, 18, Math.PI * 1.72), finish.sutton[1],
        shafts * side + curl * 0.074, spring - 0.133, front + 0.096).rotation.z = curl > 0 ? Math.PI : 0;
      add(portal, pellet, finish.sutton[2],
        shafts * side + curl * 0.074, spring - 0.133, front + 0.104);
    }
  }

  // Ward-side dressing is a plain low arch with full-depth jambs.
  const rear = frame(portal, 'Ward-side stone facing', [0, -front], Math.PI);
  const rearUpper = frame(upper, 'Ward-side stone facing above the portal', [0, -front], Math.PI);
  const rearCut = y => {
    const reach = y <= spring ? half + 0.22 : Math.sqrt(Math.max(0, (radius + 0.24) ** 2 - (y - centre) ** 2));
    return [-reach, reach];
  };
  towerCourseBands(rear, gate.span, -0.30, coreTop, 6299, rearCut, [spring],
    { material: finish.wardRubble, kind: 'gateRubble' });
  const reveal = backset + front;
  for (const [index, [start, stop]] of [[0, 0.29], [0.29, 0.65], [0.65, 1]].entries()) {
    ringStones(portal, { centre, radius: radius + 0.006, from: angle, to: Math.PI - angle,
      width: index === 0 ? 0.24 : 0.15, z: -front + start * reveal + (index === 0 ? -0.024 : 0.003),
      depth: (stop - start) * reveal - 0.004, count: 12, stones: finish.wardDressings, worked: true });
  }
  for (const sign of [-1, 1]) {
    const beds = [0, 0.29, 0.58, 0.94, 1.18, 1.54, 1.88, 2.13, 2.52, spring];
    for (let i = 0; i < beds.length - 1; i++) {
      const lo = beds[i], hi = beds[i + 1];
      const joint = i % 2 === 0 ? 0.49 : 0.63;
      for (const [start, stop] of [[-0.023, joint], [joint + 0.006, reveal]]) {
        const width = start < 0 ? (i % 2 === 0 ? 0.29 : 0.248) : 0.13;
        dressedBlock(portal, finish.wardDressings[i % 3], sign * (half + width / 2 + 0.001), (lo + hi) / 2,
          -front + (start + stop) / 2, width, hi - lo - 0.006, stop - start, 0.004);
      }
    }
  }
  const divisions = [[-half, -0.49, 0.36, half], [-half, -0.74, -0.07, 0.57, half], [-half, -0.31, 0.43, half]];
  for (const [row, [start, stop]] of [[-front - 0.08, -0.35], [-0.35, 0.36], [0.36, front + 0.09]].entries()) {
    const edges = divisions[row];
    for (let i = 0; i + 1 < edges.length; i++) {
      const lo = edges[i], hi = edges[i + 1];
      dressedBlock(portal, finish.paving[(row + i) % 4], (lo + hi) / 2,
        -0.058 - 0.002 * (row % 2), (start + stop) / 2, hi - lo - 0.007, 0.116, stop - start - 0.006);
    }
  }
  const deck = 7.05 - gate.threshold;
  box(upper, finish.mortar, 0, (coreTop + deck) / 2, 0, gate.span, deck - coreTop, gate.depth);
  gateRubble(upper, coreTop, deck);
  towerCourseBands(rearUpper, gate.span, coreTop, deck, 14391, undefined, undefined,
    { material: finish.wardRubble, kind: 'gateRubble' });
  parapet(upper, gate.span, deck, front - 0.22);
}

function masonryTop(parent, length, depth, elevation, z, seed,
  { kind = 'rubbleCrown', stone = palette.gateway.core, runs } = {}) {
  const top = frame(parent, kind === 'rubbleCrown' ? 'Exposed rubble crown' : 'Fitted stone capping', [0, z]);
  top.rotation.x = -Math.PI / 2;
  const crest = typeof elevation === 'function' ? elevation : () => elevation;
  courses(top, stone, {
    left: -length / 2, right: length / 2, bottom: -depth / 2, top: depth / 2,
    kind, seed, runs, ground: () => -2,
    surface: (x, y) => crest(x) + (kind === 'rubbleCrown' ?
      0.022 * Math.sin(seed * 0.027 + x * 6.8 + y * 4.3) + 0.013 * Math.sin(x * 12.1 - y * 13.3) :
      kind === 'coping' ? -Math.abs(y) * 0.041 : 0),
  });
}

function wallWalk(parent, length, depth, y, seed) {
  box(parent, palette.gateway.mortar, 0, y + 0.01, 0, length, 0.085, depth + 0.045);
  masonryTop(parent, length, depth + 0.034, y + 0.048, 0, seed,
    { kind: 'paving', stone: palette.gateway.coping });
}

function parapet(parent, length, deck, z) {
  box(parent, palette.gateway.mortar, 0, deck + 0.29, z, length, 0.58, 0.49);
  box(parent, palette.gateway.wardDressings[0], 0, deck + 0.59, z, length, 0.064, 0.55);
  const count = Math.max(1, Math.round(length / 2.3));
  const pitch = length / count;
  const merlons = [];
  const seed = Math.abs(Math.round(length * 101 + z * 141 + parent.position.z * 817 + parent.position.x * 397)) + 1615;
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + 0.5) * pitch;
    const w = Math.min(1.14, pitch * 0.61);
    merlons.push([x - w / 2, x + w / 2]);
    box(parent, palette.gateway.mortar, x, deck + 0.95, z, w, 0.68, 0.47);
    box(parent, palette.gateway.wardDressings[0], x, deck + 1.29, z, w + 0.09, 0.066, 0.54);
  }
  for (const side of [-1, 1]) {
    const face = frame(parent, 'Parapet masonry courses', [0, z + side * 0.245], side === 1 ? 0 : Math.PI, deck);
    const runs = side === 1 ? merlons : merlons.map(([a, b]) => [-b, -a]).reverse();
    courses(face, palette.gateway.wardRubble, {
      left: -length / 2, right: length / 2, bottom: 0, top: 0.58,
      kind: 'gateRubble', seed: seed + side, surface: () => 0,
    });
    courses(face, palette.gateway.ashlar, {
      left: -length / 2, right: length / 2, bottom: 0.62, top: 1.278,
      kind: 'gateAshlar', seed: seed + side * 3, surface: () => -0.008, runs: () => runs,
    });
  }
  const capping = { kind: 'coping', stone: palette.gateway.coping };
  masonryTop(parent, length, 0.55, deck + 0.619, z, seed + 5, capping);
  masonryTop(parent, length, 0.54, deck + 1.321, z, seed + 7,
    { ...capping, runs: () => merlons.map(([a, b]) => [a - 0.045, b + 0.045]) });
}

function batteredFace(parent, length, bottom, rise, depth, projection, surface) {
  // Extrusion in the run direction of the wall, with a wider exterior at its foot.
  const outline = new T.Shape();
  outline.moveTo(-depth / 2, bottom);
  outline.lineTo(depth / 2 + projection, bottom);
  outline.lineTo(depth / 2, bottom + rise);
  outline.lineTo(-depth / 2, bottom + rise);
  outline.closePath();
  const geometry = new T.ExtrudeGeometry(outline, { depth: length, bevelEnabled: false });
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(length / 2, 0, 0);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.7, uv.getY(i) / 2.7);
  add(parent, geometry, surface);
}

function westCurtain(wall, upper, { joint, depth, low, batterTop, crest, deck, seed }) {
  const left = -joint / 2, right = joint / 2;
  const [a, b] = crest;
  const projection = 0.94;
  batteredFace(wall, joint + 0.16, low, batterTop - low, depth, projection, palette.gateway.mortar);
  extruded(wall, [[left, batterTop], [right, batterTop], [right, b], [left, a]],
    depth, -depth / 2, palette.gateway.mortar);
  extruded(upper, [[left, a], [right, b], [right, deck], [left, deck]],
    depth, -depth / 2, palette.gateway.mortar);
  masonryTop(wall, joint, depth - 0.08, x => T.MathUtils.lerp(a, b, (x - left) / joint), 0, seed + 19);
  wallWalk(upper, joint, depth, deck, seed + 21);
  parapet(upper, joint, deck, depth / 2 - 0.19);

  courses(wall, palette.gateway.plinth, {
    left, right, bottom: low, top: batterTop, kind: 'gatePlinth', seed, ground: gradeAgainst(wall),
    surface: (_, y) => depth / 2 + projection * (batterTop - y) / (batterTop - low),
  });
  const at = y => {
    if (a === b) return y < a ? right : left;
    return T.MathUtils.lerp(left, right, T.MathUtils.clamp((y - a) / (b - a), 0, 1));
  };
  const lower = y => a < b ? [at(y), right] : [left, at(y)];
  const higher = y => a < b ? [left, at(y)] : [at(y), right];
  for (const [parent, bottom, top, range, offset] of [
    [wall, batterTop, Math.max(a, b), lower, 1], [upper, Math.min(a, b), deck, higher, 3],
  ]) {
    courses(parent, palette.gateway.rubble, {
      left, right, bottom, top, seed: seed + offset, surface: () => depth / 2, runs: y => [range(y)],
      kind: 'gateRubble', ground: gradeAgainst(parent),
    });
    const ward = frame(parent, 'West curtain ward facing', [0, -depth / 2], Math.PI);
    courses(ward, palette.gateway.wardRubble, {
      left, right, bottom: offset === 1 ? low : bottom, top, seed: seed + offset + 1, surface: () => 0,
      kind: 'gateRubble', ground: gradeAgainst(ward),
      runs: y => {
        const [lo, hi] = range(y);
        return [[-hi, -lo]];
      },
    });
  }
}

function retainingPlinth(wall, { joint, depth, shoulder, projection, cornerProjection }, terrainAt) {
  const half = joint / 2;
  const outside = depth / 2;
  const count = Math.ceil(joint / 0.9);
  const step = joint / count;
  const toes = [];
  const widths = [];
  const positions = [], indices = [];
  const faces = 5;
  for (let i = 0; i <= count; i++) {
    const x = -half + i * step;
    const fromStart = 1 - T.MathUtils.smoothstep(x + half, 0, 2.3);
    const fromEnd = 1 - T.MathUtils.smoothstep(half - x, 0, 2.3);
    const gain = projection + (cornerProjection[0] - projection) * fromStart +
      (cornerProjection[1] - projection) * fromEnd;
    const z = outside + gain + 0.11;
    const ground = [terrainAt(x - 0.47, z), terrainAt(x, z), terrainAt(x + 0.47, z)];
    const toe = Math.min(shoulder - 0.92, ground.reduce((total, y) => total + y, 0) / ground.length + 0.10);
    toes.push(toe);
    widths.push(gain);
    positions.push(x, toe - 0.72, -outside, x, toe - 0.72, outside + gain,
      x, toe, outside + gain, x, shoulder, outside, x, shoulder, -outside);
    if (i === 0) continue;
    for (let j = 0; j < faces; j++) {
      const a = (i - 1) * faces + j;
      const b = (i - 1) * faces + (j + 1) % faces;
      indices.push(a, a + faces, b + faces, a, b + faces, b);
    }
  }
  for (let i = 1; i < faces - 1; i++) {
    const end = count * faces;
    indices.push(0, i + 1, i, end, end + i, end + i + 1);
  }
  const mesh = new T.BufferGeometry();
  mesh.setIndex(indices);
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  mesh.computeVertexNormals();
  add(wall, mesh, palette.gateway.mortar);
  const surface = (x, y) => {
    const u = T.MathUtils.clamp((x + half) / step, 0, count);
    const i = Math.min(Math.floor(u), count - 1);
    const t = u - i;
    const toe = T.MathUtils.lerp(toes[i], toes[i + 1], t);
    const projection = T.MathUtils.lerp(widths[i], widths[i + 1], t);
    // Match the diagonal of the backing triangles where adjacent toes differ.
    // Interpolating the slope as a single cross section can bury the facing.
    const diagonal = T.MathUtils.lerp(toes[i], shoulder, t);
    const gainAtDiagonal = widths[i] * (1 - t);
    if (y <= toe) return outside + projection;
    if (y < diagonal) return outside + T.MathUtils.lerp(projection, gainAtDiagonal, (y - toe) / (diagonal - toe));
    if (y >= shoulder) return outside;
    return outside + gainAtDiagonal * (shoulder - y) / (shoulder - diagonal);
  };
  return { surface, bottom: Math.min(...toes) - 0.72 };
}

function bluffCurtain(wall, upper, exposed, { joint, depth, shoulder, projection, cornerProjection, crest, deck, seed }, terrainAt) {
  const left = -joint / 2, right = joint / 2;
  const front = depth / 2;
  const { surface, bottom } = retainingPlinth(wall, { joint, depth, shoulder, projection, cornerProjection }, terrainAt);
  const line = crest.map(([fraction, y]) => [T.MathUtils.lerp(left, right, fraction), y]);
  extruded(wall, [[left, shoulder], [right, shoulder], ...[...line].reverse()], depth, -front, palette.gateway.mortar);
  extruded(upper, [...line, [right, deck], [left, deck]], depth, -front, palette.gateway.mortar);
  for (let i = 0; i < line.length - 1; i++) {
    const [start, a] = line[i], [end, b] = line[i + 1];
    const crown = frame(wall, 'Crest section', [(start + end) / 2, 0]);
    masonryTop(crown, end - start, depth - 0.08, x => T.MathUtils.lerp(a, b, x / (end - start) + 0.5),
      0, seed + 500 + i);
  }
  wallWalk(upper, joint, depth, deck, seed + 517);
  parapet(upper, joint, deck, front - 0.19);

  // The slope-facing masonry has lost its dressed skin on the east run.
  // The two surfaces share the same underlying retaining geometry.
  const finished = exposed ? upper : wall;
  const ground = x => terrainAt(x, surface(x, bottom));
  courses(finished, palette.gateway.plinth, {
    left, right, bottom, top: shoulder, surface, kind: 'gatePlinth', seed, ground,
  });
  if (exposed) {
    courses(exposed, palette.gateway.core, {
      left, right, bottom, top: shoulder, surface, seed: seed + 431, kind: 'exposedCore', ground,
    });
  }
  const inner = frame(wall, 'Bluff curtain ward facing', [0, -front], Math.PI);
  const innerUpper = frame(upper, 'Bluff curtain ward facing above the surviving fabric', [0, -front], Math.PI);
  for (let i = 0; i < line.length - 1; i++) {
    const [start, a] = line[i], [end, b] = line[i + 1];
    const at = y => T.MathUtils.lerp(start, end, T.MathUtils.clamp((y - a) / (b - a), 0, 1));
    const band = (y, lower) => {
      if (a === b) return (y < a) === lower ? [start, end] : [start, start];
      const before = (a > b) === lower;
      return before ? [start, at(y)] : [at(y), end];
    };
    for (const lower of [true, false]) {
      const top = lower ? Math.max(a, b) : deck;
      const base = lower ? shoulder : Math.min(a, b);
      const value = seed + 11 * i + (lower ? 1 : 6);
      const outer = lower ? finished : upper;
      courses(outer, palette.gateway.rubble, {
        left: start, right: end, bottom: base, top, seed: value, surface: () => front,
        runs: y => [band(y, lower)], kind: 'gateRubble', ground,
      });
      if (lower && exposed) {
        courses(exposed, palette.gateway.core, {
          left: start, right: end, bottom: base, top, seed: value + 429, surface: () => front,
          runs: y => [band(y, true)], kind: 'exposedCore', ground,
        });
      }
      const face = lower ? inner : innerUpper;
      courses(face, palette.gateway.wardRubble, {
        left: -end, right: -start, bottom: lower ? Math.min(shoulder, bottom + 1.0) : base, top,
        seed: value + 3, surface: () => 0, kind: 'gateRubble', ground: gradeAgainst(face),
        runs: y => {
          const [lo, hi] = band(y, lower);
          return [[-hi, -lo]];
        },
      });
    }
  }
}

function mitreCurtain(group, shift) {
  if (!shift) return;
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  const position = new T.Vector3();
  group.traverse(object => {
    if (!object.isMesh) return;
    const toRun = inverse.clone().multiply(object.matrixWorld);
    const toObject = toRun.clone().invert();
    const vertices = object.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      position.fromBufferAttribute(vertices, i).applyMatrix4(toRun);
      position.x = shift(position.x, position.z);
      position.applyMatrix4(toObject);
      vertices.setXYZ(i, position.x, position.y, position.z);
    }
    vertices.needsUpdate = true;
    object.geometry.computeVertexNormals();
    object.geometry.computeBoundingSphere();
    if (object.geometry.boundingBox) object.geometry.computeBoundingBox();
  });
}

function curtain(base, completion, strippedEast) {
  const depth = gate.depth;
  const deck = 7.05;
  for (const [chainIndex, chain] of plan.curtain.entries()) {
    for (let i = 0; i < chain.length - 1; i++) {
      const [a, b] = [point(chain[i]), point(chain[i + 1])];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const tangent = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
      const startMitre = chainIndex === 0 && i > 0 && i <= 3;
      const endMitre = chainIndex === 0 && i < 3;
      const startLap = startMitre || (chainIndex === 0 && i === 0) ? 0 : 0.275;
      const endLap = endMitre || chainIndex === 2 ? 0 : chainIndex === 0 && i === chain.length - 2 ? 1.02 : 0.275;
      const shift = (endLap - startLap) / 2;
      const position = [(a[0] + b[0]) / 2 + tangent[0] * shift, (a[1] + b[1]) / 2 + tangent[1] * shift];
      const yaw = Math.atan2(-tangent[1], tangent[0]);
      const key = 'Curtain ' + (chainIndex + 1) + '.' + (i + 1);
      const joint = length + startLap + endLap;
      const cornerSlope = ([x, z]) => {
        const span = Math.hypot(x, z);
        const normal = [-z / span, x / span];
        const along = tangent[0] * normal[0] + tangent[1] * normal[1];
        const across = -tangent[1] * normal[0] + tangent[0] * normal[1];
        return Math.abs(along) < 0.001 ? 0 : (1 - across) / along;
      };
      let mitre;
      if (startMitre || endMitre) {
        const before = startMitre ? point(chain[i - 1]) : a;
        const after = endMitre ? point(chain[i + 2]) : b;
        const from = startMitre ? cornerSlope([a[0] - before[0], a[1] - before[1]]) : 0;
        const to = endMitre ? cornerSlope([after[0] - b[0], after[1] - b[1]]) : 0;
        mitre = (x, z) => x + z * (
          from * (1 - T.MathUtils.smoothstep(x + joint / 2, 0, 3.5)) +
          to * (1 - T.MathUtils.smoothstep(joint / 2 - x, 0, 3.5))
        );
      }
      const wall = frame(base, key, position, yaw);
      const extension = frame(completion, key + ' upper courses and parapet', position, yaw);
      const bluff = chainIndex === 0 && plan.bluffCurtain.find(profile => profile.edge === i);
      if (bluff) {
        const exposed = bluff.side === 'east' ? frame(strippedEast, 'Exposed eastern wall core', position, yaw) : null;
        const terrainAt = (x, z) => {
          const u = mitre(x, z);
          return height(position[0] + tangent[0] * u - tangent[1] * z,
            position[1] + tangent[1] * u + tangent[0] * z);
        };
        const cornerProjection = i === 1 ? [0.94, 1.22] : [1.22, 0.94];
        bluffCurtain(wall, extension, exposed,
          { ...bluff, cornerProjection, joint, depth, deck, seed: 1591 + i * 211 }, terrainAt);
        mitreCurtain(wall, mitre);
        mitreCurtain(extension, mitre);
        if (exposed) mitreCurtain(exposed, mitre);
        continue;
      }
      const low = Math.min(height(...a), height(...position), height(...b)) - 1.62;
      const onWest = (chainIndex === 0 && i >= 3) || (chainIndex === 1 && i <= 1);
      if (onWest) {
        const crest = [chain[i][2], chain[i + 1][2]];
        const batterTop = Math.min(height(...position) + 1.12, Math.min(...crest) - 0.18);
        westCurtain(wall, extension, { joint, depth, low, batterTop, crest, deck, seed: 5809 + chainIndex * 17 + i * 4 });
        mitreCurtain(wall, mitre);
        mitreCurtain(extension, mitre);
        continue;
      }
      const batterTop = Math.min(height(...position) + 1.35, chain[i][2] - 0.25);
      const split = chain[i][2];
      const nearGate = (chainIndex === 0 && i === 0) || chainIndex === 2;
      const stone = palette.gateway.mortar;
      const projection = chainIndex === 2 ? 0.20 : 0.94;
      batteredFace(wall, joint + 0.16, low, batterTop - low, depth, projection, stone);
      box(wall, stone, 0, (batterTop + split) / 2, 0, joint, split - batterTop, depth);
      box(extension, stone, 0, (split + deck) / 2, 0, joint, deck - split, depth);
      wallWalk(extension, joint, depth, deck, 4716 + i + chainIndex * 31);
      parapet(extension, joint, deck, depth / 2 - 0.19);

      const left = -joint / 2, right = joint / 2;
      const baseSeed = 284 + chainIndex * 110 + i * 5;
      courses(wall, palette.gateway.plinth, {
        left, right, bottom: low, top: batterTop, kind: 'gatePlinth', seed: baseSeed,
        surface: (_, y) => depth / 2 + projection * (batterTop - y) / (batterTop - low),
        ground: gradeAgainst(wall),
      });
      masonryTop(wall, joint, depth - 0.08, split, 0, baseSeed + 11);
      const gateX = (gate.position[0] - position[0]) * tangent[0] + (gate.position[1] - position[1]) * tangent[1];
      const runs = y => {
        if (!nearGate || y < gate.threshold - 0.27) return [[left, right]];
        const [a, b] = surroundEdges(y - gate.threshold);
        return chainIndex === 0 ? [[Math.min(right, Math.max(left, gateX + b)), right]] :
          [[left, Math.max(left, Math.min(right, gateX + a))]];
      };
      const finishBands = (face, bottom, top, seed, ward) => {
        const surface = ward ? palette.gateway.wardRubble : palette.gateway.rubble;
        courses(face, surface, {
          left, right, bottom, top, seed, surface: () => ward ? 0 : depth / 2,
          kind: 'gateRubble', ground: gradeAgainst(face),
          runs: ward ? undefined : runs,
        });
      };
      finishBands(wall, batterTop, split, baseSeed + 1, false);
      finishBands(extension, split, deck, baseSeed + 2, false);
      const wardSide = frame(wall, 'Detail on ward face', [0, -depth / 2], Math.PI);
      const wardSideUpper = frame(extension, 'Detail on upper ward face', [0, -depth / 2], Math.PI);
      finishBands(wardSide, low, split, baseSeed + 3, true);
      finishBands(wardSideUpper, split, deck, baseSeed + 4, true);
      mitreCurtain(wall, mitre);
      mitreCurtain(extension, mitre);
    }
  }
}

function stoneJamb(parent, side, outer, inner, depth, bottom, top, seed) {
  const length = Math.hypot(depth, inner - outer);
  const turn = Math.atan2(depth, side * (inner - outer)) + (side > 0 ? Math.PI : 0);
  const reveal = frame(parent, 'Dressed opening reveal', [side * (outer + inner) / 2, -depth / 2], turn);
  courses(reveal, palette.gateway.ashlar, {
    left: -length / 2, right: length / 2, bottom, top, seed, kind: 'gateAshlar',
    surface: () => -0.014, ground: gradeAgainst(reveal),
  });
}

function westSlit(face, run, low, top, depth, slit) {
  const { clear, reveal, sill, head } = slit;
  const half = clear / 2, inside = reveal / 2;
  const band = head - sill;
  box(face, palette.gateway.mortar, 0, (low + sill) / 2, -depth / 2, run, sill - low, depth);
  box(face, palette.gateway.mortar, 0, (head + top) / 2, -depth / 2, run, top - head, depth);
  for (const side of [-1, 1]) {
    const profile = [[side * (half + 0.018), 0], [side * run / 2, 0],
      [side * run / 2, -depth], [side * (inside + 0.018), -depth]];
    const revealBlock = extruded(face, profile, band, 0, palette.gateway.mortar);
    revealBlock.rotation.x = Math.PI / 2;
    revealBlock.position.y = head;
    stoneJamb(face, side, half, inside, depth, sill, head, 6215 + side);
    for (let i = 0; i < 4; i++) {
      const h = band / 4;
      dressedBlock(face, palette.gateway.sutton[i], side * (half + 0.105), sill + (i + 0.5) * h,
        0.032, 0.205, h - 0.006, 0.079);
    }
  }
  for (const y of [sill - 0.05, head + 0.05]) {
    dressedBlock(face, palette.gateway.sutton[1], 0, y, 0.043, clear + 0.48, 0.10, 0.10);
  }
}

function westWardDoor(face, upper, run, low, top, deck, depth, door, batter) {
  const half = door.clear / 2;
  for (const sign of [-1, 1]) {
    const clear = door.clear + 0.036;
    box(face, palette.gateway.mortar, sign * (run + clear) / 4, (top + low) / 2, -depth / 2,
      (run - clear) / 2, top - low, depth);
  }
  towerPlinth(face, run, low, batter.head, batter.foot, batter.projection,
    [0, 0], 8449, { opening: half, finishReturns: true });
  const [radius, centre] = archProfile(half, door.spring, door.rise);
  const from = Math.acos(half / radius);
  archWall(upper, [palette.gateway.mortar, palette.gateway.wardDressings[2]],
    run, top, deck, half + 0.018, door.spring + 0.014, door.rise, depth, -depth);
  const archBand = 0.22;
  ringStones(upper, { centre, radius: radius + 0.008, from, to: Math.PI - from, width: archBand,
    z: -0.04, depth: 0.098, count: 11, stones: palette.gateway.wardDressings, worked: true });
  ringStones(upper, { centre, radius: radius + 0.008, from, to: Math.PI - from, width: 0.14,
    z: -depth, depth: depth - 0.045, count: 11, stones: palette.gateway.wardDressings, worked: true });
  const cut = y => {
    const reach = y < door.spring ? half + archBand :
      Math.sqrt(Math.max(0, (radius + archBand) ** 2 - (y - centre) ** 2));
    return [-reach, reach];
  };
  towerCourseBands(face, run, batter.head, top, 6457, cut);
  towerCourseBands(upper, run, top, deck, 11370, cut, [centre + radius + archBand]);
  // Keep the entrance open even in the surviving-envelope view.
  const jambHeight = door.spring - door.threshold;
  const h = jambHeight / 7;
  for (const sign of [-1, 1]) {
    stoneJamb(face, sign, half, half, depth, door.threshold, top, 8782 + sign);
    stoneJamb(upper, sign, half, half, depth, top, door.spring, 8783 + sign);
    for (let i = 0; i < 7; i++) {
      const y = door.threshold + (i + 0.5) * h;
      const lap = i % 2 ? 0.20 : 0.24;
      dressedBlock(y + h / 2 <= top ? face : upper, palette.gateway.wardDressings[i % 3],
        sign * (half + lap / 2), y, 0.042, lap, h - 0.007, 0.10);
    }
  }
  dressedBlock(face, palette.gateway.paving[1], 0, door.threshold - 0.057, -depth / 2,
    door.clear, 0.114, depth + 0.52);
}

function westChamber(wall, extension, side, run, split, tower) {
  const { wallDepths, top, slit, wardDoor } = tower;
  const left = wallDepths[(side + 3) % 4], right = wallDepths[(side + 1) % 4];
  const span = run - left - right;
  const centre = (left - right) / 2;
  const geometry = [centre, -wallDepths[side]];
  const lower = frame(wall, 'West tower chamber wall', geometry, Math.PI);
  const upper = frame(extension, 'West tower chamber wall above the surviving fabric', geometry, Math.PI);
  let opening, breaks;
  if (side === 1) {
    const [radius, cy] = archProfile(wardDoor.clear / 2, wardDoor.spring, wardDoor.rise);
    opening = y => {
      const r = y < wardDoor.spring ? wardDoor.clear / 2 + 0.02 :
        Math.sqrt(Math.max(0, (radius + 0.08) ** 2 - (y - cy) ** 2));
      return [centre - r, centre + r];
    };
    breaks = [wardDoor.spring, cy + radius + 0.08];
  } else if (side === 3) {
    opening = y => y >= slit.sill && y <= slit.head ?
      [centre - slit.reveal / 2, centre + slit.reveal / 2] : [centre, centre];
    breaks = [slit.sill, slit.head];
  }
  towerCourseBands(lower, span, wardDoor.threshold - 0.20, split, 3860 + side, opening, breaks);
  towerCourseBands(upper, span, split, top, 1093 + side, opening, breaks);
}

function westTower(base, completion, exposedWest, tower) {
  const position = point(tower.centre);
  const yaw = towerAngle(tower);
  const shell = frame(base, 'West tower survey envelope', position, yaw);
  const upper = frame(completion, 'West tower reconstructed upper masonry', position, yaw);
  const { width, length, wallDepths, batter, wardBatter, lowerTops, top, slit, wardDoor } = tower;
  const low = batter.foot - 1.34;
  const faces = [[0, length / 2, width], [width / 2, 0, length],
    [0, -length / 2, width], [-width / 2, 0, length]];
  const laps = [[1, 0], [0, 0], [0, 1], [1, 1]];
  for (const [side, [x, z, run]] of faces.entries()) {
    const angle = side * Math.PI / 2;
    const depth = wallDepths[side];
    const split = lowerTops[side];
    const wall = frame(shell, 'West tower lower face ' + (side + 1), [x, z], angle);
    const extension = frame(upper, 'West tower upper face ' + (side + 1), [x, z], angle);
    if (side === 1) {
      westWardDoor(wall, extension, run, low, split, top, depth, wardDoor, wardBatter);
    } else {
      towerPlinth(wall, run, low, batter.head, batter.foot, batter.projection,
        laps[side], 8417 + side, { finishReturns: true });
      if (side === 3) {
        westSlit(wall, run, low, split, depth, slit);
        const cut = y => y >= slit.sill && y <= slit.head ? [-slit.clear / 2 - 0.18, slit.clear / 2 + 0.18] : [0, 0];
        towerCourseBands(wall, run, batter.head, split, 6481, cut, [slit.sill, slit.head]);
      } else {
        box(wall, palette.gateway.mortar, 0, (low + split) / 2, -depth / 2, run, split - low, depth);
        towerCourseBands(wall, run, batter.head, split, 6481 + side);
      }
      box(extension, palette.gateway.mortar, 0, (split + top) / 2, -depth / 2, run, top - split, depth);
      towerCourseBands(extension, run, split, top, 3100 + side);
    }
    westChamber(wall, extension, side, run, split, tower);
    const doorClear = wardDoor.clear / 2 + 0.04;
    masonryTop(wall, run - 0.12, depth - 0.08, split, -depth / 2, 12317 + side,
      side === 1 ? { runs: () => [[-run / 2 + 0.06, -doorClear], [doorClear, run / 2 - 0.06]] } : undefined);
    parapet(extension, run, top, -0.35);
  }
  cornerQuoins(shell, upper, width, length, batter.head, top,
    (x, z) => Math.min(lowerTops[x > 0 ? 1 : 3], lowerTops[z > 0 ? 0 : 2]));
  const [south, east, north, west] = wallDepths;
  const ruin = frame(exposedWest, 'West tower exposed masonry', position, yaw);
  const cuts = frame(ruin, 'Wall cores exposed by the lost ward face', [width / 2, 0], Math.PI / 2);
  for (const [offset, depth, brokenTop] of [[-length / 2, south, lowerTops[0]], [length / 2 - north, north, lowerTops[2]]]) {
    const cutHeight = brokenTop - lowerTops[1];
    box(cuts, palette.gateway.mortar, offset + depth / 2, lowerTops[1] + cutHeight / 2,
      0.004, depth - 0.014, cutHeight, 0.008);
    courses(cuts, palette.gateway.core, {
      left: offset + 0.012, right: offset + depth - 0.012, bottom: lowerTops[1], top: brokenTop,
      surface: () => 0.007, seed: offset < 0 ? 7321 : 7232, kind: 'exposedCore',
    });
  }
  for (const [z, angle, y, seed] of [
    [length / 2 - south, Math.PI, lowerTops[0], 8732],
    [-length / 2 + north, 0, lowerTops[2], 8736],
  ]) {
    const lining = frame(ruin, 'Chamber facing exposed beside the ward cut', [width / 2 - east / 2, z], angle);
    courses(lining, palette.gateway.wardRubble, {
      left: -east / 2 + 0.012, right: east / 2 - 0.012, bottom: lowerTops[1], top: y,
      surface: () => 0, seed, kind: 'gateRubble', ground: gradeAgainst(lining),
    });
  }
  box(upper, palette.floor, (west - east) / 2, wardDoor.threshold + 0.039, (north - south) / 2,
    width - east - west + 0.04, 0.075, length - north - south + 0.04);
  box(upper, palette.deck, 0, top - 0.27, 0, width - 0.66, 0.20, length - 0.66);
}

function towerCourseBands(face, width, bottom, top, seed, cut, breaks, finish) {
  courses(face, finish?.material ?? palette.gateway.wardRubble, {
    left: -width / 2, right: width / 2, bottom, top, seed, breaks, surface: () => 0,
    kind: finish?.kind ?? 'gateRubble', ground: gradeAgainst(face),
    runs: cut ? y => {
      const [lo, hi] = cut(y);
      return [[-width / 2, lo], [hi, width / 2]];
    } : undefined,
  });
}

function towerPlinth(face, length, low, head, foot, gain, lap, seed,
  { opening = 0, finishReturns = false } = {}) {
  const slope = y => gain * (1 - T.MathUtils.clamp((y - foot) / (head - foot), 0, 1));
  const half = length / 2;
  const runs = y => {
    const left = -half - slope(y) * lap[0], right = half + slope(y) * lap[1];
    return opening ? [[left, -opening], [opening, right]] : [[left, right]];
  };
  const nodes = [], indices = [];
  const baseIndices = [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4];
  for (let panel = 0; panel < runs(low).length; panel++) {
    const offset = nodes.length / 3;
    for (const y of [low, foot, head]) {
      const [left, right] = runs(y)[panel];
      nodes.push(left, y, slope(y), right, y, slope(y));
    }
    indices.push(...baseIndices.map(i => i + offset));
  }
  const caps = [];
  if (!lap[0]) caps.push([-half, false]);
  if (!lap[1]) caps.push([half, true]);
  if (opening) caps.push([-opening, true], [opening, false]);
  for (const [x, right] of caps) {
    const offset = nodes.length / 3;
    nodes.push(x, low, 0, x, head, 0, x, foot, gain, x, low, gain);
    const winding = right ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    indices.push(...winding.map(i => i + offset));
    if (finishReturns) {
      const returned = frame(face, 'Battered plinth masonry return', [x, 0], right ? Math.PI / 2 : -Math.PI / 2);
      courses(returned, palette.gateway.plinth, {
        left: right ? -gain : 0, right: right ? 0 : gain, bottom: low, top: head,
        kind: 'gatePlinth', seed: seed + (right ? 11 : 19), surface: () => 0,
        ground: gradeAgainst(returned),
        runs: y => [right ? [-slope(y), 0] : [0, slope(y)]],
      });
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setIndex(indices);
  mesh.setAttribute('position', new T.Float32BufferAttribute(nodes, 3));
  mesh.computeVertexNormals();
  add(face, mesh, palette.gateway.mortar);

  courses(face, palette.gateway.plinth, {
    left: -half - gain, right: half + gain, bottom: low, top: head,
    seed, kind: 'gatePlinth', runs, surface: (_, y) => slope(y), ground: gradeAgainst(face),
  });
}

function towerOpening(face, width, bottom, top, depth, clear) {
  const sill = top - 1.83;
  const lintel = top - 0.78;
  const cut = y => y >= sill && y <= lintel ? [-clear / 2, clear / 2] : [0, 0];
  for (const [setback, thickness, opening] of [[0, 0.38, clear], [0.38, depth - 0.38, 0.62]]) {
    const z = -setback - thickness / 2;
    box(face, palette.gateway.mortar, 0, (sill + bottom) / 2, z, width, sill - bottom, thickness);
    box(face, palette.gateway.mortar, 0, (lintel + top) / 2, z, width, top - lintel, thickness);
    for (const sign of [-1, 1]) {
      box(face, palette.gateway.wardDressings[2], sign * (width + opening) / 4, (sill + lintel) / 2, z,
        (width - opening) / 2, lintel - sill, thickness);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const h = (lintel - sill) / 4;
      dressedBlock(face, palette.gateway.sutton[row], sign * (clear / 2 + 0.075),
        sill + (row + 0.5) * h, 0.043, 0.15, h - 0.007, 0.087);
    }
  }
  for (const y of [sill - 0.048, lintel + 0.048]) {
    dressedBlock(face, palette.gateway.sutton[1], 0, y, 0.040, clear + 0.39, 0.096, 0.112);
  }
  return { cut, breaks: [sill, lintel] };
}

function cornerQuoins(shell, upper, width, length, head, top, lowerTop) {
  // Larger dressed blocks bind the corners. The courses alternate long and short returns.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let y = head + 0.115, row = 0; y < top - 0.11; y += 0.231, row++) {
      const long = 0.48 + 0.023 * Math.sin(row * 3.4);
      const short = 0.30 + 0.032 * Math.cos(row * 2.7);
      const [w, d] = row % 2 === 0 ? [long, short] : [short, long];
      const lower = y < lowerTop(sx, sz);
      dressedBlock(lower ? shell : upper, palette.gateway.sutton[(row + (sx === sz ? 1 : 0)) % 5],
        sx * (width / 2 - w / 2 + 0.045), y, sz * (length / 2 - d / 2 + 0.045),
        w, 0.22, d);
    }
  }
}

function southTower(base, completion, tower) {
  const position = point(tower.centre);
  const yaw = towerAngle(tower);
  const shell = frame(base, 'South tower survey envelope', position, yaw);
  const upper = frame(completion, 'South tower upper storey and parapet', position, yaw);
  const { width, length, wallDepths, batterHead, batterFoot, batterProjection, wardDoorOffset } = tower;
  const low = Math.min(height(...position) - 3.0, batterFoot - 1.12);
  const faces = [[0, length / 2, width], [width / 2, 0, length],
    [0, -length / 2, width], [-width / 2, 0, length]];
  const laps = [[1, 1], [1, 0], [0, 0], [0, 1]];
  for (const [side, [x, z, run]] of faces.entries()) {
    const angle = side * Math.PI / 2;
    const depth = wallDepths[side];
    const wall = frame(shell, 'South tower lower face ' + (side + 1), [x, z], angle);
    const extension = frame(upper, 'South tower upper face ' + (side + 1), [x, z], angle);
    const ward = side === 2;
    const finish = { material: ward ? palette.gateway.wardRubble : palette.gateway.rubble };
    const mortar = palette.gateway.mortar;
    if (ward) {
      const doorHalf = 0.64, spring = Math.max(0.07, height(...position) + 0.19) + 1.77, rise = 0.31;
      const [centre, radius, from] = archWall(wall, [mortar, palette.gateway.wardDressings[2]], run, low, tower.base,
        doorHalf, spring, rise, depth, -depth, wardDoorOffset);
      const door = frame(wall, 'Ward-side ground-floor doorway', [wardDoorOffset, 0]);
      ringStones(door, { centre, radius, from, to: Math.PI - from, width: 0.21,
        z: -0.04, depth: 0.094, count: 11, stones: palette.gateway.wardDressings, worked: true });
      const cut = y => {
        const reach = y < spring ? doorHalf + 0.20 : Math.sqrt(Math.max(0, (radius + 0.21) ** 2 - (y - centre) ** 2));
        return [wardDoorOffset - reach, wardDoorOffset + reach];
      };
      for (let i = 0; i < 7; i++) {
        const h = (spring + 0.10) / 7;
        for (const sign of [-1, 1]) {
          dressedBlock(door, palette.gateway.wardDressings[i % 3], sign * (doorHalf + 0.098), (i + 0.5) * h - 0.10,
            0.034, 0.196, h - 0.007, 0.1);
        }
      }
      dressedBlock(door, palette.gateway.paving[1], 0, spring - 1.825, -depth / 2,
        doorHalf * 2, 0.11, depth + 0.07);
      towerCourseBands(wall, run, low, tower.base, 11320 + side, cut, undefined, finish);
    } else {
      box(wall, mortar, 0, (low + tower.base) / 2, -depth / 2, run, tower.base - low, depth);
      towerPlinth(wall, run, low, batterHead, batterFoot, batterProjection, laps[side], 1786 + side,
        { finishReturns: true });
      towerCourseBands(wall, run, batterHead, tower.base, 11320 + side, undefined, undefined, finish);
    }

    // The photographed domestic window belongs to the later Tudor conversion.
    // A single small opening in the conjectural top illustrates a possible medieval elevation.
    let opening;
    if (side === 0) opening = towerOpening(extension, run, tower.base, tower.top, depth, 0.24);
    else box(extension, mortar, 0, (tower.base + tower.top) / 2, -depth / 2,
      run, tower.top - tower.base, depth);
    towerCourseBands(extension, run, tower.base, tower.top, 4537 + side, opening?.cut, opening?.breaks, finish);
    masonryTop(wall, run - 0.12, depth - 0.08, tower.base, -depth / 2, 12177 + side);
    parapet(extension, run, tower.top, -0.35);
  }

  cornerQuoins(shell, upper, width, length, batterHead, tower.top, () => tower.base);
  box(upper, palette.deck, 0, tower.top - 0.27, 0, width - 0.66, 0.20, length - 0.66);
}

function foundations(parent) {
  const matrix = new T.Object3D();
  const chunk = new T.IcosahedronGeometry(1, 0);
  for (const [groupIndex, building] of plan.footings.entries()) {
    const group = frame(parent, building.name, [0, 0]);
    const debris = [];
    for (const [runIndex, run] of building.runs.entries()) {
      for (let j = 0; j < run.axis.length - 1; j++) {
        const [a, b] = [point(run.axis[j]), point(run.axis[j + 1])];
        const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]);
        const midpoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const half = span / 2;
        const seed = 2193 + groupIndex * 199 + runIndex * 53 + j * 7;
        const lap = 0.073;
        const piece = frame(group, 'Rubble footing run', midpoint, yaw);
        const grade = (height(...a) + height(...b)) / 2;
        const rise = height(...b) - height(...a);
        const at = x => grade + rise * x / span;
        const low = Math.min(height(...a), height(...b), height(...midpoint)) - 0.22;
        const crest = x => at(x) + run.height - 0.045;
        const left = -half - lap, right = half + lap;
        extruded(piece, [[left, low], [right, low], [right, crest(right)], [left, crest(left)]],
          run.width, -run.width / 2, palette.gateway.mortar);
        for (const reverse of [false, true]) {
          const sign = reverse ? -1 : 1;
          const face = frame(piece, 'Footing stonework', [0, sign * run.width / 2], reverse ? Math.PI : 0);
          const [lo, hi] = [crest(left * sign), crest(right * sign)];
          courses(face, palette.gateway.core, {
            left, right, bottom: low, top: Math.max(lo, hi), surface: () => 0,
            seed: seed + (reverse ? 3 : 0), kind: 'exposedCore', ground: gradeAgainst(face), runs: y => {
              if (lo === hi) return [[left, right]];
              const x = T.MathUtils.lerp(left, right, T.MathUtils.clamp((y - lo) / (hi - lo), 0, 1));
              return [lo < hi ? [x, right] : [left, x]];
            },
          });
        }
        // Broken stone crosses the full crown. Skin only the exposed ends of
        // a recorded run so internal bends can still meet at their joins.
        const eroded = x => crest(x) + 0.043 * Math.sin(x * 4.8 + seed);
        masonryTop(piece, span + lap * 2, run.width - 0.02, eroded, 0, seed + 29);
        piece.updateMatrix();
        for (let i = 0; i < Math.floor(span / 0.32); i++) {
          if (Math.sin(seed + i * 42.7) < -0.16) continue;
          const x = (i + 0.35) * 0.32 - half;
          const z = Math.cos(seed + i * 14.3) * run.width * 0.29;
          const stone = 0.05 + 0.032 * (1 + Math.cos(seed + i * 3.09));
          matrix.position.set(x, eroded(x) + 0.015, z);
          matrix.rotation.set(0.26 * Math.sin(seed + i), i * 2.08, 0.29 * Math.cos(seed - i));
          matrix.scale.set(stone * 1.32, stone * 0.62, stone * 0.90);
          matrix.updateMatrix();
          debris.push(piece.matrix.clone().multiply(matrix.matrix));
        }
        const ends = [];
        if (j === 0) ends.push(-1);
        if (j === run.axis.length - 2) ends.push(1);
        for (const side of ends) {
          const end = frame(piece, 'Exposed footing end', [side * right, 0], side * Math.PI / 2);
          courses(end, palette.gateway.core, {
            left: -run.width / 2, right: run.width / 2, bottom: low, top: crest(side * right),
            kind: 'exposedCore', seed: seed + side + 113, surface: () => 0, ground: gradeAgainst(end),
          });
        }
      }
    }
    const chips = new T.InstancedMesh(chunk, palette.gateway.brokenStone, debris.length);
    chips.name = 'Broken stone above the footing beds';
    chips.castShadow = true;
    chips.receiveShadow = true;
    debris.forEach((stone, index) => chips.setMatrixAt(index, stone));
    group.add(chips);
  }
}

export function architecture(scene, maps) {
  palette.deck = material('#675647');
  palette.floor = material('#928577', { map: maps.path });
  palette.gateway = gateMaterials(maps);
  pellet = new T.SphereGeometry(0.012, 7, 5);

  const base = frame(scene, 'Recorded masonry, interpreted envelope', [0, 0]);
  const completion = frame(scene, 'Inferred curtain and speculative tower tops', [0, 0]);
  const footings = frame(scene, 'Recorded foundations comparison', [0, 0]);
  const strippedEast = frame(base, 'East curtain without its lost facing', [0, 0]);
  const exposedWest = frame(base, 'West tower surviving wall cuts', [0, 0]);
  curtain(base, completion, strippedEast);
  southTower(base, completion, plan.towers[0]);
  westTower(base, completion, exposedWest, plan.towers[1]);
  gateway(base, completion);
  foundations(footings);
  return { completion, footings, strippedEast, exposedWest };
}
