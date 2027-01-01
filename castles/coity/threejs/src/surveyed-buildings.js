import * as THREE from "three";
import plan from "./Layout.json";
import { groundHeight } from "./ground.js";
import { archProfile, block, coping, crenellate, drum, groupAt, roof, section } from "./masonry.js";
import { masonryFacing } from "./facing.js";
import { gateCorbels, gateDoorDress, gatePortcullis, gateQuoins, northGateMouth } from "./north-east-gate.js";

const quarter = Math.PI / 2;
export const aperture = (x, y, width, height, style = "pointed", extra = {}) => ({ x, y, width, height, style, ...extra });

function openingHead({ width, height, style, rise = height * .27 }) {
  if (style === "square") return [[-width / 2, height], [width / 2, height]];
  if (style === "trefoil") {
    const lobes = [[-1,0],[-.90,.52],[-.67,.64],[-.48,.51],[-.30,.78],[0,1],
      [.30,.78],[.48,.51],[.67,.64],[.90,.52],[1,0]];
    return lobes.map(([x, y]) => [x * width / 2, height - rise + y * rise]);
  }
  return archProfile(width, height - rise, rise, style === "pointed");
}

function apertureOutline(spec) {
  const { x, y, width } = spec;
  return [[-width / 2, 0], [width / 2, 0], ...openingHead(spec).reverse()]
    .map(([u, v]) => [u + x, v + y]);
}

export function dressOpening(frame, material, spec, glaze) {
  const { x, y, width, height, style, dressing = .14, hood = false, mullion = false } = spec;
  const inset = .03;
  const face = .045;
  const jamb = style === "square" ? height : height - (spec.rise ?? height * .27);
  const steps = Math.max(1, Math.round(jamb / .40));
  for (const side of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const course = jamb / steps;
      block(frame, material, dressing * (1 + (i % 2) * .25), course - .012, .13,
        x + side * (width / 2 + dressing * .49), y + course * (i + .5), face);
    }
  }

  const inside = openingHead(spec);
  const outside = openingHead({ ...spec, width: width + dressing * 2, height: height + dressing,
    rise: style === "square" ? 0 : height - jamb + dressing });
  for (let i = 1; i < inside.length; i++) {
    const edge = points => {
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[i];
      const trim = style === "square" ? 0 : .025;
      return [[THREE.MathUtils.lerp(ax, bx, trim), THREE.MathUtils.lerp(ay, by, trim)],
        [THREE.MathUtils.lerp(bx, ax, trim), THREE.MathUtils.lerp(by, ay, trim)]];
    };
    const [a,b] = edge(inside);
    const [c,d] = edge(outside);
    section(frame, material, [a,b,d,c], .11, x, y, inset);
  }

  if (y > .30) block(frame, material, width + dressing * 2.4, .12, .20, x, y - .035, .035);
  if (hood) {
    const span = width + .56;
    const cap = y + height + .19;
    block(frame, material, span + .28, .115, .23, x, cap, .08);
    for (const side of [-1, 1]) {
      block(frame, material, .115, .35, .20, x + side * span / 2, cap - .13, .08);
    }
  }
  if (mullion) block(frame, material, .115, height - .04, .29, x, y + (height - .04) / 2, -.08);
  // Reuse the cut in the wall, including its curved head, for selected
  // reconstructed windows. The optional fitting stays out of the stone bake.
  glaze?.(frame, spec, apertureOutline({ ...spec, x: 0, y: 0 }));
}

