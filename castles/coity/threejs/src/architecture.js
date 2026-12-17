import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import plan from "./Layout.json";
import { groundHeight } from "./ground.js";

const radians = THREE.MathUtils.degToRad;
const point = (x, y) => new THREE.Vector2(x, y);

function groupAt([e, n], height, yaw = 0) {
  const group = new THREE.Group();
  group.position.set(e, height, -n);
  group.rotation.y = yaw;
  return group;
}

function metreUV(geometry, dimensions) {
  const uv = geometry.attributes.uv;
  dimensions.forEach(([u, v], face) => {
    for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  });
}

function block(group, material, w, h, d, x, y, z, yaw = 0) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  metreUV(geometry, [[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  group.add(mesh);
}

function section(group, material, outline, depth, x = 0, y = 0, z = 0, yaw = 0) {
  const shape = new THREE.Shape(outline.map(([u, v]) => point(u, v)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  group.add(mesh);
}

function drum(group, material, r, height, x, y, z, scale = 1, sides = 24) {
  const geometry = new THREE.CylinderGeometry(r, r, height, sides, 1);
  const uv = geometry.attributes.uv;
  const sideVertices = (sides + 1) * 2;
  for (let i = 0; i < sideVertices; i++) uv.setXY(i, uv.getX(i) * r * Math.PI * 2, uv.getY(i) * height);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.z = scale;
  group.add(mesh);
}

function crenellate(group, material, start, end, height, z, depth) {
  const count = Math.max(1, Math.round((end - start) / 1.45));
  const spacing = (end - start) / count;
  for (let i = 0; i < count; i++) {
    block(group, material, spacing * .64, .63, depth, start + (i + .5) * spacing, height + .31, z);
  }
}

function curtain(group, line, height, thickness, m) {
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
      const merlons = Math.max(1, Math.round((to - from) / 1.45));
      for (let k = 0; k < merlons; k++) {
        const t = (k + .5) / merlons;
        const top = THREE.MathUtils.lerp(top0, top1, t);
        block(frame, m.trim, (to - from) / merlons * .64, .72, thickness * .64, from + (to-from)*t, top + .31, 0);
      }
    }
  }
}

function archProfile(width, spring, rise, pointed) {
  return Array.from({ length: 13 }, (_, i) => {
    const x = i / 6 - 1;
    const curvature = pointed ? 1 - Math.abs(x) : 1 - x * x;
    return [x * width / 2, spring + rise * Math.sqrt(curvature)];
  });
}

function archRing(group, m, width, spring, rise, face, pointed) {
  const inside = archProfile(width, spring, rise, pointed);
  const outside = archProfile(width + .52, spring, rise + .26, pointed);
  for (let i = 1; i < inside.length; i++) {
    section(group, i % 3 === 0 ? m.stone : m.trim, [inside[i - 1], inside[i], outside[i], outside[i - 1]],
      .14, 0, 0, face - .07);
  }
  for (const sign of [-1, 1]) {
    const count = Math.max(1, Math.ceil(spring / .47));
    for (let i = 0; i < count; i++) {
      block(group, i % 3 === 1 ? m.stone : m.trim, .27, spring / count - .025, .15,
        sign * (width / 2 + .135), spring / count * (i + .5), face);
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

function gate(gate, group, m, key) {
  const { center, outward: [e, n], width, depth, height, opening, spring, rise } = gate;
  const floor = groundHeight(...center) - .12;
  const frame = groupAt(center, floor, Math.atan2(e, -n));
  const pointed = key === "middle";
  group.add(frame);
  const notch = archProfile(opening, spring, rise, pointed).reverse();
  section(frame, m.stone, [
    [-width/2,-1.15], [-width/2,height], [width/2,height], [width/2,-1.15],
    [opening/2,-1.15], ...notch, [-opening/2,-1.15],
  ], depth, 0, 0, -depth / 2);
  for (const side of [-1,1]) {
    const face = side * depth / 2;
    archRing(frame, m, opening, spring, rise, face, pointed);
    const front = new THREE.Group();
    front.rotation.y = side === 1 ? 0 : Math.PI;
    frame.add(front);
    windowOn(front, m, 0, spring + rise + .85, depth / 2, key === "northeast" ? 1.06 : .45, 1.18,
      { pointed: key !== "northeast", mullion: key === "northeast" });
    if (height > 8) windowOn(front, m, 0, height - 2.9, depth / 2, 1.2, 1.45, { mullion: true });
    block(frame, m.trim, width + .18, .25, .35, 0, height - .35, face);
    crenellate(frame, m.stone, -width/2, width/2, height, face - side*.18, .65);
  }
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      block(frame, m.stone, .65, .63, .76, side * (width/2-.25), height + .30, i * depth / 3);
    }
    block(frame, m.trim, .38, .22, depth + .10, side * width/2, height - .35, 0);
  }
  return floor;
}

function roof(frame, m, w, d, level, rise, gable = true) {
  const eaves = .24;
  const slope = Math.hypot(d / 2 + eaves, rise);
  const pitch = Math.atan2(rise, d / 2 + eaves);
  for (const side of [-1, 1]) {
    const geometry = new THREE.BoxGeometry(w + eaves * 2, .15, slope);
    metreUV(geometry, [[slope,.15],[slope,.15],[w,slope],[w,slope],[w,.15],[w,.15]]);
    const mesh = new THREE.Mesh(geometry, m.slate);
    mesh.rotation.x = side * pitch;
    mesh.position.set(0, level + rise/2, side * (d/2 + eaves)/2);
    frame.add(mesh);
    if (gable) section(frame, m.stone, [[-d/2,0],[d/2,0],[0,rise-.04]], .24,
      side * w/2 - .12, level, 0, Math.PI / 2);
  }
  block(frame, m.ridge, w + eaves * 2, .15, .19, 0, level + rise, 0);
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
      block(roofFrame, m.stone, 1.30, rise + 1.25, 1.1, w * .39, height + (rise+1.25)/2, .45);
      block(roofFrame, m.trim, 1.54, .28, 1.28, w * .39, height + rise + 1.25, .45);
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
    const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, []);
    byMaterial.get(object.material).push(geometry);
    object.geometry.dispose();
  });
  const result = new THREE.Group();
  result.name = group.name;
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
  const feature = (id, name) => {
    const group = new THREE.Group();
    group.name = id + " · " + name;
    layers.set(id, group);
    return group;
  };

  const walls = feature("C01", "Inner and outer curtains");
  for (const { line, height, thickness } of plan.curtains) curtain(walls, line, height, thickness, m);
  const keep = feature("C02", "Keep and annexe");
  const keepRoofs = feature("C03", "Keep and annexe roofs");
  building(keep, keepRoofs, m, "keep", {
    parapet: true, windows: [
      [-2, 7.7, 1, .58, 1.18], [1.85, 7.7, 1, .65, 1.18], [0, 10.9, 1, 1.12, 1.52, { mullion: true }],
      [-1.9, 10.75, -1, .70, 1.52], [1.9, 10.75, -1, .7, 1.52], [.7, 5.1, 1, .42, .90, { side: 3 }],
    ],
  });
  building(keep, keepRoofs, m, "annexe", {
    windows: [[-1.75, 6.5, 1, .56, 1.4], [1.75, 6.5, 1, .56, 1.4], [0, 8.9, 1, .86, 1.40, { side: 1 }]],
  });

  gate(plan.gates.middle, feature("C04", "Middle gate"), m, "middle");
  const northeast = feature("C05", "North-east gate and crossing");
  const northFloor = gate(plan.gates.northeast, northeast, m, "northeast");
  bridge(northeast, m, "northeast", northFloor, 7.6, true);

  const range = feature("C06", "Hall, services, chapel and garderobe");
  const rangeRoofs = feature("C07", "Hall, service and chapel rooflines");
  building(range, rangeRoofs, m, "hall", { stack: true, windows: [
    [-2.65, 4.8, 1, .74, 1.82], [0, 4.8, 1, .98, 1.82, { mullion: true }], [2.65, 4.8, 1, .74, 1.82],
    [-2.55, 4.85, -1, .85, 1.85], [0, 4.85, -1, 1.1, 1.85, { mullion: true }],
  ] });
  building(range, rangeRoofs, m, "kitchen", { windows: [
    [-2.6, 4.65, -1, .72, 1.22, { pointed: false }], [0, 4.65, -1, .72, 1.22],
  ] });
  building(range, rangeRoofs, m, "passage");
  building(range, rangeRoofs, m, "chapel", { windows: [
    [0, 4.1, 1, 1.26, 2.7, { side: 1, mullion: true }], [-2.2, 4.45, 1, .72, 1.9], [2.2, 4.45, 1, .72, 1.9],
  ] });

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

  const outer = feature("C08", "Outer gates, towers and barn");
  const barnRoof = feature("C08-roof", "Barn and porch roofs");
  gate(plan.gates.west, outer, m, "west");
  const southFloor = gate(plan.gates.south, outer, m, "south");
  bridge(outer, m, "south", southFloor, 12.3, false);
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
