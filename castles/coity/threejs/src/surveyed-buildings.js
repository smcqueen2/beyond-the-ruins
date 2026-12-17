import * as THREE from "three";
import plan from "./Layout.json";
import { groundHeight } from "./ground.js";
import { archProfile, block, crenellate, drum, groupAt, roof, section } from "./masonry.js";
import { masonryFacing } from "./facing.js";

const quarter = Math.PI / 2;
const aperture = (x, y, width, height, style = "pointed", extra = {}) => ({ x, y, width, height, style, ...extra });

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

function dressOpening(frame, material, spec) {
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
}

function wallPanel(frame, material, from, to, bottom, top, thickness, openings = [], facing) {
  const outline = [[from, bottom], [to, bottom], [to, top], [from, top]];
  const holes = openings.map(apertureOutline);
  section(frame, material, outline, thickness, 0, 0, -thickness, 0, holes);
  if (facing) {
    masonryFacing(frame, facing.material, {
      left: from, right: to, bottom: Math.max(facing.bottom ?? bottom, bottom), top,
      outlines: holes, seed: facing.seed, ironBeds: facing.ironBeds,
    });
  }
}

function facade(frame, side, offset) {
  const face = new THREE.Group();
  face.rotation.y = side * quarter;
  face.translateZ(offset);
  frame.add(face);
  return face;
}

function batter(frame, material, span, outward = 0.39, low = -1.45, top = 1.15) {
  const rake = [[0, low], [outward, low], [0, top], [-.13, top], [-.13, low]];
  section(frame, material, rake, span, span / 2, 0, 0, -quarter);
}

function batterBetween(frame, material, from, to, projection, bottom, top) {
  const flank = new THREE.Group();
  flank.position.x = (from + to) / 2;
  frame.add(flank);
  batter(flank, material, to - from, projection, bottom, top);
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
  drum(anchored, m.dressed, upper ? .61 : .63, drumTop, 0, level + drumTop / 2, 0, 1, 8);
  drum(anchored, m.dressed, .68, .17, 0, level + drumTop, 0, 1, 8);

  // The surveyed springers and centre pier carry eight interpreted rib runs.
  const positions = [];
  const uv = [];
  const indices = [];
  const divisions = 10;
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
    ribStones(reconstructed, m.ribs, x, z, intrados, upper);
    block(anchored, m.dressed, .30, .33, .36, x * .95, level + spring + .08, z * .95);
  }

  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  reconstructed.add(new THREE.Mesh(shell, m.vault));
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
    [aperture(1.12, .77, .20, .66, "round")],
    [],
    [aperture(2.48, .84, .21, .64, "round")],
  ];
  const midOpenings = [
    [aperture(-1.05, 5.35, .72, 1.48)],
    [],
    [aperture(-.92, 4.78, .67, 1.25), aperture(.85, 8.58, 1.03, 1.51, "pointed", { mullion: true })],
    [aperture(.8, 8.85, .65, 1.29)],
  ];
  for (let side = 0; side < 4; side++) {
    const [w, d] = side % 2 ? [depth, width] : [width, depth];
    const from = -w / 2;
    const to = w / 2;
    const lower = facade(planWalls, side, d / 2);
    const upper = facade(rebuilt, side, d / 2);
    const faced = side >= 2;
    wallPanel(lower, m.stone, from, to, -1.6, 3.35, keep.wall, baseOpenings[side],
      faced && { material: m.facing, seed: 220 + side, bottom: 1.22 });
    wallPanel(upper, m.stone, from, to, 3.35, keep.height, keep.wall, midOpenings[side],
      faced && { material: m.facing, seed: 270 + side });
    for (const opening of baseOpenings[side]) dressOpening(lower, m.dressed, opening);
    for (const opening of midOpenings[side]) dressOpening(upper, m.dressed, opening);
    if (side === 0) {
      batterBetween(lower, m.stone, from + .06, 2.64);
      batterBetween(lower, m.stone, 4.50, to - .06);
      block(lower, m.dressed, 1.46, .19, .92, 3.58, -.075, .21);
    } else {
      batter(lower, m.stone, w - .18);
    }
    quoins(lower, m.dressed, from, to, 1.24, 3.35);
    quoins(upper, m.dressed, from, to, 3.35, keep.height);
    corbelTable(side === 2 ? lower : upper, m.dressed, from + .50, to - .50, 11.31, 1.03, 1.18);
    block(upper, m.stone, w, .70, .53, 0, keep.height + .35, -.22);
    if (faced) crownFacing(upper, m.facing, .045, from, to, keep.height, keep.height + .70, 283 + side);
  }

  block(planWalls, m.stone, width - .55, .25, depth - .65, 0, -.14, 0);
  for (const [index, [level, crown]] of keep.vaults.entries()) {
    vault(planWalls, rebuilt, m, keep.chamber, level, crown - level - .12, index === 1);
    const deck = index === 0 ? keep.vaults[1][0] : 7.20;
    block(rebuilt, m.stone, width - .43, .19, depth - .43, 0, deck - .09, 0);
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
    wallPanel(bottom, m.stone, -w / 2, w / 2, -2.15, 3.5, annexe.wall);
    wallPanel(top, m.stone, -w / 2, w / 2, 3.5, annexe.height, annexe.wall, openings,
      side === 1 && { material: m.facing, seed: 322 });
    for (const opening of openings) dressOpening(top, m.dressed, opening);
    quoins(bottom, m.dressed, -w / 2, w / 2, 0, 3.5);
    quoins(top, m.dressed, -w / 2, w / 2, 3.5, annexe.height);
  }
  block(annexeUpper, m.stone, aw, .20, ad, 0, annexe.height - .09, 0);
  roof(annexeRoof, m, aw, ad, annexe.height, annexe.roof);
}

