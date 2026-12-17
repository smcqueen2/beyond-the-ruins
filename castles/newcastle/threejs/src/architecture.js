import * as T from 'three';
import layout from './Layout.json';
import { gate, height, point } from './site.js';
import { courses } from './facing.js';

const { plan } = layout;
const palette = {};
const radians = T.MathUtils.degToRad;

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

function extruded(parent, outline, depth, z, surface) {
  const shape = new T.Shape();
  shape.moveTo(...outline[0]);
  for (const pair of outline.slice(1)) shape.lineTo(...pair);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.7, uv.getY(i) / 2.7);
  return add(parent, geometry, surface, 0, 0, z);
}

function roundBand(parent, surface, centreY, centreZ, r, thickness, start = 0, sweep = Math.PI) {
  const geometry = new T.TorusGeometry(r, thickness, 10, 48, sweep);
  const mesh = add(parent, geometry, surface, 0, centreY, centreZ);
  mesh.rotation.z = start;
}

function archWall(parent, surface, width, bottom, top, halfOpening, spring, rise, depth, z, offset = 0) {
  const radius = (halfOpening ** 2 + rise ** 2) / (2 * rise);
  const centreY = spring + rise - radius;
  const outline = [[-width / 2, bottom], [offset - halfOpening, bottom]];
  for (let i = 0; i <= 24; i++) {
    const x = halfOpening * (2 * i / 24 - 1);
    outline.push([x + offset, centreY + Math.sqrt(radius ** 2 - x ** 2)]);
  }
  outline.push([offset + halfOpening, bottom], [width / 2, bottom], [width / 2, top], [-width / 2, top]);
  extruded(parent, outline, depth, z, surface);
  return [centreY, radius, Math.acos(halfOpening / radius)];
}

function ringStones(parent, { centre, radius, from, to, width, z, depth, count, stones, decorated = false }) {
  const polar = (r, a) => [r * Math.cos(a), centre + r * Math.sin(a)];
  for (let i = 0; i < count; i++) {
    const a = T.MathUtils.lerp(from, to, i / count) + 0.0013;
    const b = T.MathUtils.lerp(from, to, (i + 1) / count) - 0.0013;
    const middle = (a + b) / 2;
    const surface = stones[(i * 7 + Math.floor(i / 4)) % stones.length];
    const outline = [polar(radius, a), polar(radius + width, a), polar(radius + width, middle),
      polar(radius + width, b), polar(radius, b), polar(radius, middle)];
    extruded(parent, outline, depth + 0.004 * Math.sin(i * 23), z, surface);
    if (decorated) {
      const [x, y] = polar(radius + width * 0.53, middle);
      carvedPanel(parent, x, y, z + depth, middle - Math.PI / 2,
        (b - a) * (radius + width * 0.55), width * 0.79, surface);
    }
  }
}

function carvedPanel(parent, x, y, z, angle, width, length, surface) {
  const panel = frame(parent, 'Recess and pellet rib', [x, z], 0, y);
  panel.rotation.z = angle;
  const relief = 0.028;
  const border = Math.min(width * 0.21, 0.038);
  const innerWidth = width - 2 * border;
  box(panel, palette.recess, 0, 0, 0.005, innerWidth, length - 0.027, 0.005);
  for (const sign of [-1, 1]) {
    box(panel, surface, sign * (width - border) / 2, 0, relief / 2, border, length, relief);
    box(panel, surface, 0, sign * (length - 0.021) / 2, relief / 2,
      innerWidth, 0.021, relief);
  }
  for (const dot of [-1, 0, 1]) {
    add(panel, pellet, surface, (width - border) / 2, dot * length * 0.24, relief);
  }
}

