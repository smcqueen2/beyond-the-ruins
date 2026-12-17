import { gate } from './site.js';

const half = gate.clearWidth / 2;
const depth = gate.depth / 2;
const radius = (half * half + gate.rise ** 2) / (2 * gate.rise);
const centre = gate.spring + gate.rise - radius;
const reveal = [-depth - 0.024, depth - gate.recess + 0.064];
const floor = [-depth - 0.08, depth + 0.09];

function crown(x) {
  return centre + Math.sqrt(radius * radius - x * x);
}

export const gateLightSurfaces = [
  { id: 'gate-west-reveal', extent: [reveal, [0, gate.spring + 0.012]], normal: [1, 0, 0], columns: 1,
    receiver: (z, y) => [-half + 0.012, y, z],
    uv: ({ z, y }) => [z, y],
    matches: ({ x, y }, n) => n.x > -0.10 && Math.abs(x + half) < 0.054 && y <= gate.spring + 0.016 },
  { id: 'gate-east-reveal', extent: [reveal, [0, gate.spring + 0.012]], normal: [-1, 0, 0], columns: 1,
    receiver: (z, y) => [half - 0.012, y, z],
    uv: ({ z, y }) => [z, y],
    matches: ({ x, y }, n) => n.x < 0.10 && Math.abs(x - half) < 0.054 && y <= gate.spring + 0.016 },
  { id: 'gate-soffit', extent: [[-half, half], reveal], normal: [0, -1, 0], columns: 24,
    receiver: (x, z) => [x, crown(x) - 0.013, z],
    uv: ({ x, z }) => [x, z],
    matches: ({ x, y }, n) => n.y < -0.86 && Math.abs(x) <= half + 0.01 && Math.abs(y - crown(x)) < 0.055 },
  { id: 'gate-threshold', extent: [[-half, half], floor], normal: [0, 1, 0], columns: 1,
    receiver: (x, z) => [x, 0.012, z],
    uv: ({ x, z }) => [x, z],
    matches: ({ y }, n) => n.y > 0.88 && y >= -0.011 && y < 0.018 },
];