// Face quads with a repeatable masonry UV scale, independent of their shape.
function lining(frame, material, quads) {
  if (!quads.length) return;
  const positions = [];
  const uvs = [];
  for (const quad of quads) {
    const [a, b, , d] = quad.map(p => new THREE.Vector3(...p));
    const u = a.distanceTo(b), v = a.distanceTo(d);
    const anchor = a.x * .63 + a.z * .51;
    const coords = [[anchor, a.y], [anchor + u, a.y], [anchor + u, a.y + v], [anchor, a.y + v]];
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...quad[index]);
      uvs.push(...coords[index]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  frame.add(new THREE.Mesh(geometry, material));
}

export function wallPanel(frame, material, from, to, bottom, top, thickness, openings = [], facing) {
  const outline = [[from, bottom], [to, bottom], [to, top], [from, top]];
  const holes = openings.map(opening => opening.outline ?? apertureOutline(opening));
  if (openings.some(opening => opening.splay)) {
    const reveal = Math.min(.26, thickness * .36);
    const rear = openings.map((opening, i) => {
      if (!opening.splay) return holes[i];
      // Widen the working aperture inside the wall and retain its front jambs.
      const width = opening.width + 2 * opening.splay;
      return apertureOutline({ ...opening, width });
    });
    section(frame, material, outline, reveal, 0, 0, -reveal, 0, holes);
    section(frame, material, outline, thickness - reveal, 0, 0, -thickness, 0, rear);
    for (const [i, opening] of openings.entries()) {
      if (!opening.splay) continue;
      const outer = holes[i];
      const inner = rear[i];
      const quads = outer.map((point, j) => {
        const next = (j + 1) % outer.length;
        return [[...point, -reveal], [...outer[next], -reveal],
          [...inner[next], -thickness], [...inner[j], -thickness]];
      });
      lining(frame, material, quads);
    }
  } else {
    section(frame, material, outline, thickness, 0, 0, -thickness, 0, holes);
  }
  if (facing) {
    masonryFacing(frame, facing.material, {
      ...facing,
      left: from, right: to, bottom: Math.max(facing.bottom ?? bottom, bottom), top,
      outlines: holes,
    });
  }
}

export function facade(frame, side, offset) {
  const face = new THREE.Group();
  face.rotation.y = side * quarter;
  face.translateZ(offset);
  frame.add(face);
  return face;
}

function batter(frame, m, span, outward = 0.39, low = -1.45, top = 1.15) {
  const rake = [[0, low], [outward, low], [0, top], [-.13, top], [-.13, low]];
  section(frame, m.mortar, rake, span, span / 2, 0, 0, -quarter);
  masonryFacing(frame, m.rubble, {
    left: -span / 2, right: span / 2, bottom: low, top, seed: Math.round(span * 887),
    kind: "plinth", gate: true, surface: (_, y) => outward * (top - y) / (top - low),
  });
  block(frame, m.ashlar[1], span, .105, .21, 0, top - .037, -.021);
}

function batterBetween(frame, m, from, to, projection, bottom, top) {
  const flank = new THREE.Group();
  flank.position.x = (from + to) / 2;
  frame.add(flank);
  batter(flank, m, to - from, projection, bottom, top);
}

function quoins(frame, material, from, to, bottom, top, thickness = .11) {
  const course = .43;
  for (let y = bottom; y + course / 2 < top; y += course) {
    const index = Math.round((y - bottom) / course);
    for (const x of [from, to]) {
      const width = index % 2 === 0 ? .26 : .39;
      block(frame, material, width, course - .025, thickness,
        x + (x === from ? 1 : -1) * (width / 2 - .025), y + course / 2, .024);
    }
  }
}

function corbelTable(frame, material, from, to, y, spacing, scale = 1) {
  const count = Math.max(2, Math.round((to - from) / spacing));
  for (let i = 0; i < count; i++) {
    const x = THREE.MathUtils.lerp(from, to, i / (count - 1));
    block(frame, material, .26 * scale, .20 * scale, .24 * scale, x, y - .16 * scale, .04);
    block(frame, material, .31 * scale, .19 * scale, .40 * scale, x, y, .12);
  }
}

function crownFacing(frame, material, offset, left, right, bottom, top, seed) {
  masonryFacing(facade(frame, 0, offset), material, { left, right, bottom, top, seed });
}

function ribStones(frame, material, x, z, intrados, upper) {
  const profile = upper ?
    [[-.098,.073],[.098,.073],[.098,-.048],[.055,-.146],[-.055,-.146],[-.098,-.048]] :
    [[-.147,.094],[.147,.094],[.147,-.155],[-.147,-.155]];
  const across = new THREE.Vector3(z, 0, -x).normalize();
  const pointAt = t => new THREE.Vector3(x * t, intrados(t) - .087, z * t);
  const count = Math.ceil(Math.hypot(x, z) / .26);
  for (let i = 0; i < count; i++) {
    const a = pointAt((i + .018) / count);
    const b = pointAt((i + .982) / count);
    const tangent = b.clone().sub(a);
    const length = tangent.length();
    tangent.normalize();
    const up = new THREE.Vector3().crossVectors(tangent, across);
    const stone = section(frame, material[i % material.length], profile, length, a.x, a.y, a.z);
    stone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, up, tangent));
  }
}