let pellet;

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
  const [centre, radius, angle] = archWall(portal, [palette.mortar, palette.passage], gate.span, -1.5, coreTop,
    half, spring, rise, gate.depth - recess, -front);
  archWall(portal, palette.mortar, gate.span, -1.5, coreTop,
    outer, spring, outer, recess, backset);

  // The tympanum and its low segmental doorway sit behind the round order.
  const roundWidth = (r, y) => Math.sqrt(Math.max(0, r * r - Math.max(0, y - spring) ** 2));
  const apertureWidth = y => y <= spring ? half :
    Math.min(half, Math.sqrt(Math.max(0, radius * radius - (y - centre) ** 2)));
  const tympanum = { left: -outer, right: outer, bottom: spring, top: spring + outer,
    surface: () => backset + 0.023, kind: 'ashlar', seed: 1191 };
  courses(portal, palette.tympanum, { ...tympanum, runs: y => {
    const reach = roundWidth(outer, y);
    const hole = Math.min(reach, apertureWidth(y) + Math.max(0, 0.19 - (y - spring)));
    return [[-reach, -hole], [hole, reach]];
  } });
  // Below springing the stepped wall returns into the recessed jamb.
  for (const side of [-1, 1]) {
    const w = outer - half;
    box(portal, palette.tympanumPlain, side * (outer - w / 2), spring / 2,
      backset + 0.014, w, spring, 0.040);
  }

  const ring = outer + outerRing;
  courses(portal, palette.portalFacing, {
    left: ashlarEdges[0] - 0.17, right: ashlarEdges[1] + 0.17, bottom: -0.27, top: spring + ring + 0.10,
    surface: () => front + 0.015, kind: 'ashlar', seed: 6301,
    runs: y => {
      const [left, right] = surroundEdges(y);
      const opening = y <= spring ? outer : roundWidth(ring, y);
      return [[left, -opening], [opening, right]];
    },
  });
  const gateRubble = (parent, bottom, top) => courses(parent, palette.coursed, {
    left: -gate.span / 2, right: gate.span / 2, bottom, top, surface: () => front,
    seed: 4319 + Math.round(bottom * 100),
    runs: y => {
      const [left, right] = surroundEdges(y);
      return [[-gate.span / 2, Math.max(-gate.span / 2, left)],
        [Math.min(gate.span / 2, right), gate.span / 2]];
    },
  });
  gateRubble(portal, -0.10, coreTop);

  ringStones(portal, { centre: spring, radius: outer + 0.009, from: 0, to: Math.PI,
    width: outerRing, z: front - 0.028, depth: 0.092, count: 23, stones: palette.dressings });
  roundBand(portal, palette.dressings[1], spring, front - 0.075, outer - 0.015, 0.065);

  ringStones(portal, { centre, radius: radius + 0.006, from: angle, to: Math.PI - angle,
    width: 0.21, z: backset - 0.04, depth: 0.091, count: 16, stones: palette.lime, decorated: true });
  roundBand(portal, palette.lime[1], centre, backset + 0.055,
    radius + 0.021, 0.024, angle, Math.PI - 2 * angle);

  for (const side of [-1, 1]) {
    const shafts = outer - 0.025;
    for (let row = 0; row < 13; row++) {
      const h = (spring - 0.19) / 13;
      const y = 0.12 + (row + 0.5) * h;
      const surface = palette.lime[row % palette.lime.length];
      box(portal, surface, side * (half + 0.119), y, backset + 0.032, 0.227, h - 0.005, 0.093);
      carvedPanel(portal, side * (half + 0.118), y, backset + 0.079, Math.PI / 2, h * 0.85, 0.168, surface);
    }
    const trunkHeight = spring - 0.44;
    for (let row = 0; row < 7; row++) {
      const h = trunkHeight / 7;
      add(portal, new T.CylinderGeometry(0.080 + (6 - row) * 0.002, 0.083 + (6 - row) * 0.002, h - 0.005, 16),
        palette.dressings[row % 3], shafts * side, 0.21 + (row + 0.5) * h, front - 0.038);
    }
    box(portal, palette.dressings[1], shafts * side, 0.10, front - 0.03, 0.33, 0.20, 0.32);
    add(portal, new T.CylinderGeometry(0.135, 0.083, 0.14, 12),
      palette.dressings[0], shafts * side, spring - 0.19, front - 0.036);
    box(portal, palette.dressings[1], shafts * side, spring - 0.095, front - 0.036, 0.29, 0.066, 0.29);
    for (const curl of [-1, 1]) {
      add(portal, new T.TorusGeometry(0.041, 0.012, 6, 16), palette.dressings[1],
        shafts * side + curl * 0.061, spring - 0.125, front + 0.098);
    }
  }

  // Ward-side dressing is a plain low arch with full-depth jambs.
  const rear = frame(portal, 'Ward-side stone facing', [0, -front], Math.PI);
  const rearUpper = frame(upper, 'Ward-side stone facing above the portal', [0, -front], Math.PI);
  const rearCut = y => {
    const reach = y <= spring ? half + 0.22 : Math.sqrt(Math.max(0, (radius + 0.24) ** 2 - (y - centre) ** 2));
    return [-reach, reach];
  };
  towerCourseBands(rear, gate.span, -0.30, coreTop, 6299, rearCut);
  ringStones(portal, { centre, radius: radius + 0.004, from: angle, to: Math.PI - angle,
    width: 0.24, z: -front - 0.035, depth: 0.055, count: 12, stones: palette.dressings });
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const h = spring / 10;
      const width = i % 2 === 0 ? 0.29 : 0.24;
      box(portal, palette.dressings[i % 3], sign * (half + width / 2), (i + 0.5) * h,
        -front, width, h - 0.006, 0.085);
    }
  }
  for (let i = 0; i < 4; i++) {
    box(portal, palette.dressings[i % 3], (i - 1.5) * clearWidth / 4,
      -0.058, 0, clearWidth / 4 - 0.007, 0.116, gate.depth + 0.10);
  }
  const deck = 7.05 - gate.threshold;
  box(upper, palette.mortar, 0, (coreTop + deck) / 2, 0, gate.span, deck - coreTop, gate.depth);
  gateRubble(upper, coreTop, deck);
  towerCourseBands(rearUpper, gate.span, coreTop, deck, 14391);
  parapet(upper, gate.span, deck, front - 0.22, true);
}