export function chapelMasonry(anchored, reconstructed, m) {
  const { center, size: [width, depth], angle, height } = plan.buildings.chapel;
  const datum = groundHeight(...center) - .10;
  const yaw = THREE.MathUtils.degToRad(angle);
  const walls = groupAt(center, datum, yaw);
  const dressing = groupAt(center, datum, yaw);
  anchored.add(walls);
  reconstructed.add(dressing);
  const eastWindow = aperture(.04, 4.16, 1.28, 3.48, "pointed", { rise: .96, mullion: true, dressing: .18 });
  for (let side = 0; side < 4; side++) {
    const [w, d] = side % 2 ? [depth, width] : [width, depth];
    wallPanel(facade(walls, side, d / 2), m.stone,
      -w / 2, w / 2, -1.65, height, .95, side === 1 ? [eastWindow] : [],
      side === 1 && { material: m.facing, seed: 670 });
  }
  dressOpening(facade(dressing, 1, width / 2), m.dressed, eastWindow);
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
    rise: spec.rise, dressing: west ? .20 : .19, hood: front && (northeastern || key === "south"),
  });
  const windows = front ? detail.front : detail.rear;
  const lowerWindows = windows.filter(spec => spec.y < detail.join);
  const upperWindows = windows.filter(spec => spec.y >= detail.join);
  const putlogs = northeastern && front ? [1.62, 3.69, 4.98].flatMap(y =>
    [-2.04, 2.04].map(x => aperture(x, y, .19, .18, "square"))) : [];
  const mouth = northeastern && front ? aperture(0, -.22, 2.39, 3.88, "square") : doorway;
  const facing = (front || northeastern) && {
    material: m.facing,
    seed: detail.seed + side,
    ironBeds: northeastern && front,
  };

  wallPanel(lower, m.stone, from, to, detail.bottom, detail.join, .84, [mouth, ...lowerWindows, ...putlogs], facing);
  if (mouth !== doorway) {
    const recess = facade(root, side, offset - .24);
    wallPanel(recess, m.stone, -1.37, 1.37, -.40, 3.98, .45, [doorway]);
    dressOpening(recess, m.dressed, doorway);
  } else {
    // The west outer arch and middle gate upper arch are inferred completions.
    dressOpening((west && front) || key === "middle" ? upper : lower, m.dressed, doorway);
  }
  for (const opening of lowerWindows) dressOpening(lower, m.dressed, opening);
  wallPanel(northeastern ? lower : upper, m.stone, from, to, detail.join, spec.height, .76, upperWindows,
    facing && { ...facing, seed: facing.seed + 27 });
  for (const opening of upperWindows) dressOpening(upper, m.dressed, opening);
  if (northeastern || key === "south") {
    quoins(lower, m.dressed, from, to, -.28, northeastern ? spec.height - .34 : detail.join);
    if (key === "south" && front) {
      batterBetween(lower, m.stone, from, -1.52, .43, -1.75, 2.02);
      batterBetween(lower, m.stone, 1.54, to, .43, -1.75, 2.02);
    }
  }
  return upper;
}

