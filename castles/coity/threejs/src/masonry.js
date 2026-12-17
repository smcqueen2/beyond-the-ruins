import * as THREE from "three";
import { slateCover } from "./slate.js";
import { masonryFacing } from "./facing.js";

const point = (x, y) => new THREE.Vector2(x, y);

export function groupAt([e, n], height, yaw = 0) {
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

export function block(group, material, w, h, d, x, y, z, yaw = 0) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  metreUV(geometry, [[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  group.add(mesh);
  return mesh;
}

export function section(group, material, outline, depth, x = 0, y = 0, z = 0, yaw = 0, holes = []) {
  const shape = new THREE.Shape(outline.map(([u, v]) => point(u, v)));
  shape.holes = holes.map(hole => new THREE.Path(hole.map(([u, v]) => point(u, v))));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  group.add(mesh);
  return mesh;
}

export function drum(group, material, r, height, x, y, z, scale = 1, sides = 24) {
  const geometry = new THREE.CylinderGeometry(r, r, height, sides, 1);
  const uv = geometry.attributes.uv;
  const sideVertices = (sides + 1) * 2;
  for (let i = 0; i < sideVertices; i++) uv.setXY(i, uv.getX(i) * r * Math.PI * 2, uv.getY(i) * height);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.z = scale;
  group.add(mesh);
}

export function crenellate(group, material, start, end, height, z, depth) {
  const count = Math.max(1, Math.round((end - start) / 1.45));
  const spacing = (end - start) / count;
  for (let i = 0; i < count; i++) {
    block(group, material, spacing * .64, .63, depth, start + (i + .5) * spacing, height + .31, z);
  }
}

export function coping(group, m, from, to, level, z, depth, height = .12) {
  const count = Math.max(1, Math.round((to - from) / .64));
  const width = (to - from) / count;
  const profile = [[-depth / 2, 0], [depth / 2, 0], [depth / 2 - .04, height],
    [0, height + .026], [-depth / 2 + .04, height]];
  for (let i = 0; i < count; i++) {
    section(group, m.ashlar[i % m.ashlar.length], profile, width - .012,
      from + width * i + .006, level, z, Math.PI / 2);
  }
}

export function archProfile(width, spring, rise, pointed) {
  return Array.from({ length: 13 }, (_, i) => {
    const x = i / 6 - 1;
    const curvature = pointed ? 1 - Math.abs(x) : 1 - x * x;
    return [x * width / 2, spring + rise * Math.sqrt(curvature)];
  });
}

export function roof(frame, m, w, d, level, rise, gable = true) {
  const eaves = .24;
  const run = d / 2 + eaves;
  const slope = Math.hypot(run, rise);
  const pitch = Math.atan2(rise, run);
  for (const side of [-1, 1]) {
    const geometry = new THREE.BoxGeometry(w + eaves * 2, .085, slope);
    metreUV(geometry, [[slope,.085],[slope,.085],[w,slope],[w,slope],[w,.085],[w,.085]]);
    const mesh = new THREE.Mesh(geometry, m.slate);
    mesh.rotation.x = side * pitch;
    mesh.position.set(0, level + rise / 2 - .04, side * run / 2);
    frame.add(mesh);
    if (gable) {
      const end = new THREE.Group();
      end.rotation.y = side * Math.PI / 2;
      end.translateZ(w / 2 + .005);
      frame.add(end);
      section(end, m.gate.mortar, [[-d/2,0],[d/2,0],[0,rise-.04]], .24, 0, level, -.125);
      masonryFacing(end, m.gate.rubble, {
        left: -d / 2, right: d / 2, bottom: level, top: level + rise - .09, gate: true,
        seed: Math.round(w * 83 + d * 127 + side * 3), kind: "plinth", surface: () => .112,
        runs: y => {
          const half = d / 2 * (1 - (y - level) / (rise - .04)) - .018;
          return [[-half, half]];
        },
      });
      for (const bank of [-1, 1]) {
        const verge = new THREE.Group();
        verge.position.set(bank * run / 2, level + rise / 2 - .042, .035);
        verge.rotation.z = -bank * pitch;
        end.add(verge);
        block(verge, m.gate.timber[0], slope + .015, .145, .115, 0, 0, 0);
      }
    }
  }
  const span = w + eaves * 2;
  for (const side of [-1, 1]) {
    block(frame, m.gate.timber[0], span, .115, .091, 0, level - .075, side * (run - .035));
  }
  slateCover(frame, m.slateFace, span, run, level, rise);
  const caps = Math.ceil(span / .46);
  const length = span / caps;
  const profile = [[-.20,-.049],[-.13,.048],[0,.104],[.13,.048],[.20,-.049],[0,.006]];
  for (let i = 0; i < caps; i++) {
    section(frame, m.ridge, profile, length - .014, i * length - span / 2 + .007, level + rise + .065, 0, Math.PI / 2);
  }
}
