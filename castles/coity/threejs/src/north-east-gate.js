import * as THREE from "three";
import { block, groupAt, section } from "./masonry.js";

const wardWidth = 1.66;
const recess = .29;
const socket = 2.78;
const passageLevel = .04;
const deckLevel = .10;
const floor = -.23;
const lerp = THREE.MathUtils.lerp;

// Two circular arcs meet at the point. Each half is sampled in angular increments
// so the joints between voussoirs follow the radius of that half.
function head(width, springHeight, apex, band = 0) {
  const span = width / 2;
  const rise = apex - springHeight;
  const drop = .19;
  const centre = (span * span - rise * rise - 2 * rise * drop) / (2 * span);
  const radius = Math.hypot(span - centre, drop);
  const baseAngle = Math.atan2(drop, span - centre);
  const apexAngle = Math.atan2(rise + drop, -centre);
  const half = Array.from({ length: 7 }, (_, i) => {
    const t = lerp(baseAngle, apexAngle, i / 6);
    return [centre + (radius + band) * Math.cos(t), springHeight - drop + (radius + band) * Math.sin(t)];
  });
  // The extrados follows the radial joints, with a single shared apex.
  half.at(-1)[0] = 0;
  return [...half.map(([x, y]) => [-x, y]), ...half.slice(0, -1).reverse()];
}

function archHole(top) {
  return [[top[0][0], floor], [top.at(-1)[0], floor], ...top.slice().reverse()];
}

export function northGateMouth(front) {
  const inner = head(wardWidth, 2.25, 3.17);
  return front ? [[-1.27, floor], [1.27, floor], [1.27, 3.49], [-1.27, 3.49]] : archHole(inner);
}

function stone(m, index) {
  return m.ashlar[((index * 7) ^ (index >> 1)) % m.ashlar.length];
}

function radialEdge(path, i, t) {
  return [lerp(path[i][0], path[i + 1][0], t), lerp(path[i][1], path[i + 1][1], t)];
}

export function gateDoorDress(frame, m, spec, front) {
  const width = front ? spec.opening : wardWidth;
  const level = front ? spec.spring : 2.25;
  const apex = front ? spec.spring + spec.rise : 3.17;
  const plane = front ? -recess : 0;
  const clear = head(width, level, apex);
  const outside = head(width, level, apex, front ? .21 : .18);
  if (front) {
    // True square reveal. The masonry insert closes the recess around the arch,
    // and its sides are fully backed by the original tower envelope.
    section(frame, m.mortar, [[-1.30, floor - .10], [1.30, floor - .10], [1.30, 3.51], [-1.30, 3.51]],
      .59, 0, 0, -.88, 0, [archHole(clear)]);
    for (const side of [-1, 1]) {
      block(frame, stone(m, 2), .13, 3.43, .32, side * 1.285, 1.63, -.13);
      block(frame, stone(m, 1), .15, .21, .40, side * 1.26, 3.40, -.17);
    }
    block(frame, stone(m, 3), 2.69, .14, .39, 0, 3.52, -.155);
    block(frame, stone(m, 0), 2.77, .047, .18, 0, 3.61, .015);
  }

  for (let i = 0; i < clear.length - 1; i++) {
    const start = i === 0 ? 0 : .025;
    const end = i === clear.length - 2 ? 1 : .975;
    section(frame, stone(m, i), [
      radialEdge(clear, i, start), radialEdge(clear, i, end),
      radialEdge(outside, i, end), radialEdge(outside, i, start),
    ], .32, 0, 0, plane - .27 - (i % 3) * .003);
  }

  const beds = [floor, .31, .73, 1.16, 1.61, level];
  for (const side of [-1, 1]) {
    for (let i = 1; i < beds.length; i++) {
      const course = beds[i] - beds[i - 1];
      const band = .20 + (i % 2) * .07;
      block(frame, stone(m, i + (side > 0 ? 2 : 0)), band, course - .009, .33,
        side * (width / 2 + band / 2), beds[i - 1] + course / 2, plane - .11);
    }
  }
}

// Corner stones turn the corner with the same height and an alternating long leg.
export function gateQuoins(frame, m, from, to, depth, bottom, top) {
  const course = .42;
  for (let i = 0, y = bottom; y + course <= top + .02; i++, y += course) {
    for (const x of [from, to]) {
      const side = x === from ? -1 : 1;
      for (const end of [-1, 1]) {
        const face = (i + (end < 0 ? 1 : 0)) % 2 ? .28 : .40;
        const back = .66 - face;
        const tone = stone(m, i + (side > 0 ? 3 : 1));
        block(frame, tone, face, course - .012, .14, x - side * (face / 2 - .025),
          y + course / 2, end * (depth / 2 - .034));
        block(frame, tone, .137, course - .012, back, x - side * .035,
          y + course / 2, end * (depth / 2 - back / 2 - .094));
      }
    }
  }
}

