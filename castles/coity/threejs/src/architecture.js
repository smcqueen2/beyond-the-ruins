import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import plan from "./Layout.json";
import { groundHeight } from "./ground.js";
import { archProfile, block, coping, crenellate, drum, groupAt, roof, section } from "./masonry.js";
import { aperture, chapelMasonry, dressOpening, facade, keepMasonry, gateMasonry, wallPanel } from "./surveyed-buildings.js";
import { masonryFacing } from "./facing.js";
import { gatePassage, gatePaving, northGateCrossing } from "./north-east-gate.js";

const radians = THREE.MathUtils.degToRad;
const hallCurtainDepth = .88;

// The hall owns the openings through this stretch of the southern curtain.
// Clip the centreline just inside the end walls so there is one continuous shell.
function splitAtHall(line) {
  const { center: [east, north], size: [width, depth], angle } = plan.buildings.hall;
  const cos = Math.cos(radians(angle)), sin = Math.sin(radians(angle));
  const local = ([e, n]) => [(e - east) * cos + (n - north) * sin, (e - east) * sin - (n - north) * cos];
  const bounds = [[-width / 2 + .17, width / 2 - .17], [-depth / 2, depth / 2 + hallCurtainDepth]];
  const paths = [];
  let path = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = local(line[i - 1]);
    const b = local(line[i]);
    let from = 0, to = 1;
    for (const [axis, [lower, upper]] of bounds.entries()) {
      const delta = b[axis] - a[axis];
      if (Math.abs(delta) < .00001) {
        if (a[axis] < lower || a[axis] > upper) from = 2;
        continue;
      }
      const t0 = (lower - a[axis]) / delta, t1 = (upper - a[axis]) / delta;
      from = Math.max(from, Math.min(t0, t1));
      to = Math.min(to, Math.max(t0, t1));
    }
    if (from >= to) {
      if (path.length === 0) path.push(line[i - 1]);
      path.push(line[i]);
      continue;
    }
    const at = t => line[i - 1].map((value, axis) => THREE.MathUtils.lerp(value, line[i][axis], t));
    if (from > .001) path.push(at(from));
    if (path.length > 1) paths.push(path);
    path = to < .999 ? [at(to), line[i]] : [];
  }
  if (path.length > 1) paths.push(path);
  return paths;
}

