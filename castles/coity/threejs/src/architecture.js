import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import plan from "./Layout.json";
import { groundHeight } from "./ground.js";
import { archProfile, archRing, block, crenellate, drum, groupAt, roof, section } from "./masonry.js";
import { chapelMasonry, keepMasonry, gateMasonry } from "./surveyed-buildings.js";

const radians = THREE.MathUtils.degToRad;

function curtain(group, { line, height, thickness, battlements = true }, m) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1];
    const [c, d] = line[i];
    const dx = c - a;
    const dy = d - b;
    const length = Math.hypot(dx, dy);
    const yaw = Math.atan2(dy, dx);
    const frame = groupAt([(a + c) / 2, (b + d) / 2], 0, yaw);
    group.add(frame);
    const count = Math.ceil(length / 3.8);
    for (let j = 0; j < count; j++) {
      const t0 = j / count;
      const t1 = (j + 1) / count;
      const ground = t => groundHeight(a + dx * t, b + dy * t);
      const from = length * (t0 - .5);
      const to = length * (t1 - .5);
      const base = Math.min(ground(t0), ground(t1), ground((t0 + t1) / 2)) - 1.0;
      const top0 = ground(t0) + height;
      const top1 = ground(t1) + height;
      section(frame, m.stone, [[from-.09, base], [to+.09, base], [to+.09, top1], [from-.09, top0]],
        thickness, 0, 0, -thickness / 2);
      const merlons = battlements ? Math.max(1, Math.round((to - from) / 1.45)) : 0;
      for (let k = 0; k < merlons; k++) {
        const t = (k + .5) / merlons;
        const top = THREE.MathUtils.lerp(top0, top1, t);
        block(frame, m.trim, (to - from) / merlons * .64, .72, thickness * .64, from + (to-from)*t, top + .31, 0);
      }
    }
  }
}

// The window recesses mark interpreted opening positions on the exterior envelopes.
function windowOn(group, m, x, y, face, width, height, options = {}) {
  const { pointed = true, mullion = false } = options;
  const frame = new THREE.Group();
  frame.position.set(x, y, face);
  group.add(frame);
  const spring = pointed ? height * .74 : height;
  const rise = height - spring;
  if (pointed) {
    section(frame, m.recess, [[-width/2, 0], [width/2, 0], ...archProfile(width, spring, rise, true).reverse()],
      .025, 0, 0, .015);
    archRing(frame, m, width, spring, rise, .045, true);
  } else {
    block(frame, m.recess, width, height, .036, 0, height / 2, .03);
    block(frame, m.trim, width + .36, .21, .18, 0, height + .10, .075);
    for (const side of [-1, 1]) {
      block(frame, m.trim, .16, height, .14, side * (width / 2 + .08), height / 2, .07);
    }
  }
  block(frame, m.trim, width + .33, .20, .24, 0, -.07, .085);
  if (mullion) block(frame, m.trim, .12, spring, .16, 0, spring / 2, .07);
}

function building(group, roofs, m, name, options = {}) {
  const { center, size: [w, d], angle, height, roof: rise } = plan.buildings[name];
  const base = groundHeight(...center) - .1;
  const frame = groupAt(center, base, radians(angle));
  group.add(frame);
  block(frame, m.stone, w, height + 1.8, d, 0, (height-1.8)/2, 0);
  const { parapet = false, windows = [], stack = false } = options;
  if (height > 3) {
    block(frame, m.trim, w + .13, .19, d + .13, 0, height - .18, 0);
    for (const [x, y, face, width, h, spec] of windows) {
      const turn = (spec?.side ?? (face > 0 ? 0 : 2)) * Math.PI / 2;
      const front = new THREE.Group();
      front.rotation.y = turn;
      frame.add(front);
      windowOn(front, m, x, y, (spec?.side % 2 ? w : d) / 2, width, h, spec);
    }
  }
  if (parapet) {
    for (const angle of [0, 1, 2, 3]) {
      const face = new THREE.Group();
      face.rotation.y = angle * Math.PI/2;
      frame.add(face);
      const width = angle % 2 ? d : w;
      const depth = angle % 2 ? w : d;
      block(face, m.stone, width, .74, .48, 0, height + .30, depth/2 - .25);
      crenellate(face, m.trim, -width/2+.3, width/2-.3, height + .63, depth/2 - .25, .56);
    }
  }
  if (rise) {
    const roofFrame = groupAt(center, base, radians(angle));
    roofs.add(roofFrame);
    const inset = parapet ? 1.35 : 0;
    roof(roofFrame, m, w - inset, d - inset, height - (parapet ? .62 : 0), rise);
    if (stack) {
      const chimneyTop = height + rise + .66;
      const chimneyBase = height - .10;
      block(roofFrame, m.stone, 1.24, chimneyTop - chimneyBase, 1.05,
        w * .47, (chimneyTop + chimneyBase) / 2, .58);
      block(roofFrame, m.trim, 1.43, .25, 1.24, w * .47, chimneyTop, .58);
    }
  }
  return frame;
}

