import * as THREE from "three";
import { slateCover } from "./slate.js";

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

export function archProfile(width, spring, rise, pointed) {
  return Array.from({ length: 13 }, (_, i) => {
    const x = i / 6 - 1;
    const curvature = pointed ? 1 - Math.abs(x) : 1 - x * x;
    return [x * width / 2, spring + rise * Math.sqrt(curvature)];
  });
}

export function archRing(group, m, width, spring, rise, face, pointed) {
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
    if (gable) section(frame, m.stone, [[-d/2,0],[d/2,0],[0,rise-.04]], .24,
      side * w/2 - .12, level, 0, Math.PI / 2);
  }
  const span = w + eaves * 2;
  slateCover(frame, m.slateFace, span, run, level, rise);
  const caps = Math.ceil(span / .46);
  const length = span / caps;
  const profile = [[-.20,-.049],[-.13,.048],[0,.104],[.13,.048],[.20,-.049],[0,.006]];
  for (let i = 0; i < caps; i++) {
    section(frame, m.ridge, profile, length - .014, i * length - span / 2 + .007, level + rise + .065, 0, Math.PI / 2);
  }
}