export function gateCorbels(frame, m, ends, height) {
  for (const [i, x] of ends.entries()) {
    section(frame, stone(m, i + 1), [[-.17, 0], [-.15, -.22], [-.075, -.42],
      [.075, -.42], [.15, -.22], [.17, 0]], .29, x, height, -.08);
    block(frame, stone(m, i + 2), .38, .115, .39, x, height + .045, .065);
  }
}

function tunnelProfile(width, level, apex) {
  const arc = head(width, level, apex);
  return [[arc[0][0], floor], ...arc, [arc.at(-1)[0], floor]];
}

function liner(frame, material, quads, id) {
  const positions = [], uvs = [];
  for (const corners of quads) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z, u, v] = corners[i];
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.bakeSurface = { id, face: "quads" };
  frame.add(mesh);
}

function bakeTop(mesh, id) {
  mesh.userData.bakeSurface = { id, face: "top" };
}

export function gatePassage(frame, m, spec) {
  const end = spec.depth / 2;
  const channel = end - socket;
  const stations = [
    [-end, wardWidth, 2.25, 3.17], [-end + .84, wardWidth, 2.25, 3.17],
    [-end + 1.56, 1.97, 2.21, 3.24], [channel - .21, 1.97, 2.21, 3.24],
    [channel - .17, 2.22, 2.25, 3.36], [channel + .15, 2.22, 2.25, 3.36],
    [channel + .19, 1.92, 2.19, 3.20], [end - 1.21, 1.92, 2.19, 3.20],
    [end - .88, spec.opening, spec.spring, spec.spring + spec.rise],
    [end - recess, spec.opening, spec.spring, spec.spring + spec.rise],
  ];
  const beds = [];
  const rubble = m.lining.map(() => []);
  for (let i = 1; i < stations.length; i++) {
    const [z0, ...start] = stations[i - 1];
    const [z1, ...end] = stations[i];
    const a = tunnelProfile(...start);
    const b = tunnelProfile(...end);
    const point = (j, across, along, relief = 0) => {
      const x = lerp(lerp(a[j][0], a[j + 1][0], across), lerp(b[j][0], b[j + 1][0], across), along);
      const y = lerp(lerp(a[j][1], a[j + 1][1], across), lerp(b[j][1], b[j + 1][1], across), along);
      const spread = Math.hypot(x, Math.max(0, y - 1.6));
      const k = 1 - relief / Math.max(.1, spread);
      const z = lerp(z0, z1, along);
      return [x * k, y - Math.max(0, y - 1.6) * (1 - k), z, z, y + x * .35];
    };
    const tile = (j, u, v, q, r, relief) =>
      [point(j, u, q, relief), point(j, v, q, relief), point(j, v, r, relief), point(j, u, r, relief)];

    for (let j = 0; j < a.length - 1; j++) {
      beds.push(tile(j, 0, 1, 0, 1, 0));
      // The narrow station pairs are the sides of actual rebates.
      if (z1 - z0 < .35) continue;
      const rows = j === 0 || j === a.length - 2 ? 6 : 1;
      const columns = Math.max(1, Math.round((z1 - z0) / .43));
      for (let row = 0; row < rows; row++) {
        const stagger = (row + j) % 2 ? .40 : 0;
        const gap = .007 / (z1 - z0);
        for (let column = 0; column < columns + (stagger ? 1 : 0); column++) {
          const q = Math.max(0, (column - stagger) / columns) + gap;
          const r = Math.min(1, (column + 1 - stagger) / columns) - gap;
          if (r <= q) continue;
          rubble[((i * 7 + j * 5 + row * 3 + column * 11) ^ Math.floor(j / 2)) % rubble.length]
            .push(tile(j, (row + .028) / rows, (row + .972) / rows, q, r, .010 + (column % 3) * .003));
        }
      }
    }
  }
  liner(frame, m.mortar, beds, "passage/mortar");
  rubble.forEach((panels, i) => liner(frame, m.lining[i], panels, "passage/lining-" + i));
}