function bridge(group, m, key, floor, length, timber) {
  const { center, outward: [e,n], depth, opening } = plan.gates[key];
  const deck = groupAt(center, floor, Math.atan2(e, -n));
  group.add(deck);
  const start = depth / 2 - .16;
  const end = start + length;
  block(deck, m.stone, opening + .08, .28, depth, 0, -.10, 0);
  if (timber) {
    const count = Math.ceil(length / .27);
    for (let i = 0; i < count; i++) {
      block(deck, m.wood, opening + .42, .16, length / count - .018, 0, .02, start + (i + .5) * length / count);
    }
  } else {
    const arch = archProfile(length * .57, -3.10, 2.38, false).reverse();
    section(deck, m.stone, [
      [-length/2,-3.70], [-length/2,.06], [length/2,.06], [length/2,-3.70],
      [arch[0][0],-3.70], ...arch, [arch.at(-1)[0],-3.70],
    ], opening + .55, -(start + end)/2, 0, -(opening+.55)/2, Math.PI/2);
  }
  for (const side of [-1, 1]) {
    const sideX = side * (opening / 2 + .13);
    const material = timber ? m.wood : m.stone;
    block(deck, material, .16, timber ? .12 : .49, length, sideX, timber ? .82 : .20, (start + end) / 2);
    if (timber) {
      for (const z of [start + .25, (start + end) / 2, end - .25]) {
        block(deck, m.wood, .15, .88, .15, sideX, .5, z);
      }
    }
  }
}

function batch(group) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map();
  group.traverse(object => {
    if (!object.isMesh) return;
    // Facing and slate courses share an indexed layout within each of their materials.
    const indexed = object.material.vertexColors;
    const geometry = !indexed && object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, []);
    byMaterial.get(object.material).push(geometry);
    object.geometry.dispose();
  });
  const result = new THREE.Group();
  result.name = group.name;
  result.userData = group.userData;
  for (const [material, geometries] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    result.add(mesh);
    geometries.forEach(geometry => geometry.dispose());
  }
  return result;
}