function vault(anchored, reconstructed, m, chamber, level, rise, upper) {
  const [a, b] = chamber.map(size => size / 2);
  const spring = upper ? 1.56 : 1.34;
  const drumTop = spring - .18;
  const ribs = [[a,0],[a,b],[0,b],[-a,b],[-a,0],[-a,-b],[0,-b],[a,-b]];
  const intrados = t => level + spring + (rise - spring) * Math.sin(Math.PI * t) ** .72 + (t - .5) * .34;
  const pierRadius = upper ? .61 : .63;
  drum(anchored, m.gate.mortar, pierRadius - .026, drumTop, 0, level + drumTop / 2, 0, 1, 8);
  const pierCourses = Math.max(1, Math.round(drumTop / .31));
  const bed = drumTop / pierCourses;
  for (let i = 0; i < pierCourses; i++) {
    drum(anchored, m.gate.ashlar[(i + Number(upper)) % 4], pierRadius, bed - .01,
      0, level + bed * (i + .5), 0, 1, 8);
  }
  drum(reconstructed, m.gate.ashlar[0], .73, .115, 0, level + .048, 0, 1, 8);
  drum(reconstructed, m.gate.ashlar[2], .68, .17, 0, level + drumTop, 0, 1, 8);

  // The surveyed springers and centre pier carry eight interpreted rib runs.
  const positions = [];
  const uv = [];
  const indices = [];
  const divisions = 24;
  const voussoirs = m.gate.lining.map(() => []);
  for (let i = 0; i < ribs.length; i++) {
    const [x, z] = ribs[i];
    const [nextX, nextZ] = ribs[(i + 1) % ribs.length];
    for (let step = 0; step <= divisions; step++) {
      const t = step / divisions;
      const h = intrados(t);
      for (const [u, v] of [[x,z],[nextX,nextZ]]) {
        positions.push(u * t, h, v * t);
        uv.push(u * t, v * t);
      }
      if (step > 0) {
        const k = positions.length / 3 - 4;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const rows = 12;
    const faceAt = (t, across) => [
      t * THREE.MathUtils.lerp(x, nextX, across),
      intrados(t) - .024,
      t * THREE.MathUtils.lerp(z, nextZ, across),
    ];
    for (let row = 0; row < rows; row++) {
      const start = (row + .014) / rows;
      const end = (row + .986) / rows;
      const cols = Math.max(1, Math.round(Math.hypot(nextX - x, nextZ - z) * end / .47));
      const shift = row % 2 ? .45 : 0;
      for (let j = 0; j <= cols; j++) {
        const left = Math.max(0, (j - shift) / cols) + .003;
        const right = Math.min(1, (j + 1 - shift) / cols) - .003;
        if (right <= left) continue;
        const t = (start + end) / 2;
        const pick = ((i * 9 + row * 13 + j * 11) ^ (j >> 1)) % voussoirs.length;
        voussoirs[pick].push(
          [faceAt(start, left), faceAt(t, left), faceAt(t, right), faceAt(start, right)],
          [faceAt(t, left), faceAt(end, left), faceAt(end, right), faceAt(t, right)],
        );
      }
    }
    ribStones(reconstructed, m.ribs, x, z, intrados, upper);
    block(anchored, m.dressed, .30, .33, .36, x * .95, level + spring + .08, z * .95);
  }

  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  reconstructed.add(new THREE.Mesh(shell, m.vault));
  voussoirs.forEach((quads, i) => lining(reconstructed, m.gate.lining[i], quads));
}

function vaultFlags(frame, m, [width, depth], level, seed) {
  const rows = Math.ceil(depth / .61);
  const cols = Math.ceil(width / .83);
  const step = depth / rows;
  const span = width / cols;
  for (let i = 0; i < rows; i++) {
    const shift = i % 2 ? .49 : 0;
    for (let j = -1; j < cols; j++) {
      const a = Math.max(-width / 2, -width / 2 + (j + shift) * span) + .008;
      const b = Math.min(width / 2, -width / 2 + (j + 1 + shift) * span) - .008;
      if (b <= a) continue;
      const z = -depth / 2 + step * (i + .5);
      const nudge = .006 * Math.sin(75 * i + 84 * j + seed);
      block(frame, m.ashlar[(i * 7 + (j + 1) * 13 + seed) % m.ashlar.length],
        b - a, .09, step - .016, (a + b) / 2, level - .025 + nudge, z);
    }
  }
}

export function keepMasonry(anchored, reconstructed, roofs, m) {
  const keep = plan.buildings.keep;
  const [width, depth] = keep.size;
  const base = groundHeight(...keep.center) - .28;
  const yaw = THREE.MathUtils.degToRad(keep.angle);
  const planWalls = groupAt(keep.center, base, yaw);
  const rebuilt = groupAt(keep.center, base, yaw);
  anchored.add(planWalls);
  reconstructed.add(rebuilt);

  const baseOpenings = [
    [aperture(3.58, -.10, 1.31, 2.30)],
    [aperture(1.12, .77, .20, .66, "round", { splay: .26 })],
    [],
    [aperture(2.48, .84, .21, .64, "round", { splay: .26 })],
  ];
  const midOpenings = [
    [aperture(-1.05, 5.35, .72, 1.48, "pointed", { splay: .18 })],
    [],
    [aperture(-.92, 4.78, .67, 1.25, "pointed", { splay: .23 }), aperture(.85, 8.58, 1.03, 1.51, "pointed", { mullion: true, splay: .12 })],
    [aperture(.8, 8.85, .65, 1.29, "pointed", { splay: .17 })],
  ];
  for (let side = 0; side < 4; side++) {
    const [w, d] = side % 2 ? [depth, width] : [width, depth];
    const from = -w / 2;
    const to = w / 2;
    const lower = facade(planWalls, side, d / 2);
    const upper = facade(rebuilt, side, d / 2);
    wallPanel(lower, m.gate.mortar, from, to, -1.6, 3.35, keep.wall, baseOpenings[side],
      { material: m.gate.rubble, seed: 220 + side, bottom: 1.15, gate: true, kind: "plinth" });
    wallPanel(upper, m.gate.mortar, from, to, 3.35, keep.height, keep.wall, midOpenings[side],
      { material: m.gate.rubble, seed: 270 + side, gate: true });
    for (const opening of baseOpenings[side]) dressOpening(lower, m.dressed, opening);
    for (const opening of midOpenings[side]) dressOpening(upper, m.dressed, opening, m.glaze);
    if (side === 0) {
      batterBetween(lower, m.gate, from + .06, 2.64);
      batterBetween(lower, m.gate, 4.50, to - .06);
      block(lower, m.dressed, 1.46, .19, .92, 3.58, -.075, .21);
    } else {
      batter(lower, m.gate, w - .18);
    }
    corbelTable(side === 2 ? lower : upper, m.dressed, from + .50, to - .50, 11.31, 1.03, 1.18);
    block(upper, m.gate.mortar, w, .70, .53, 0, keep.height + .35, -.22);
    crownFacing(upper, m.gate.rubble, .045, from, to, keep.height, keep.height + .70, 283 + side);
    coping(upper, m.gate, from, to, keep.height + .70, -.20, .64);
    const span = w / 2 - keep.wall + .025;
    const inward = facade(planWalls, side + 2, keep.wall - d / 2);
    const mirror = opening => apertureOutline({ ...opening, x: -opening.x,
      width: opening.width + 2 * (opening.splay ?? 0) });
    for (const [level, top, openings, seed] of [
      [-.02, 3.28, baseOpenings[side], 1215], [3.45, 7.12, midOpenings[side], 1261],
    ]) {
      masonryFacing(inward, m.gate.rubble, {
        left: -span, right: span, bottom: level, top, outlines: openings.map(mirror),
        // The old proxy's 19 mm recess would swallow compact relief.
        // Seat the displayed facing on the finished interior plane.
        seed: seed + side, gate: true, surface: () => m.gate.rubble.userData.flush ? 0 : -.019,
      });
    }
  }
  gateQuoins(planWalls, m.gate, -width / 2, width / 2, depth, 1.24, 3.34);
  gateQuoins(rebuilt, m.gate, -width / 2, width / 2, depth, 3.35, keep.height);

  block(planWalls, m.gate.mortar, width - .55, .25, depth - .65, 0, -.14, 0);
  for (const [index, [level, crown]] of keep.vaults.entries()) {
    vault(planWalls, rebuilt, m, keep.chamber, level, crown - level - .12, index === 1);
    vaultFlags(rebuilt, m.gate, keep.chamber, level, 116 + index);
    const deck = index === 0 ? keep.vaults[1][0] : 7.20;
    block(rebuilt, m.gate.mortar, width - .43, .19, depth - .43, 0, deck - .09, 0);
  }
  const pitched = groupAt(keep.center, base, yaw);
  roofs.add(pitched);
  roof(pitched, m, width - 1.05, depth - 1.3, keep.height - .27, keep.roof);

  const annexe = plan.buildings.annexe;
  const [aw, ad] = annexe.size;
  const annexeWalls = groupAt(annexe.center, base, yaw);
  const annexeUpper = groupAt(annexe.center, base, yaw);
  const annexeRoof = groupAt(annexe.center, base, yaw);
  anchored.add(annexeWalls);
  reconstructed.add(annexeUpper);
  roofs.add(annexeRoof);
  for (const side of [0, 1, 2]) {
    const [w, d] = side === 1 ? [ad, aw] : [aw, ad];
    const bottom = facade(annexeWalls, side, d / 2);
    const top = facade(annexeUpper, side, d / 2);
    const openings = side === 1 ? [aperture(-1.52, 6.20, .60, 1.26), aperture(1.47, 6.20, .60, 1.26)] :
      [aperture(.3, 7.3, .47, .94, "square")];
    for (const opening of openings) opening.splay = .14;
    wallPanel(bottom, m.gate.mortar, -w / 2, w / 2, -2.15, 3.5, annexe.wall, [],
      { material: m.gate.rubble, seed: 309 + side, gate: true, kind: "plinth" });
    wallPanel(top, m.gate.mortar, -w / 2, w / 2, 3.5, annexe.height, annexe.wall, openings,
      { material: m.gate.rubble, seed: 322 + side, gate: true });
    for (const opening of openings) dressOpening(top, m.dressed, opening, side === 1 ? m.glaze : undefined);
    quoins(bottom, m.dressed, -w / 2, w / 2, 0, 3.5);
    quoins(top, m.dressed, -w / 2, w / 2, 3.5, annexe.height);
  }
  block(annexeUpper, m.stone, aw, .20, ad, 0, annexe.height - .09, 0);
  roof(annexeRoof, m, aw, ad, annexe.height, annexe.roof);
  const reach = ad / 2;
  const pitch = Math.atan2(annexe.roof, reach);
  for (const side of [-1, 1]) {
    const flashing = new THREE.Group();
    flashing.position.set(-aw / 2 + .24, annexe.height + annexe.roof / 2 + .067, side * reach / 2);
    flashing.rotation.x = side * pitch;
    annexeRoof.add(flashing);
    block(flashing, m.gate.iron, .28, .035, Math.hypot(reach, annexe.roof), 0, 0, 0);
  }
}

export function chapelMasonry(anchored, reconstructed, m) {
  const { center, size: [width, depth], angle, height } = plan.buildings.chapel;
  const datum = groundHeight(...center) - .10;
  const yaw = THREE.MathUtils.degToRad(angle);
  const walls = groupAt(center, datum, yaw);
  const dressing = groupAt(center, datum, yaw);
  anchored.add(walls);
  reconstructed.add(dressing);
  const eastWindow = aperture(.04, 4.16, 1.28, 3.48, "pointed", { rise: .96, mullion: true, dressing: .18, splay: .21 });
  for (let side = 0; side < 4; side++) {
    const [w, d] = side % 2 ? [depth, width] : [width, depth];
    wallPanel(facade(walls, side, d / 2), m.gate.mortar,
      -w / 2, w / 2, -1.65, height, .95, side === 1 ? [eastWindow] : [],
      { material: m.gate.rubble, seed: 670 + side, gate: true, kind: "plinth" });
    quoins(facade(dressing, side, d / 2), m.gate.ashlar[1], -w / 2, w / 2, -.15, height);
  }
  dressOpening(facade(dressing, 1, width / 2), m.dressed, eastWindow, m.glaze);
  block(walls, m.stone, width - .3, .22, depth - .3, 0, 3.94, 0);
}

const gateDetails = {
  west: {
    join: 4.35, bottom: -1.25, mouth: "round", seed: 801,
    front: [],
    rear: [aperture(-.15, 4.72, .62, 1.22, "square")],
  },
  middle: {
    join: 3.47, bottom: -1.19, mouth: "pointed", seed: 403,
    front: [aperture(4.55, 4.13, .65, .97)],
    rear: [aperture(-4.60, 4.10, .75, 1.11)],
  },
  northeast: {
    join: 6.14, bottom: -4.30, mouth: "pointed", seed: 502,
    front: [
      aperture(-.09, 4.01, 1.03, .92, "round", { mullion: true, dressing: .12, hood: true }),
      aperture(.04, 7.12, .93, 1.50, "square", { dressing: .17 }),
    ],
    rear: [aperture(.16, 4.14, .50, 1.01, "square"), aperture(.14, 7.49, .64, 1.10, "square")],
  },
  south: {
    join: 3.50, bottom: -3.55, mouth: "pointed", seed: 821,
    front: [aperture(-1.03, 4.48, .58, 1.56, "trefoil"), aperture(3.27, 4.48, .61, 1.56, "trefoil")],
    rear: [aperture(-1.20, 4.47, .60, 1.26)],
  },
};

function gateFront(root, additions, m, spec, detail, side, key) {
  const sign = side === 0 ? 1 : -1;
  const [from, to] = sign === 1 ? spec.flanks : spec.flanks.map(x => -x).reverse();
  const offset = spec.depth / 2;
  const lower = facade(root, side, offset);
  const upper = facade(additions, side, offset);
  const front = side === 0;
  const northeastern = key === "northeast";
  const west = key === "west";
  const doorway = aperture(0, -.105, spec.opening, spec.spring + spec.rise + .105, detail.mouth, {
    rise: spec.rise, dressing: west ? .20 : .19, hood: front && key === "south",
  });
  const windows = front ? detail.front : detail.rear;
  const lowerWindows = windows.filter(spec => spec.y < detail.join);
  const upperWindows = windows.filter(spec => spec.y >= detail.join);
  const putlogs = northeastern && front ? [1.62, 3.69, 4.98].flatMap(y =>
    [-2.04, 2.04].map(x => aperture(x, y, .19, .18, "square"))) : [];
  const mouth = northeastern ? { outline: northGateMouth(front) } : doorway;
  const core = m.gate.mortar;
  const ashlar = m.gate.ashlar[2];
  const facing = {
    material: m.gate.rubble,
    seed: detail.seed + side,
    ironBeds: northeastern && front,
    gate: true,
  };

  wallPanel(lower, core, from, to, detail.bottom, detail.join, .84, [mouth, ...lowerWindows, ...putlogs], facing);
  if (northeastern) {
    gateDoorDress(lower, m.gate, spec, front);
    for (const { x, y, width, height } of putlogs) {
      block(lower, core, width + .03, height + .03, .13, x, y + height / 2, -.41);
    }
  } else {
    // The west outer arch and middle gate upper arch are inferred completions.
    dressOpening((west && front) || key === "middle" ? upper : lower, ashlar, doorway);
  }
  const glaze = front && (northeastern || key === "south") ? m.glaze : undefined;
  for (const opening of lowerWindows) dressOpening(lower, ashlar, opening, glaze);
  wallPanel(northeastern ? lower : upper, core, from, to, detail.join, spec.height, .76, upperWindows,
    facing && { ...facing, seed: facing.seed + 27 });
  for (const opening of upperWindows) dressOpening(upper, ashlar, opening, glaze);
  if (key === "south") {
    quoins(lower, m.dressed, from, to, -.28, detail.join);
    if (front) {
      batterBetween(lower, m.gate, from, -1.52, .43, -1.75, 2.02);
      batterBetween(lower, m.gate, 1.54, to, .43, -1.75, 2.02);
    }
  }
  return upper;
}

function vaultPassage(frame, m, width, spring, rise, from, to, pointed, openSide = false) {
  const head = archProfile(width, spring, rise, pointed);
  const profile = head.slice().reverse();
  const jamb = openSide ? spring : -.34;
  const outline = [
    [-width / 2 - .46, jamb], [-width / 2 - .46, spring + rise + .48],
    [width / 2 + .46, spring + rise + .48], [width / 2 + .46, jamb],
  ];
  if (openSide) outline.push(...profile);
  else outline.push([width / 2, jamb], ...profile, [-width / 2, jamb]);
  section(frame, m.gate.mortar, outline, to - from, 0, 0, from);
  const shape = openSide ? head : [
    [head[0][0], jamb], [head[0][0], spring * .36], [head[0][0], spring * .68],
    ...head, [head.at(-1)[0], spring * .68], [head.at(-1)[0], spring * .36], [head.at(-1)[0], jamb],
  ];
  const tiles = m.gate.lining.map(() => []);
  const depth = to - from;
  const across = Math.round(depth / .58);
  for (let row = 0; row < shape.length - 1; row++) {
    const [a, b] = shape.slice(row, row + 2);
    const point = (t, z) => [
      THREE.MathUtils.lerp(a[0], b[0], t) * .992,
      THREE.MathUtils.lerp(a[1], b[1], t) - (a[1] === b[1] ? .012 : .008),
      z,
    ];
    const offset = row % 2 ? .36 : 0;
    for (let j = 0; j <= across; j++) {
      const start = from + depth * Math.max(0, (j - offset) / across) + .008;
      const end = from + depth * Math.min(1, (j + 1 - offset) / across) - .008;
      if (end <= start) continue;
      tiles[((row * 7 + j * 19) ^ (j >> 1)) % tiles.length]
        .push([point(.025, start), point(.975, start), point(.975, end), point(.025, end)]);
    }
  }
  tiles.forEach((quads, i) => lining(frame, m.gate.lining[i], quads));
}

function gateFittings(frame, m, spec, key) {
  const middle = key === "middle";
  const z = spec.depth / 2 - (middle ? 3.0 : 1.30);
  const bottom = middle ? 2.62 : 2.30;
  const width = spec.opening - .12;
  const count = Math.ceil(width / .32);
  const spacing = width / count;
  for (let i = 0; i <= count; i++) {
    const x = -width / 2 + i * spacing;
    const end = bottom + .085 * Math.abs(x) / (width / 2);
    block(frame, m.wood, .092, .90, .125, x, end + .45, z);
    section(frame, m.iron, [[-.044, .09], [0, 0], [.044, .09]], .095, x, end - .08, z - .046);
  }
  block(frame, m.wood, width + .12, .13, .132, 0, bottom + .42, z + .018);
  if (!middle) return;

  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    leaf.position.set(side * (spec.opening / 2 - .088), 0, z - 1.45);
    leaf.rotation.y = Math.PI / 2;
    frame.add(leaf);
    const plank = spec.opening / 12;
    for (let i = 0; i < 6; i++) {
      block(leaf, m.wood, plank - .013, 2.26, .112, (i + .5) * plank, 1.21, 0);
    }
    for (const y of [.69, 1.79]) {
      block(leaf, m.iron, plank * 4.7, .060, .036, plank * 2.4, y, -side * .066);
    }
  }
}

export function gateMasonry(anchored, reconstructed, roofs, m, key, fittings = null) {
  const spec = plan.gates[key];
  const detail = gateDetails[key];
  const { center, outward: [e,n], flanks: [left,right], depth, height, opening } = spec;
  const northeastern = key === "northeast";
  const floor = groundHeight(...center) - .10;
  const yaw = Math.atan2(e, -n);
  const lower = groupAt(center, floor, yaw);
  const upper = groupAt(center, floor, yaw);
  anchored.add(lower);
  reconstructed.add(upper);
  if (fittings) {
    const timber = groupAt(center, floor, yaw);
    fittings.add(timber);
    if (northeastern) gatePortcullis(timber, m.gate, spec);
    else gateFittings(timber, m, spec, key);
  }
  const limits = [-depth / 2 + .77, depth / 2 - .77];
  const width = right - left;
  const lateral = (right + left) / 2;
  const sideDepth = .81;
  for (const side of [0, 2]) {
    const front = gateFront(lower, upper, m, spec, detail, side, key);
    const [from,to] = side === 0 ? spec.flanks : [-right,-left];
    if (northeastern || key === "south") {
      const corbels = northeastern && side === 0 ? lower : upper;
      const face = corbels === lower ? facade(lower, side, depth / 2) : front;
      if (northeastern && side === 0) {
        gateCorbels(face, m.gate, [-1.56, 1.64], height - .30);
      } else {
        corbelTable(face, m.dressed, from + .18, to - .18, height - .27, .61, .83);
      }
      block(front, m.stone, width + .36, 1.21, .54, (from + to) / 2, height + .42, .13);
      if (side === 0) crownFacing(front, m.facing, .40, from - .18, to + .18, height - .185, height + 1.025, detail.seed + 52);
      const count = key === "northeast" ? 3 : 4;
      const spacing = width / count;
      for (let i = 0; i < count; i++) {
        const x = from + (i + .5) * spacing;
        block(front, m.stone, spacing * .76, .94, .56, x, height + 1.50, .15);
        if (side === 0) crownFacing(front, m.facing, .43,
          x - spacing * .38, x + spacing * .38, height + 1.03, height + 1.97, detail.seed + 73 + i);
      }
    }
  }

  for (const side of [1, 3]) {
    const x = side === 1 ? right : left;
    const faceAt = side === 1 ? x : -x;
    const sideWall = facade(lower, side, faceAt);
    const sideUpper = facade(northeastern ? lower : upper, side, faceAt);
    const loop = northeastern && side === 1 ? [aperture(.47, 7.0, .44, 1.13, "square")] : [];
    const inset = .12;
    const core = m.gate.mortar;
    const facing = { material: m.gate.rubble, seed: detail.seed + 16 * side, gate: true };
    wallPanel(sideWall, core, -depth / 2 + inset, depth / 2 - inset, detail.bottom, detail.join, sideDepth, [], facing);
    wallPanel(sideUpper, core, -depth / 2 + inset, depth / 2 - inset, detail.join, height, sideDepth, loop,
      facing && { ...facing, seed: facing.seed + 17 });
    for (const opening of loop) dressOpening(sideUpper, northeastern ? m.gate.ashlar[2] : m.dressed, opening);
    if (northeastern || key === "south") {
      const raised = facade(upper, side, faceAt);
      corbelTable(sideUpper, m.dressed, -depth / 2 + .4, depth / 2 - .4, height - .27, .64);
      block(raised, m.stone, depth + .33, 1.22, .54, 0, height + .42, .13);
      crenellate(raised, m.stone, -depth / 2, depth / 2, height + 1.03, .13, .54);
    }
  }

  const [from, to] = limits;
  if (northeastern) {
    gateQuoins(lower, m.gate, left, right, depth, -.24, height - .25);
  } else if (key === "middle") {
    // The gate runs beside the guardroom. The opening in its partition is cut through the wall.
    const partition = facade(lower, 1, opening / 2 + .48);
    const guardDoor = aperture(.89, -.09, .94, 2.03, "pointed");
    wallPanel(partition, m.gate.mortar, from, to, -.65, 2.85, .49, [guardDoor],
      { material: m.gate.rubble, seed: 483, gate: true });
    dressOpening(partition, m.dressed, guardDoor);
    block(lower, m.stone, .54, 2.96, to - from, -opening / 2 - .29, 1.15, 0);
    vaultPassage(upper, m, opening + .16, spec.spring + .03, spec.rise + .05, from, to, true, true);
  } else {
    const innerWidth = opening + .14;
    const frame = key === "south" ? upper : lower;
    vaultPassage(frame, m, innerWidth, spec.spring + .05, spec.rise + .04, from, to, detail.mouth === "pointed");
  }
  if (!northeastern) {
    gateQuoins(lower, m.gate, left, right, depth, -.27, detail.join);
    gateQuoins(upper, m.gate, left, right, depth, detail.join, height);
    const norm = Math.hypot(e,n);
    for (const end of [-1, 1]) {
      const z = end * (depth / 2 - .20);
      const grade = groundHeight(center[0] + e / norm * z, center[1] + n / norm * z);
      block(upper, m.gate.ashlar[end === 1 ? 0 : 2], opening + .22, .19, .38,
        0, grade - floor - .065, z);
    }
  }
  block(upper, m.stone, width - .04, .30, depth - .05, lateral, height - .155, 0);

  if (spec.roof) {
    const pitched = groupAt(center, floor, yaw);
    pitched.translateX(lateral);
    roofs.add(pitched);
    const inset = key === "south" ? .82 : 0;
    const eaves = key === "south" ? height + 1.72 : height - .02;
    if (key === "south") {
      block(pitched, m.stone, width - inset, eaves - height + .08, depth - inset,
        0, (height + eaves) / 2 - .04, 0);
    }
    if (key === "west") {
      pitched.rotation.y += quarter;
      roof(pitched, m, depth, width, eaves, spec.roof);
    } else {
      roof(pitched, m, width - inset, depth - inset, eaves, spec.roof);
    }
  }
  return floor;
}