function curtain(group, crowns, { line, height, thickness, ward, battlements = true }, m, index) {
  const directions = line.slice(1).map(([e, n], i) => Math.atan2(n - line[i][1], e - line[i][0]));
  const turn = angle => {
    const delta = Math.atan2(Math.sin(angle), Math.cos(angle));
    return Math.tan(THREE.MathUtils.clamp(delta, -Math.PI / 2, Math.PI / 2) / 2);
  };
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1];
    const [c, d] = line[i];
    const dx = c - a;
    const dy = d - b;
    const length = Math.hypot(dx, dy);
    const yaw = Math.atan2(dy, dx);
    const leftMiter = -turn(yaw - (directions[i - 2] ?? yaw));
    const rightMiter = turn((directions[i] ?? yaw) - yaw);
    const frame = groupAt([(a + c) / 2, (b + d) / 2], 0, yaw);
    const crown = groupAt([(a + c) / 2, (b + d) / 2], 0, yaw);
    group.add(frame);
    crowns.add(crown);
    const count = Math.ceil(length / 3.8);
    const ground = t => groundHeight(a + dx * t, b + dy * t);
    for (let j = 0; j < count; j++) {
      const t0 = j / count;
      const t1 = (j + 1) / count;
      const from = length * (t0 - .5);
      const to = length * (t1 - .5);
      const base = Math.min(ground(t0), ground(t1), ground((t0 + t1) / 2)) - 1.0;
      const top0 = ground(t0) + height;
      const top1 = ground(t1) + height;
      const panel = section(frame, m.gate.mortar,
        [[from-.09, base], [to+.09, base], [to+.09, top1], [from-.09, top0]],
        thickness, 0, 0, -thickness / 2);
      const vertices = panel.geometry.attributes.position;
      for (let k = 0; k < vertices.count; k++) {
        const x = vertices.getX(k);
        const z = vertices.getZ(k) - thickness / 2;
        if (j === 0 && x < from + .005) vertices.setX(k, from - .018 + leftMiter * z);
        if (j === count - 1 && x > to - .005) vertices.setX(k, to + .018 + rightMiter * z);
      }
      panel.geometry.computeVertexNormals();
      const cap = new THREE.Group();
      cap.position.set((from + to) / 2, (top0 + top1) / 2, 0);
      cap.rotation.z = Math.atan2(top1 - top0, to - from);
      crown.add(cap);
      coping(cap, m.gate, -(to - from) / 2, (to - from) / 2, -.055, 0, thickness + .11, .10);
      const merlons = battlements ? Math.max(1, Math.round((to - from) / 1.45)) : 0;
      for (let k = 0; k < merlons; k++) {
        const t = (k + .5) / merlons;
        const top = THREE.MathUtils.lerp(top0, top1, t);
        const centre = from + (to - from) * t;
        const half = (to - from) / merlons * .32;
        block(crown, m.gate.mortar, 2 * half, .64, thickness * .64, centre, top + .31, 0);
        coping(crown, m.gate, centre - half - .04, centre + half + .04, top + .62, 0, thickness * .70);
      }
    }
    const crest = Math.min(ground(0), ground(.5), ground(1)) + height;
    for (const side of [-1, 1]) {
        const face = new THREE.Group();
        face.rotation.y = side < 0 ? Math.PI : 0;
        face.translateZ(thickness / 2);
        frame.add(face);
        masonryFacing(face, m.gate.rubble, {
          left: -length / 2 - .011 + (side > 0 ? leftMiter : rightMiter) * thickness / 2,
          right: length / 2 + .011 + (side > 0 ? rightMiter : leftMiter) * thickness / 2,
          bottom: Math.min(ground(0), ground(.5), ground(1)) - .50,
          top: crest - .05,
          gate: true, seed: 958 + index * 71 + i * 13 + side,
          kind: ward === "outer" && index !== 1 && index !== 2 ? "plinth" : "rubble",
          tone: ward === "outer" ? [1.04, 1.00, .97] : [.98, .99, 1.00],
          riseAt: x => {
            const t = THREE.MathUtils.clamp(.5 + side * x / length, 0, 1);
            const panel = Math.min(count - 1, Math.floor(t * count));
            return THREE.MathUtils.lerp(ground(panel / count), ground((panel + 1) / count),
              t * count - panel) + height - crest;
          },
        });
    }
  }
}