export function gatePaving(frame, m, spec) {
  const end = spec.depth / 2;
  const length = spec.depth - .76;
  const rows = Math.ceil(length / .45);
  const step = length / rows;
  bakeTop(block(frame, m.mortar, 2.11, .20, spec.depth, 0, passageLevel - .125, 0), "paving/base");
  for (let i = 0; i < rows; i++) {
    const z = -spec.depth / 2 + .25 + step * (i + .5);
    const split = i % 2 ? -.26 : .27;
    bakeTop(block(frame, stone(m, i), 1.05 + split - .009, .19, step - .011,
      (split - 1.05) / 2, passageLevel - .095, z), "paving/left-" + i);
    bakeTop(block(frame, stone(m, i + 1), 1.05 - split - .009, .19, step - .011,
      (split + 1.05) / 2, passageLevel - .095, z), "paving/right-" + i);
  }
  bakeTop(block(frame, stone(m, 2), 2.10, .22, .25, 0, passageLevel - .11, -end + .125), "paving/ward-threshold");
  bakeTop(block(frame, stone(m, 1), 2.33, .23, .51, 0, deckLevel - .115, end - .255), "paving/outer-sill");
}

export function gatePortcullis(frame, m, spec) {
  const z = spec.depth / 2 - socket;
  const height = 2.50;
  for (let i = -3; i <= 3; i++) {
    const x = i * .235;
    block(frame, m.timber[(i + 3) % 3], .08, .73, .103, x, height + .365, z);
    section(frame, m.iron, [[-.036,.11], [0,0], [.036,.11]], .080, x, height - .09, z - .04);
  }
  block(frame, m.timber[0], 1.64, .12, .11, 0, height + .43, z);
}

export function northGateFrame(spec) {
  const [e, n] = spec.outward;
  const norm = Math.hypot(e, n);
  return [e / norm, n / norm];
}

export function northGateCrossing(group, m, spec, datum, groundHeight) {
  const deck = groupAt(spec.center, datum, Math.atan2(spec.outward[0], -spec.outward[1]));
  group.add(deck);
  const start = spec.depth / 2;
  const end = start - .16 + 7.65;
  const [east, north] = northGateFrame(spec);
  const grade = groundHeight(spec.center[0] + end * east, spec.center[1] + end * north) - datum + .025;
  const level = z => lerp(deckLevel, grade, Math.max(0, (z - start - 2.85) / (end - start - 2.85)));
  const count = Math.ceil((end - start) / .245);
  const step = (end - start) / count;

  for (let i = 0; i < count; i++) {
    const z = start + (i + .5) * step;
    const plank = new THREE.Group();
    plank.position.set(0, level(z), z);
    plank.rotation.x = -Math.atan2(level(z + step / 2) - level(z - step / 2), step);
    deck.add(plank);
    const board = block(plank, m.timber[(i * 7 + (i >> 1)) % 3], 2.17 + .024 * Math.sin(2.3 * i),
      .12, step - .007, .012 * Math.sin(i * 3), -.06, 0);
    const uv = board.geometry.attributes.uv;
    for (let vertex = 0; vertex < uv.count; vertex++) {
      uv.setXY(vertex, uv.getY(vertex) + i * .41, uv.getX(vertex) * .72 + i * .237);
    }
    if (z < start + 3.3) {
      bakeTop(board, "crossing/board-" + i);
      for (const x of [-.72, .72]) block(plank, m.iron, .035, .008, .030, x, .004, 0);
    }
  }

  function beam(material, x, a, b, relativeY, width, height) {
    const ya = level(a) + relativeY;
    const yb = level(b) + relativeY;
    const span = new THREE.Group();
    span.position.set(x, (ya + yb) / 2, (a + b) / 2);
    span.rotation.x = -Math.atan2(yb - ya, b - a);
    deck.add(span);
    block(span, material, width, height, Math.hypot(b - a, yb - ya), 0, 0, 0);
  }

  for (const side of [-1, 1]) {
    beam(m.timber[0], side * .73, start - .12, start + 2.85, -.235, .19, .24);
    beam(m.timber[0], side * .73, start + 2.85, end - .08, -.235, .19, .24);
    for (const z of [start + .22, start + 2.85, start + 5.44, end - .18]) {
      block(deck, m.timber[1], .127, 1.12, .142, side * .98, level(z) + .36, z);
    }
    for (const rail of [.46, .86]) {
      beam(m.timber[2], side * .98, start + .20, start + 2.85, rail, .097, .105);
      beam(m.timber[2], side * .98, start + 2.85, end - .15, rail, .097, .105);
    }
  }
  block(deck, m.timber[0], 2.33, .245, .31, 0, deckLevel - .235, start - .04);
}