function vaultPassage(frame, m, width, spring, rise, from, to, pointed, openSide = false) {
  const profile = archProfile(width, spring, rise, pointed).reverse();
  const jamb = openSide ? spring : -.34;
  const outline = [
    [-width / 2 - .46, jamb], [-width / 2 - .46, spring + rise + .48],
    [width / 2 + .46, spring + rise + .48], [width / 2 + .46, jamb],
  ];
  if (openSide) outline.push(...profile);
  else outline.push([width / 2, jamb], ...profile, [-width / 2, jamb]);
  section(frame, m.stone, outline, to - from, 0, 0, from);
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
  const floor = groundHeight(...center) - .10;
  const yaw = Math.atan2(e, -n);
  const lower = groupAt(center, floor, yaw);
  const upper = groupAt(center, floor, yaw);
  anchored.add(lower);
  reconstructed.add(upper);
  if (fittings) {
    const timber = groupAt(center, floor, yaw);
    fittings.add(timber);
    gateFittings(timber, m, spec, key);
  }
  const limits = [-depth / 2 + .77, depth / 2 - .77];
  const width = right - left;
  const lateral = (right + left) / 2;
  const sideDepth = .81;
  for (const side of [0, 2]) {
    const front = gateFront(lower, upper, m, spec, detail, side, key);
    const [from,to] = side === 0 ? spec.flanks : [-right,-left];
    if (key === "northeast" || key === "south") {
      const corbels = key === "northeast" && side === 0 ? lower : upper;
      const face = corbels === lower ? facade(lower, side, depth / 2) : front;
      if (key === "northeast" && side === 0) {
        corbelTable(face, m.dressed, from + .54, to - .54, height - .27, 5.1, 1.42);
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
    const sideUpper = facade(key === "northeast" ? lower : upper, side, faceAt);
    const loop = key === "northeast" && side === 1 ? [aperture(.47, 7.0, .44, 1.13, "square")] : [];
    wallPanel(sideWall, m.stone, -depth / 2 + .75, depth / 2 - .75, detail.bottom, detail.join, sideDepth);
    wallPanel(sideUpper, m.stone, -depth / 2 + .75, depth / 2 - .75, detail.join, height, sideDepth, loop);
    for (const opening of loop) dressOpening(sideUpper, m.dressed, opening);
    if (key === "northeast" || key === "south") {
      const raised = facade(upper, side, faceAt);
      corbelTable(sideUpper, m.dressed, -depth / 2 + .4, depth / 2 - .4, height - .27, .64);
      block(raised, m.stone, depth + .33, 1.22, .54, 0, height + .42, .13);
      crenellate(raised, m.stone, -depth / 2, depth / 2, height + 1.03, .13, .54);
    }
  }

  const [from, to] = limits;
  if (key === "middle") {
    // The gate runs beside the guardroom. The opening in its partition is cut through the wall.
    const partition = facade(lower, 1, opening / 2 + .48);
    const guardDoor = aperture(.89, -.09, .94, 2.03, "pointed");
    wallPanel(partition, m.stone, from, to, -.65, 2.85, .49, [guardDoor]);
    dressOpening(partition, m.dressed, guardDoor);
    block(lower, m.stone, .54, 2.96, to - from, -opening / 2 - .29, 1.15, 0);
    vaultPassage(upper, m, opening + .16, spec.spring + .03, spec.rise + .05, from, to, true, true);
  } else {
    const innerWidth = opening + (key === "northeast" ? .30 : .14);
    const frame = key === "south" ? upper : lower;
    vaultPassage(frame, m, innerWidth, spec.spring + .05, spec.rise + .04, from, to, detail.mouth === "pointed");
    if (key === "northeast") {
      for (const sign of [-1, 1]) {
        for (const shift of [0, .19]) {
          block(lower, m.dressed, .11, 2.62, .10, sign * (innerWidth / 2 - .04), 1.31, to - .45 + shift);
        }
      }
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