function building(group, roofs, m, name, options = {}) {
  const { center, size: [w, d], angle, height, roof: rise } = plan.buildings[name];
  const base = groundHeight(...center) - .1;
  const frame = groupAt(center, base, radians(angle));
  group.add(frame);
  const { parapet = false, windows = [], stack = false, upper, division = height } = options;
  const shellExtension = name === "hall" ? hallCurtainDepth : 0;
  const completed = upper ? groupAt(center, base, radians(angle)) : frame;
  upper?.add(completed);
  for (let side = 0; side < 4; side++) {
    const [span, depth] = side % 2 ? [d, w] : [w, d];
    const from = -span / 2 - (side === 1 ? shellExtension : 0);
    const to = span / 2 + (side === 3 ? shellExtension : 0);
    const faceAt = depth / 2 + (side === 0 ? shellExtension : 0);
    const lower = facade(frame, side, faceAt);
    const top = upper ? facade(completed, side, faceAt) : lower;
    const holes = windows.filter(([, , face, , , spec]) => (spec?.side ?? (face > 0 ? 0 : 2)) === side)
      .map(([x, y, , width, h, spec]) => aperture(x, y, width, h, spec?.style ?? "pointed", { splay: .15, ...spec }));
    const seed = 313 + Math.round(center[0] * 13) + side;
    wallPanel(lower, m.gate.mortar, from, to, -1.8, division, .76,
      holes.filter(hole => hole.y < division), { material: m.gate.rubble, seed, gate: true, kind: "plinth" });
    if (upper) {
      wallPanel(top, m.gate.mortar, from, to, division, height, .76,
        holes.filter(hole => hole.y >= division), { material: m.gate.rubble, seed: seed + 21, gate: true, kind: "plinth" });
    }
    for (const hole of holes) {
      const glaze = name === "hall" && hole.y >= division ? m.glaze : undefined;
      dressOpening(hole.y < division ? lower : top, m.gate.ashlar[2], hole, glaze);
    }
    if (height > 3) coping(top, m.gate, from, to, height - .16, -.06, .28, .10);
  }
  if (windows.length) {
    block(completed, m.gate.mortar, w - .26, .19, d - .26, 0, height - .18, 0);
    if (height > 6) block(completed, m.gate.timber[0], w - .37, .21, d - .37, 0, 3.75, 0);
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
    roofFrame.translateZ(shellExtension / 2);
    roofs.add(roofFrame);
    const inset = parapet ? 1.35 : 0;
    roof(roofFrame, m, w - inset, d + shellExtension - inset, height - (parapet ? .62 : 0), rise);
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

function southBridge(group, m, floor, length) {
  const { center, outward: [e,n], depth, opening } = plan.gates.south;
  const deck = groupAt(center, floor, Math.atan2(e, -n));
  group.add(deck);
  const start = depth / 2 - .16;
  const end = start + length;
  block(deck, m.stone, opening + .08, .28, depth, 0, -.10, 0);
  const arch = archProfile(length * .57, -3.10, 2.38, false).reverse();
  section(deck, m.stone, [
    [-length/2,-3.70], [-length/2,.06], [length/2,.06], [length/2,-3.70],
    [arch[0][0],-3.70], ...arch, [arch.at(-1)[0],-3.70],
  ], opening + .55, -(start + end)/2, 0, -(opening+.55)/2, Math.PI/2);
  for (const side of [-1, 1]) {
    const sideX = side * (opening / 2 + .13);
    block(deck, m.stone, .16, .49, length, sideX, .20, (start + end) / 2);
  }
}

function garderobe(group, crowns, m) {
  const { center, radius: [radius, oval], height, angle } = plan.garderobe;
  const yaw = radians(angle);
  const base = groundHeight(...center) - .3;
  const tower = groupAt(center, base, yaw);
  const top = groupAt(center, base, yaw);
  group.add(tower);
  crowns.add(top);
  const panels = 16;
  const arc = radius * 2 * Math.PI / panels;
  for (let i = 0; i < panels; i++) {
    const panel = new THREE.Group();
    const opening = i === 0 ? [aperture(0, height - 3, .42, .93, "pointed", { splay: .10 })] : [];
    wallPanel(panel, m.gate.mortar, -arc / 2, arc / 2, -.95, 2.2, .64, [],
      { material: m.gate.rubble, seed: 551 + i, gate: true, kind: "plinth", tone: [.91, .94, .96] });
    wallPanel(panel, m.gate.mortar, -arc / 2, arc / 2, 2.2, height, .64, opening,
      { material: m.gate.rubble, seed: 582 + i, gate: true, kind: "rubble" });
    for (const window of opening) dressOpening(panel, m.gate.ashlar[2], window);
    coping(panel, m.gate, -arc / 2, arc / 2, height - 1.39, .055, .34);
    panel.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.updateMatrix();
      const vertices = mesh.geometry.attributes.position;
      const local = new THREE.Vector3();
      for (let j = 0; j < vertices.count; j++) {
        local.fromBufferAttribute(vertices, j).applyMatrix4(mesh.matrix);
        const theta = i * 2 * Math.PI / panels + local.x / radius;
        const offset = local.z + .28 * THREE.MathUtils.clamp((2.20 - local.y) / 3.15, 0, 1);
        vertices.setXYZ(j, (radius + offset) * Math.sin(theta), local.y, (oval + offset) * Math.cos(theta));
      }
      mesh.position.set(0, 0, 0);
      mesh.rotation.set(0, 0, 0);
      mesh.geometry.computeVertexNormals();
    });
    tower.add(panel);
  }
  drum(top, m.gate.mortar, radius - .12, .22, 0, height - .11, 0, oval / radius, panels * 2);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const tooth = new THREE.Group();
    tooth.rotation.y = a;
    tooth.position.set((radius - .1) * Math.sin(a), height, (oval - .1) * Math.cos(a));
    top.add(tooth);
    block(tooth, m.gate.mortar, .76, .66, .54, 0, .31, 0);
    coping(tooth, m.gate, -.44, .44, .64, 0, .64);
  }
}

