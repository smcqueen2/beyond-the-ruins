import * as T from 'three';
import layout from './Layout.json';
import { gate, height, point } from './site.js';

const { plan } = layout;
const palette = {};
const radians = T.MathUtils.degToRad;

function material(colour, maps = {}) {
  return new T.MeshStandardMaterial({ color: colour, roughness: 0.92, ...maps });
}

function ashlar() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#aaa08c';
  context.fillRect(0, 0, 256, 256);
  const hues = ['#d6c8aa', '#cebd9e', '#daceb1', '#d1c2aa', '#dbceb2'];
  for (let row = 0; row < 11; row++) {
    const y = row * 256 / 11;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + row % 2 * 32;
      context.fillStyle = hues[(row * 3 + col + 5) % hues.length];
      context.fillRect(x + 1, y + 0.6, 62, 256 / 11 - 1.4);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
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

function archWall(parent, surface, width, bottom, top, halfOpening, spring, rise, depth, z) {
  const radius = (halfOpening ** 2 + rise ** 2) / (2 * rise);
  const centreY = spring + rise - radius;
  const outline = [[-width / 2, bottom], [-halfOpening, bottom]];
  for (let i = 0; i <= 24; i++) {
    const x = halfOpening * (2 * i / 24 - 1);
    outline.push([x, centreY + Math.sqrt(radius ** 2 - x ** 2)]);
  }
  outline.push([halfOpening, bottom], [width / 2, bottom], [width / 2, top], [-width / 2, top]);
  extruded(parent, outline, depth, z, surface);
  return [centreY, radius, Math.acos(halfOpening / radius)];
}

function archStones(parent, [centreY, radius, start], thickness, depth, z, count, inner) {
  const sweep = Math.PI - 2 * start;
  const polar = (r, a) => [r * Math.cos(a), centreY + r * Math.sin(a)];
  for (let i = 0; i < count; i++) {
    const a0 = start + sweep * i / count + 0.003;
    const a1 = start + sweep * (i + 1) / count - 0.003;
    const middle = (a0 + a1) / 2;
    const surfaces = inner ? palette.lime : palette.dressings;
    extruded(parent, [polar(radius, a0), polar(radius + thickness, a0),
      polar(radius + thickness, middle), polar(radius + thickness, a1),
      polar(radius, a1), polar(radius, middle)], depth, z, surfaces[i % surfaces.length]);
    if (inner) {
      const [x, y] = polar(radius + thickness * 0.56, middle);
      ornament(parent, x, y, z + depth, middle - Math.PI / 2, i % 2 === 0);
    }
  }
}

function ornament(parent, x, y, z, rotation, panel) {
  // Stylised panel edges and raised pellets, based on the surviving motif.
  const piece = new T.Group();
  piece.position.set(x, y, z);
  piece.rotation.z = rotation;
  parent.add(piece);
  if (panel) {
    box(piece, palette.joint, 0, 0, 0.006, 0.10, 0.14, 0.012);
    for (const side of [-1, 1]) {
      box(piece, palette.lime[0], 0.058 * side, 0, 0.022, 0.020, 0.16, 0.042);
    }
  } else {
    for (const dy of [-0.047, 0, 0.047]) {
      add(piece, new T.SphereGeometry(0.023, 7, 5), palette.lime[0], 0, dy, 0.016);
    }
  }
}

function gateway(base, completion) {
  const name = 'Romanesque south gateway';
  const portal = frame(base, name, gate.position, gate.angle, gate.threshold);
  const upper = frame(completion, 'Masonry above the south gateway', gate.position, gate.angle, gate.threshold);
  const half = 1.27;
  const outer = 1.84;
  const front = gate.depth / 2;
  const system = archWall(portal, palette.stone, gate.span, -1.5, 5.5, half, 2.91, 0.37, gate.depth - 0.35, -front);
  const [centre, radius, angle] = system;
  archWall(portal, palette.stone, gate.span, -1.5, 5.5, outer, 2.86, outer, 0.35, front - 0.35);
  // The shallow segmental doorway is recessed within the larger round arch.
  const tympanum = [[-outer, 2.86]];
  for (let i = 1; i <= 28; i++) {
    const theta = Math.PI * (1 - i / 28);
    tympanum.push([outer * Math.cos(theta), 2.86 + outer * Math.sin(theta)]);
  }
  tympanum.push([half, 2.85]);
  for (let i = 0; i <= 24; i++) {
    const x = half * (1 - 2 * i / 24);
    tympanum.push([x, centre + Math.sqrt(radius ** 2 - x ** 2)]);
  }
  tympanum.push([-half, 2.85]);
  extruded(portal, tympanum, 0.09, front - 0.31, palette.tympanum);
  archStones(portal, [2.86, outer, 0], 0.32, 0.17, front - 0.05, 21, false);
  archStones(portal, system, 0.24, 0.14, front - 0.27, 17, true);
  roundBand(portal, palette.dressings[0], 2.86, front + 0.11, outer + 0.028, 0.058);
  roundBand(portal, palette.lime[0], centre, front - 0.08, radius + 0.022, 0.027, angle, Math.PI - 2 * angle);

  for (const side of [-1, 1]) {
    for (let row = 0; row < 10; row++) {
      const y = 0.16 + row * 0.273;
      box(portal, palette.dressings[row % 3], side * 2.16, y, front + 0.021,
        row % 2 ? 0.57 : 0.64, 0.267, 0.19);
      box(portal, palette.lime[row % 3], side * (half + 0.12), y, front - 0.22, 0.232, 0.267, 0.19);
      ornament(portal, side * (half + 0.12), y, front - 0.125, 0, row % 2 === 0);
    }
    add(portal, new T.CylinderGeometry(0.112, 0.13, 2.45, 14),
      palette.dressings[0], outer * side, 1.42, front + 0.062);
    box(portal, palette.lime[1], outer * side, 0.11, front + 0.044, 0.33, 0.21, 0.32);
    add(portal, new T.CylinderGeometry(0.19, 0.126, 0.22, 10),
      palette.dressings[0], outer * side, 2.70, front + 0.059);
    box(portal, palette.lime[1], outer * side, 2.829, front + 0.05, 0.37, 0.092, 0.33);
    for (const curl of [-1, 1]) {
      const scroll = new T.TorusGeometry(0.062, 0.021, 6, 14);
      add(portal, scroll, palette.dressings[0], outer * side + curl * 0.095, 2.764, front + 0.205);
    }
  }
  box(portal, palette.dressings[1], 0, -0.048, 0, 2.6, 0.096, gate.depth + 0.23);
  const deck = 7.05 - gate.threshold;
  box(upper, palette.stone, 0, (5.5 + deck) / 2, 0, gate.span, deck - 5.5, gate.depth);
  parapet(upper, gate.span, deck, front - 0.22);
}

function parapet(parent, length, deck, z) {
  box(parent, palette.stone, 0, deck + 0.29, z, length, 0.58, 0.49);
  box(parent, palette.cap, 0, deck + 0.59, z, length, 0.071, 0.55);
  const count = Math.max(1, Math.round(length / 2.3));
  const pitch = length / count;
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + 0.5) * pitch;
    const w = Math.min(1.14, pitch * 0.61);
    box(parent, palette.stone, x, deck + 0.95, z, w, 0.68, 0.47);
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
  const depth = 1.96;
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
      batteredFace(wall, joint + 0.16, low, batterTop - low, depth, 0.94, palette.stone);
      box(wall, palette.stone, 0, (batterTop + split) / 2, 0, joint, split - batterTop, depth);
      box(extension, palette.stone, 0, (split + deck) / 2, 0, joint, deck - split, depth);
      box(extension, palette.cap, 0, deck + 0.01, 0, joint, 0.085, depth + 0.09);
      parapet(extension, joint, deck, depth / 2 - 0.19);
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

function towers(base, completion) {
  for (const [index, tower] of plan.towers.entries()) {
    const position = point(tower.centre);
    const yaw = gate.angle - radians(tower.angle);
    const name = tower.name;
    const shell = frame(base, name + ' lower masonry', position, yaw);
    const upper = frame(completion, name + ' upper volume', position, yaw);
    const depth = 1.36;
    const width = tower.side;
    const plinthTop = index === 0 ? 1.95 : 2.88;
    const ground = Math.min(-1, height(...position) - 2);
    const faces = [[0, width / 2 - depth / 2], [width / 2 - depth / 2, 0],
      [0, -(width / 2 - depth / 2)], [-(width / 2 - depth / 2), 0]];
    const faceWidth = width - 0.02;
    for (const [side, [x, z]] of faces.entries()) {
      const angle = side * Math.PI / 2;
      const lowerFace = frame(shell, name + ' face', [x, z], angle);
      const upperFace = frame(upper, name + ' upper face', [x, z], angle);
      const towardWard = index === 0 ? side === 2 : side === 1;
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
  palette.stone = material('#d0c5ab', masonry);
  palette.cap = material('#a2967e');
  palette.deck = material('#675647');
  palette.footing = material('#9e794e', masonry);
  palette.tympanum = material('#e6dbc5', { map: ashlar() });
  palette.quoins = ['#8f8068', '#958871', '#8d7d66'].map(colour => material(colour));
  palette.dressings = ['#a0927c', '#ad9e84', '#9c8f7a'].map(colour => material(colour));
  palette.lime = ['#d1be9a', '#c4af8b', '#cdb898'].map(colour => material(colour));
  palette.joint = material('#564738');

  const base = frame(scene, 'Recorded masonry, interpreted envelope', [0, 0]);
  const completion = frame(scene, 'Inferred curtain and speculative tower tops', [0, 0]);
  const footings = frame(scene, 'Recorded foundations comparison', [0, 0]);
  curtain(base, completion);
  towers(base, completion);
  gateway(base, completion);
  foundations(footings);
  return { completion, footings };
}