function parapet(parent, length, deck, z, detailed = false) {
  const stone = detailed ? palette.parapet : palette.stone;
  box(parent, stone, 0, deck + 0.29, z, length, 0.58, 0.49);
  box(parent, palette.cap, 0, deck + 0.59, z, length, 0.071, 0.55);
  const count = Math.max(1, Math.round(length / 2.3));
  const pitch = length / count;
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + 0.5) * pitch;
    const w = Math.min(1.14, pitch * 0.61);
    box(parent, stone, x, deck + 0.95, z, w, 0.68, 0.47);
    box(parent, palette.cap, x, deck + 1.30, z, w + 0.09, 0.08, 0.54);
  }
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

function curtain(base, completion) {
  const depth = gate.depth;
  const deck = 7.05;
  for (const [chainIndex, chain] of plan.curtain.entries()) {
    for (let i = 0; i < chain.length - 1; i++) {
      const [a, b] = [point(chain[i]), point(chain[i + 1])];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const tangent = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
      const startLap = chainIndex === 0 && i === 0 ? 0 : 0.275;
      const endLap = chainIndex === 2 ? 0 : 0.275;
      const shift = (endLap - startLap) / 2;
      const position = [(a[0] + b[0]) / 2 + tangent[0] * shift, (a[1] + b[1]) / 2 + tangent[1] * shift];
      const yaw = Math.atan2(-tangent[1], tangent[0]);
      const key = 'Curtain ' + (chainIndex + 1) + '.' + (i + 1);
      const joint = length + startLap + endLap;
      const wall = frame(base, key, position, yaw);
      const extension = frame(completion, key + ' upper courses and parapet', position, yaw);
      const low = Math.min(height(...a), height(...position), height(...b)) - 1.62;
      const batterTop = Math.min(height(...position) + 1.35, chain[i][2] - 0.25);
      const split = chain[i][2];
      const nearGate = (chainIndex === 0 && i === 0) || chainIndex === 2;
      const inSouthStudy = nearGate || (chainIndex === 1 && i >= 2);
      const stone = inSouthStudy ? palette.mortar : palette.stone;
      const projection = chainIndex === 2 ? 0.20 : 0.94;
      batteredFace(wall, joint + 0.16, low, batterTop - low, depth, projection, stone);
      box(wall, stone, 0, (batterTop + split) / 2, 0, joint, split - batterTop, depth);
      box(extension, stone, 0, (split + deck) / 2, 0, joint, deck - split, depth);
      box(extension, palette.cap, 0, deck + 0.01, 0, joint, 0.085, depth + 0.09);
      parapet(extension, joint, deck, depth / 2 - 0.19, inSouthStudy);
      if (!inSouthStudy) continue;

      const left = -joint / 2, right = joint / 2;
      const baseSeed = 284 + chainIndex * 110 + i * 5;
      courses(wall, palette.batter, {
        left, right, bottom: low, top: batterTop, kind: 'plinth', seed: baseSeed,
        surface: (_, y) => depth / 2 + projection * (batterTop - y) / (batterTop - low),
      });
      const gateX = (gate.position[0] - position[0]) * tangent[0] + (gate.position[1] - position[1]) * tangent[1];
      const runs = y => {
        if (!nearGate || y < gate.threshold - 0.27) return [[left, right]];
        const [a, b] = surroundEdges(y - gate.threshold);
        return chainIndex === 0 ? [[Math.min(right, Math.max(left, gateX + b)), right]] :
          [[left, Math.max(left, Math.min(right, gateX + a))]];
      };
      courses(wall, palette.coursed, { left, right, bottom: batterTop, top: split,
        surface: () => depth / 2, seed: baseSeed + 1, runs });
      courses(extension, palette.coursed, { left, right, bottom: split, top: deck,
        surface: () => depth / 2, seed: baseSeed + 2, runs });
      const wardSide = frame(wall, 'Detail on ward face', [0, -depth / 2], Math.PI);
      const wardSideUpper = frame(extension, 'Detail on upper ward face', [0, -depth / 2], Math.PI);
      towerCourseBands(wardSide, joint, low, split, baseSeed + 3);
      towerCourseBands(wardSideUpper, joint, split, deck, baseSeed + 4);
    }
  }
}