export function batch(group, prepareMesh) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map();
  group.traverse(object => {
    if (!object.isMesh) return;
    // Facing and slate courses share an indexed layout within each of their materials.
    const indexed = object.material.vertexColors;
    const geometry = !indexed && object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    prepareMesh?.(group, object, geometry);
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, []);
    byMaterial.get(object.material).push(geometry);
    object.geometry.dispose();
  });
  const result = new THREE.Group();
  result.name = group.name;
  result.userData = group.userData;
  for (const [material, geometries] of byMaterial) {
    if (geometries.some(geometry => geometry.hasAttribute("gateLightUv"))) {
      for (const geometry of geometries) {
        if (geometry.hasAttribute("gateLightUv")) continue;
        const unset = new Float32Array(geometry.attributes.position.count * 2).fill(-1);
        geometry.setAttribute("gateLightUv", new THREE.BufferAttribute(unset, 2));
      }
    }
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    result.add(mesh);
    geometries.forEach(geometry => geometry.dispose());
  }
  return result;
}

export function castle(m, prepareMesh) {
  const layers = new Map();
  const feature = (id, name, display = {}) => {
    const group = new THREE.Group();
    group.name = id + " · " + name;
    group.userData = display;
    layers.set(id, group);
    return group;
  };

  const inferred = { inferred: true };
  const roofLayer = { inferred: true, roof: true };
  const walls = feature("C01", "Inner and outer curtains");
  const wallCrowns = feature("C01-crowns", "Interpreted curtain wall copings and battlements", inferred);
  plan.curtains.forEach((segment, index) => {
    const paths = index === plan.curtains.length - 1 ? splitAtHall(segment.line) : [segment.line];
    for (const line of paths) curtain(walls, wallCrowns, { ...segment, line }, m, index);
  });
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
  const northGate = plan.gates.northeast;
  const [gateE, gateN] = northGate.outward;
  const interior = groupAt(northGate.center, northFloor, Math.atan2(gateE, -gateN));
  feature("C05-passage", "Interpreted north-east vault lining, sill and paving", inferred).add(interior);
  gatePassage(interior, m.gate, northGate);
  gatePaving(interior, m.gate, northGate);
  northGateCrossing(feature("C05-crossing", "Interpreted north-east timber crossing", inferred),
    m.gate, northGate, northFloor, groundHeight);

  const range = feature("C06", "Hall, services, chapel and garderobe");
  const rangeUpper = feature("C06-rebuilt", "Interpreted upper domestic walls, openings and tower crown", inferred);
  const rangeRoofs = feature("C07", "Hall and service rooflines", roofLayer);
  building(range, rangeRoofs, m, "hall", { stack: true, upper: rangeUpper, division: 3.24, windows: [
    [-2.51, 1.45, 1, .43, 1.32], [0, 1.45, 1, .51, 1.35, { style: "trefoil" }],
    [2.51, 1.45, 1, .44, 1.31],
    [-2.65, 4.8, 1, .74, 1.82], [0, 4.8, 1, .98, 1.82, { mullion: true }], [2.65, 4.8, 1, .74, 1.82],
    [-2.55, 4.85, -1, .85, 1.85], [0, 4.85, -1, 1.1, 1.85, { mullion: true }],
  ] });
  building(range, rangeRoofs, m, "kitchen", { upper: rangeUpper, division: 3.55, windows: [
    [-2.6, 4.65, -1, .72, 1.22, { style: "square" }], [0, 4.65, -1, .72, 1.22],
  ] });
  building(range, rangeRoofs, m, "passage", { windows: [
    [-4.35, -.16, -1, .95, 2.14], [.27, -.16, -1, 1.06, 2.24], [4.56, -.16, -1, .97, 2.15],
  ] });
  chapelMasonry(range, feature("C06-chapel-dressing", "Completion of the chapel east window", inferred), m);
  const chapel = plan.buildings.chapel;
  const [chapelW, chapelD] = chapel.size;
  for (const [variant, rise] of [["later", chapel.roof], ["earlier", chapel.earlyRoof]]) {
    const frame = groupAt(chapel.center, groundHeight(...chapel.center) - .10, radians(chapel.angle));
    feature("C07-chapel-" + variant, "Chapel roof after the " + variant + " gable", { ...roofLayer, variant }).add(frame);
    roof(frame, m, chapelW, chapelD, chapel.height, rise);
  }

  garderobe(range, rangeUpper, m);

  const outer = feature("C08", "Outer towers and barn");
  const barnRoof = feature("C08-roof", "Barn and porch roofs", roofLayer);
  const west = feature("C08-west", "West gate arch and foundations");
  const south = feature("C08-south", "South gate foundations");
  gateMasonry(west, feature("C08-west-rebuilt", "West gate upper chamber and exterior arch", inferred),
    feature("C08-west-roof", "West gate roof", roofLayer), m, "west");
  const southFloor = gateMasonry(south, feature("C08-south-rebuilt", "South gate reconstructed upper chamber", inferred),
    feature("C08-south-roof", "South gate roof", roofLayer), m, "south");
  southBridge(feature("C08-south-crossing", "Interpretation of the south bridge profile", inferred),
    m, southFloor, 12.3);
  building(outer, barnRoof, m, "northTower", { parapet: true });
  building(outer, barnRoof, m, "postern", { parapet: true });
  const barnUpper = feature("C08-barn-rebuilt", "Interpreted barn and porch walling above the footings", inferred);
  const barn = building(outer, barnRoof, m, "barn", { upper: barnUpper, division: 1.20 });
  building(barnUpper, barnRoof, m, "porch", { windows: [[0, -.19, 1, 1.70, 2.80, { splay: .08 }]] });
  const [barnWidth, barnDepth] = plan.buildings.barn.size;
  for (const side of [-1,1]) {
    for (let i = 0; i <= 7; i++) {
      const x = barnWidth * (i / 7 - .5);
      const rake = [[0,-.55],[.86,-.55],[.28,2.98],[-.12,2.98],[-.12,-.55]];
      const pier = facade(barn, side > 0 ? 0 : 2, barnDepth / 2);
      section(pier, m.gate.mortar, rake, .54, x + .27, 0, 0, -Math.PI / 2);
      masonryFacing(pier, m.gate.rubble, {
        left: x - .27, right: x + .27, bottom: -.54, top: 2.96,
        surface: (_, y) => .86 - .58 * (y + .55) / 3.53, kind: "plinth", gate: true, seed: 339 + i,
      });
    }
  }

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

  return new Map(Array.from(layers, ([id, group]) => [id, batch(group, prepareMesh)]));
}
