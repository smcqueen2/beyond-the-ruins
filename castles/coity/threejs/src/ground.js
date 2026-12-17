import * as THREE from "three";
import plan from "./Layout.json";
import { northGateFrame } from "./north-east-gate.js";

const packed = Uint8Array.from(atob(GROUND), char => char.charCodeAt(0));
const data = new DataView(packed.buffer);
const integer = index => data.getInt16(2 * index, true);
const columns = integer(0);
const rows = integer(1);
const east = Array.from({ length: columns }, (_, i) => integer(2 + i) / 2);
const north = Array.from({ length: rows }, (_, i) => integer(2 + columns + i) / 2);
const sample = (column, row) => integer(2 + columns + rows + column + row * columns) / 100;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const routes = [plan.approach, ...plan.paths];

function interval(axis, value) {
  let low = 0;
  let high = axis.length - 1;
  while (high - low > 1) {
    const middle = (high + low) >> 1;
    if (axis[middle] <= value) low = middle;
    else high = middle;
  }
  return [low, clamp((value - axis[low]) / (axis[high] - axis[low]), 0, 1)];
}

export function groundHeight(x, y) {
  const [i, a] = interval(east, x);
  const [j, b] = interval(north, y);
  // Use the same diagonal as the mesh so structures and cameras follow its surface.
  if (a + b <= 1) {
    return (1 - a - b) * sample(i, j) + a * sample(i + 1, j) + b * sample(i, j + 1);
  }
  return (a + b - 1) * sample(i + 1, j + 1) + (1 - a) * sample(i, j + 1) + (1 - b) * sample(i + 1, j);
}

function trackDistance(x, y) {
  let distance = Infinity;
  for (const route of routes) {
    for (let i = 1; i < route.length; i++) {
      const [a, b] = route[i - 1];
      const dx = route[i][0] - a;
      const dy = route[i][1] - b;
      const t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1);
      distance = Math.min(distance, Math.hypot(x - a - t * dx, y - b - t * dy));
    }
  }
  return distance;
}

export function landscape(map) {
  const positions = [];
  const uv = [];
  const colours = [];
  const indices = [];
  const pasture = new THREE.Color(0xa7af90);
  const verge = new THREE.Color(0x82956e);
  const track = new THREE.Color(0xcdb998);
  const shade = new THREE.Color();
  const { center: [keepE, keepN], size: [keepWidth, keepDepth], angle } = plan.buildings.keep;
  const turn = THREE.MathUtils.degToRad(angle);
  const eastAxis = Math.cos(turn);
  const northAxis = Math.sin(turn);
  const undercroftGround = groundHeight(keepE, keepN) - .66;
  const gate = plan.gates.northeast;
  const [gateE, gateN] = gate.center;
  const [gateEast, gateNorth] = northGateFrame(gate);
  const gateUnderfloor = groundHeight(gateE, gateN) - .17;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const x = east[i];
      const y = north[j];
      const u = (x - keepE) * eastAxis + (y - keepN) * northAxis;
      const v = (x - keepE) * northAxis - (y - keepN) * eastAxis;
      // Keep the modern surface below the stone floor inside the modelled undercroft.
      const interior = Math.abs(u) < keepWidth / 2 - .38 && Math.abs(v) < keepDepth / 2 - .38;
      const gateSide = Math.abs((x - gateE) * -gateNorth + (y - gateN) * gateEast);
      const gateAxis = (x - gateE) * gateEast + (y - gateN) * gateNorth;
      // Blend down the displayed modern surface below the modelled floor.
      // The packed LiDAR and ground queries retain their original elevations.
      const sideBlend = 1 - THREE.MathUtils.smoothstep(gateSide, 1.38, 2.58);
      const endBlend = THREE.MathUtils.smoothstep(gateAxis, -gate.depth / 2 - 3.1, -gate.depth / 2 - .68) *
        (1 - THREE.MathUtils.smoothstep(gateAxis, gate.depth / 2, gate.depth / 2 + .55));
      const modernHeight = sample(i, j);
      const height = THREE.MathUtils.lerp(modernHeight, Math.min(modernHeight, gateUnderfloor), sideBlend * endBlend);
      positions.push(x, interior ? Math.min(height, undercroftGround) : height, -y);
      uv.push(x / 5, y / 5);
      const change = .50 + .18 * Math.sin(.19 * x - .08 * y) + .24 * Math.sin(.04 * x + .086 * y);
      shade.copy(pasture).lerp(verge, change);
      if (x > -66 && x < 75 && Math.abs(y) < 35) {
        const edge = trackDistance(x, y) + .28 * Math.sin(x * 1.8 + y * 2.3);
        shade.lerp(track, clamp((2.45 - edge) / 1.55, 0, .90));
      }
      colours.push(shade.r, shade.g, shade.b);
      const k = j * columns + i;
      if (i + 1 < columns && j + 1 < rows) indices.push(k, k + 1, k + columns, k + 1, k + columns + 1, k + columns);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .98 }));
  ground.name = "C09 · SS9281 modern ground";
  ground.receiveShadow = true;
  return ground;
}