function slitFace(parent, width, bottom, top, depth, slitBottom, slitTop) {
  const sill = (slitBottom + bottom) / 2;
  const head = (slitTop + top) / 2;
  const clear = 0.22;
  box(parent, palette.stone, 0, sill, 0, width, slitBottom - bottom, depth);
  box(parent, palette.stone, 0, head, 0, width, top - slitTop, depth);
  for (const side of [-1, 1]) {
    box(parent, palette.stone, side * (width + clear) / 4, (slitBottom + slitTop) / 2, 0,
      (width - clear) / 2, slitTop - slitBottom, depth);
    box(parent, palette.dressings[0], side * (clear / 2 + 0.07), (slitBottom + slitTop) / 2,
      depth / 2 + 0.014, 0.14, slitTop - slitBottom, 0.09);
  }
}

function westTower(base, completion, tower) {
  const position = point(tower.centre);
  const yaw = gate.angle - radians(tower.angle);
  const name = tower.name;
  const shell = frame(base, name + ' lower masonry', position, yaw);
  const upper = frame(completion, name + ' upper volume', position, yaw);
  const depth = 1.36;
  const width = tower.side;
  const plinthTop = 2.88;
  const ground = Math.min(-1, height(...position) - 2);
  const faces = [[0, width / 2 - depth / 2], [width / 2 - depth / 2, 0],
    [0, -(width / 2 - depth / 2)], [-(width / 2 - depth / 2), 0]];
  const faceWidth = width - 0.02;
  for (const [side, [x, z]] of faces.entries()) {
    const angle = side * Math.PI / 2;
    const lowerFace = frame(shell, name + ' face', [x, z], angle);
    const upperFace = frame(upper, name + ' upper face', [x, z], angle);
    const towardWard = side === 1;
    if (towardWard) {
      const floor = Math.max(0.20, height(...position) + 0.23);
      archWall(lowerFace, palette.stone, faceWidth, ground, tower.base,
        0.64, floor + 1.52, 0.33, depth, -depth / 2);
    } else {
      batteredFace(lowerFace, width + 0.24, ground, plinthTop - ground, depth, 0.95, palette.stone);
      box(lowerFace, palette.stone, 0, (plinthTop + tower.base) / 2, 0, width,
        tower.base - plinthTop, depth);
    }
    slitFace(upperFace, width, tower.base, tower.top, depth, tower.top - 2.95, tower.top - 1.62);
    parapet(upperFace, width, tower.top, depth / 2 - 0.23);
  }
  // Small dressed quoins frame the two towers without implying a measured coursing pattern.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let y = plinthTop + 0.16, row = 0; y < tower.top - 0.6; y += 0.34, row++) {
      if (Math.abs(y - tower.base) < 0.16) continue;
      box(y < tower.base ? shell : upper, palette.quoins[row % 3],
        sx * (width / 2 - 0.14), y, sz * (width / 2 - 0.14),
        row % 2 ? 0.43 : 0.34, 0.324, row % 2 ? 0.34 : 0.43);
    }
  }
  box(upper, palette.deck, 0, tower.top - 0.27, 0, width - 0.75, 0.2, width - 0.75);
}