export function castle(m) {
  const layers = new Map();
  const feature = (id, name, display = {}) => {
    const group = new THREE.Group();
    group.name = id + " · " + name;
    group.userData = display;
    layers.set(id, group);
    return group;
  };

  const walls = feature("C01", "Inner and outer curtains");
  for (const curtainSegment of plan.curtains) curtain(walls, curtainSegment, m);
  const inferred = { inferred: true };
  const roofLayer = { inferred: true, roof: true };
  keepMasonry(feature("C02", "Keep plan, openings and vault supports"),
    feature("C02-rebuilt", "Reconstructed keep and annexe masonry", inferred),
    feature("C03", "Keep and annexe roofs", roofLayer), m);

  gateMasonry(feature("C04", "Middle gate and guardroom"),
    feature("C04-rebuilt", "Middle gate lost upper fabric and vault", inferred),
    feature("C04-roof", "Middle gate roof", roofLayer), m, "middle",
    feature("C04-fittings", "Interpreted middle gate timber and ironwork", inferred));
  const northFloor = gateMasonry(feature("C05", "North-east gate masonry and entrance"),
    feature("C05-rebuilt", "North-east gate parapet and completed dressings", inferred),
    null, m, "northeast", feature("C05-fittings", "Interpreted north-east portcullis", inferred));
  bridge(feature("C05-crossing", "Interpreted north-east timber crossing", inferred), m, "northeast", northFloor, 7.65, true);

  const range = feature("C06", "Hall, services, chapel and garderobe");
  const rangeRoofs = feature("C07", "Hall and service rooflines", roofLayer);
  building(range, rangeRoofs, m, "hall", { stack: true, windows: [
    [-2.65, 4.8, 1, .74, 1.82], [0, 4.8, 1, .98, 1.82, { mullion: true }], [2.65, 4.8, 1, .74, 1.82],
    [-2.55, 4.85, -1, .85, 1.85], [0, 4.85, -1, 1.1, 1.85, { mullion: true }],
  ] });
  building(range, rangeRoofs, m, "kitchen", { windows: [
    [-2.6, 4.65, -1, .72, 1.22, { pointed: false }], [0, 4.65, -1, .72, 1.22],
  ] });
  building(range, rangeRoofs, m, "passage");
  chapelMasonry(range, feature("C06-chapel-dressing", "Completion of the chapel east window", inferred), m);
  const chapel = plan.buildings.chapel;
  const [chapelW, chapelD] = chapel.size;
  for (const [variant, rise] of [["later", chapel.roof], ["earlier", chapel.earlyRoof]]) {
    const frame = groupAt(chapel.center, groundHeight(...chapel.center) - .10, radians(chapel.angle));
    feature("C07-chapel-" + variant, "Chapel roof after the " + variant + " gable", { ...roofLayer, variant }).add(frame);
    roof(frame, m, chapelW, chapelD, chapel.height, rise);
  }

  const { center, radius: [r, oval], height, angle } = plan.garderobe;
  const tower = groupAt(center, groundHeight(...center) - .3, radians(angle));
  range.add(tower);
  drum(tower, m.stone, r, height + 1, 0, (height-1)/2, 0, oval/r);
  drum(tower, m.trim, r + .12, .30, 0, height - 1.25, 0, oval/r);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI/6;
    block(tower, m.trim, .76, .76, .56, (r-.1) * Math.sin(a), height+.36, (oval-.1)*Math.cos(a), a);
  }
  windowOn(tower, m, 0, height-3, oval, .42, .93);

  const outer = feature("C08", "Outer towers and barn");
  const barnRoof = feature("C08-roof", "Barn and porch roofs", roofLayer);
  const west = feature("C08-west", "West gate arch and foundations");
  const south = feature("C08-south", "South gate foundations");
  gateMasonry(west, feature("C08-west-rebuilt", "West gate upper chamber and exterior arch", inferred),
    feature("C08-west-roof", "West gate roof", roofLayer), m, "west");
  const southFloor = gateMasonry(south, feature("C08-south-rebuilt", "South gate reconstructed upper chamber", inferred),
    feature("C08-south-roof", "South gate roof", roofLayer), m, "south");
  bridge(feature("C08-south-crossing", "Interpretation of the south bridge profile", inferred),
    m, "south", southFloor, 12.3, false);
  building(outer, barnRoof, m, "northTower", { parapet: true });
  building(outer, barnRoof, m, "postern", { parapet: true });
  const barn = building(outer, barnRoof, m, "barn");
  const porch = building(outer, barnRoof, m, "porch");
  const [barnWidth, barnDepth] = plan.buildings.barn.size;
  for (const side of [-1,1]) {
    for (let i = 0; i <= 7; i++) {
      block(barn, m.stone, .54, 3.45, .74, barnWidth * (i/7-.5), 1.2, side * barnDepth/2);
    }
  }
  windowOn(porch, m, 0, 0, 2.6, 1.7, 2.8);

  const foundations = feature("C10", "North-side footings of uncertain date");
  const unknown = plan.buildings.uncertain;
  const footing = groupAt(unknown.center, groundHeight(...unknown.center) - .18, radians(unknown.angle));
  const [fw, fd] = unknown.size;
  foundations.add(footing);
  for (const side of [-1, 1]) {
    block(footing, m.stone, fw, .49, .6, 0, .01, side*fd/2);
    block(footing, m.stone, .6, .49, fd, side*fw/2, .01, 0);
  }

  const yard = feature("C11", "Inner ward well");
  const well = groupAt(plan.well, groundHeight(...plan.well));
  yard.add(well);
  drum(well, m.recess, .76, .08, 0, -.025, 0);
  for (let i = 0; i < 15; i++) {
    const a = i * Math.PI * 2 / 15;
    block(well, m.stone, .36, .79, .26, .84*Math.sin(a), .30, .84*Math.cos(a), a);
    block(well, m.trim, .40, .15, .34, .84*Math.sin(a), .69, .84*Math.cos(a), a);
  }

  return new Map(Array.from(layers, ([id, group]) => [id, batch(group)]));
}