function towerCourseBands(face, width, bottom, top, seed, cut, breaks) {
  courses(face, palette.coursed, {
    left: -width / 2, right: width / 2, bottom, top, seed, breaks, surface: () => 0,
    runs: y => {
      const [lo, hi] = cut ? cut(y) : [0, 0];
      return [[-width / 2, lo], [hi, width / 2]];
    },
  });
}

function towerPlinth(face, length, low, head, foot, gain, lap, seed) {
  const slope = y => gain * (1 - T.MathUtils.clamp((y - foot) / (head - foot), 0, 1));
  const half = length / 2;
  const edges = y => [-half - slope(y) * lap[0], half + slope(y) * lap[1]];
  const nodes = [];
  for (const y of [low, foot, head]) {
    const [left, right] = edges(y);
    nodes.push(left, y, slope(y), right, y, slope(y));
  }
  const indices = [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4];
  for (const [end, lapAmount] of lap.entries()) {
    if (lapAmount !== 0) continue;
    const x = end === 0 ? -half : half;
    const offset = nodes.length / 3;
    nodes.push(x, low, 0, x, head, 0, x, foot, gain, x, low, gain);
    const winding = end === 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    indices.push(...winding.map(i => i + offset));
  }
  const mesh = new T.BufferGeometry();
  mesh.setIndex(indices);
  mesh.setAttribute('position', new T.Float32BufferAttribute(nodes, 3));
  mesh.computeVertexNormals();
  add(face, mesh, palette.mortar);

  courses(face, palette.batter, {
    left: -half - gain, right: half + gain, bottom: low, top: head,
    seed, kind: 'plinth', runs: y => [edges(y)], surface: (_, y) => slope(y),
  });
}

function towerOpening(face, width, bottom, top, depth, clear) {
  const sill = top - 1.83;
  const lintel = top - 0.78;
  const cut = y => y >= sill && y <= lintel ? [-clear / 2, clear / 2] : [0, 0];
  for (const [setback, thickness, opening] of [[0, 0.38, clear], [0.38, depth - 0.38, 0.62]]) {
    const z = -setback - thickness / 2;
    box(face, palette.mortar, 0, (sill + bottom) / 2, z, width, sill - bottom, thickness);
    box(face, palette.mortar, 0, (lintel + top) / 2, z, width, top - lintel, thickness);
    for (const sign of [-1, 1]) {
      box(face, palette.passage, sign * (width + opening) / 4, (sill + lintel) / 2, z,
        (width - opening) / 2, lintel - sill, thickness);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const h = (lintel - sill) / 4;
      box(face, palette.quoins[row % 3], sign * (clear / 2 + 0.075),
        sill + (row + 0.5) * h, 0.043, 0.15, h - 0.007, 0.087);
    }
  }
  for (const y of [sill - 0.048, lintel + 0.048]) {
    box(face, palette.quoins[0], 0, y, 0.040, clear + 0.39, 0.096, 0.112);
  }
  return { cut, breaks: [sill, lintel] };
}

function southTower(base, completion, tower) {
  const position = point(tower.centre);
  const yaw = gate.angle - radians(tower.angle);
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
    if (ward) {
      const doorHalf = 0.64, spring = Math.max(0.07, height(...position) + 0.19) + 1.77, rise = 0.31;
      const [centre, radius, from] = archWall(wall, [palette.mortar, palette.passage], run, low, tower.base,
        doorHalf, spring, rise, depth, -depth, wardDoorOffset);
      const door = frame(wall, 'Ward-side ground-floor doorway', [wardDoorOffset, 0]);
      ringStones(door, { centre, radius, from, to: Math.PI - from, width: 0.21,
        z: -0.04, depth: 0.099, count: 11, stones: palette.dressings });
      const cut = y => {
        const reach = y < spring ? doorHalf + 0.20 : Math.sqrt(Math.max(0, (radius + 0.21) ** 2 - (y - centre) ** 2));
        return [wardDoorOffset - reach, wardDoorOffset + reach];
      };
      for (let i = 0; i < 7; i++) {
        const h = (spring + 0.10) / 7;
        for (const sign of [-1, 1]) {
          box(door, palette.dressings[i % 3], sign * (doorHalf + 0.098), (i + 0.5) * h - 0.10,
            0.034, 0.196, h - 0.007, 0.1);
        }
      }
      box(door, palette.dressings[0], 0, spring - 1.825, -depth / 2, doorHalf * 2, 0.11, depth + 0.07);
      towerCourseBands(wall, run, low, tower.base, 11320 + side, cut);
    } else {
      box(wall, palette.mortar, 0, (low + tower.base) / 2, -depth / 2, run, tower.base - low, depth);
      towerPlinth(wall, run, low, batterHead, batterFoot, batterProjection, laps[side], 1786 + side);
      towerCourseBands(wall, run, batterHead, tower.base, 11320 + side);
    }

    // The photographed domestic window belongs to the later Tudor conversion.
    // A single small opening in the conjectural top illustrates a possible medieval elevation.
    let opening;
    if (side === 0) opening = towerOpening(extension, run, tower.base, tower.top, depth, 0.24);
    else box(extension, palette.mortar, 0, (tower.base + tower.top) / 2, -depth / 2,
      run, tower.top - tower.base, depth);
    towerCourseBands(extension, run, tower.base, tower.top, 4537 + side, opening?.cut, opening?.breaks);
    parapet(extension, run, tower.top, -0.35, true);
  }

  // Larger dressed blocks bind the corners. The courses alternate long and short returns.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let y = batterHead + 0.115, row = 0; y < tower.top - 0.11; y += 0.231, row++) {
      const long = 0.48 + 0.023 * Math.sin(row * 3.4);
      const short = 0.30 + 0.032 * Math.cos(row * 2.7);
      const [w, d] = row % 2 === 0 ? [long, short] : [short, long];
      box(y < tower.base ? shell : upper, palette.quoins[row % 3],
        sx * (width / 2 - w / 2 + 0.045), y, sz * (length / 2 - d / 2 + 0.045),
        w, 0.22, d);
    }
  }
  box(upper, palette.deck, 0, tower.top - 0.27, 0, width - 0.66, 0.20, length - 0.66);
}

function foundations(parent) {
  for (const outline of plan.footings) {
    for (let i = 0; i < outline.length - 1; i++) {
      const [a, b] = [point(outline[i]), point(outline[i + 1])];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const angle = Math.atan2(a[1] - b[1], b[0] - a[0]);
      const count = Math.ceil(length / 1.8);
      for (let j = 0; j < count; j++) {
        const fraction = (j + 0.5) / count;
        const x = T.MathUtils.lerp(a[0], b[0], fraction);
        const z = T.MathUtils.lerp(a[1], b[1], fraction);
        const y = height(x, z);
        const piece = frame(parent, 'Recorded footing trace', [x, z], angle);
        box(piece, palette.footing, 0, y + 0.14, 0, length / count + 0.09, 0.48, 0.61);
      }
    }
  }
}

export function architecture(scene, maps) {
  const masonry = { map: maps.rubble, normalMap: maps.rubbleNormal, normalScale: new T.Vector2(0.58, 0.58) };
  palette.stone = material('#a9a79e', masonry);
  palette.cap = material('#a49f91');
  palette.deck = material('#675647');
  palette.footing = material('#9e794e', masonry);
  palette.mortar = material('#77746b');
  palette.passage = material('#9b9589', masonry);
  const rock = { map: maps.rock, bumpMap: maps.rock, bumpScale: 0.023 };
  const facing = { ...rock, vertexColors: true };
  palette.coursed = material('#a4a49b', facing);
  palette.batter = material('#95988e', facing);
  palette.parapet = material('#999688', masonry);
  palette.portalFacing = material('#90918d', { ...facing, bumpScale: 0.012 });
  palette.tympanum = material('#c8c5b5', { ...facing, bumpScale: 0.011 });
  palette.tympanumPlain = material('#9c9b90', rock);
  palette.quoins = ['#9e9f94', '#929387', '#a7a59a'].map(colour => material(colour, rock));
  palette.dressings = ['#828681', '#96998f', '#888983', '#92968f'].map(colour => material(colour, rock));
  palette.lime = ['#aaa99a', '#b9b7a8', '#b0aea0'].map(colour => material(colour, { ...rock, bumpScale: 0.012 }));
  palette.recess = material('#716f64');
  pellet = new T.SphereGeometry(0.012, 7, 5);

  const base = frame(scene, 'Recorded masonry, interpreted envelope', [0, 0]);
  const completion = frame(scene, 'Inferred curtain and speculative tower tops', [0, 0]);
  const footings = frame(scene, 'Recorded foundations comparison', [0, 0]);
  curtain(base, completion);
  southTower(base, completion, plan.towers[0]);
  westTower(base, completion, plan.towers[1]);
  gateway(base, completion);
  foundations(footings);
  return { completion, footings };
}
