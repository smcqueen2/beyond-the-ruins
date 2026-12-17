import * as T from 'three';
import layout from './Layout.json';
import { gate, gateOffset, gatePoint, height, point, towerAngle, towerPoint } from './site.js';

// Charts have their own metric coordinates. The exporter writes their receivers
// in the gateway frame and the viewer projects them back onto the nearby fabric.
function frame(origin, yaw) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const [x, z] = gateOffset(origin.x, origin.z);
  const delta = yaw - gate.angle;
  const along = Math.cos(delta), across = Math.sin(delta);
  const elevation = origin.y - gate.threshold;
  return {
    toLocal: p => ({ x: (p.x - x) * along - (p.z - z) * across,
      y: p.y - elevation, z: (p.x - x) * across + (p.z - z) * along }),
    normalToLocal: n => ({ x: n.x * along - n.z * across, y: n.y, z: n.x * across + n.z * along }),
    receiver: ([u, v, d]) => {
      const [a, b] = gateOffset(origin.x + cos * u + sin * d, origin.z - sin * u + cos * d);
      return [a, elevation + v, b];
    },
    normal: ([u, v, d]) => [u * along + d * across, v, -u * across + d * along],
  };
}

const west = layout.plan.towers[1];
const towerNames = ['West tower survey envelope', 'West tower reconstructed upper masonry'];
const towerFrame = (side, x, z) => frame(towerPoint(west, x, 0, z), towerAngle(west) + side * Math.PI / 2);

function jambs(kind, local, width, depth, inner, bottom, top, groups = towerNames) {
  return [1, -1].map(sign => {
    const xAt = z => width / 2 + (inner - width / 2) * T.MathUtils.clamp(-z / depth, 0, 1);
    return {
      id: kind + (sign > 0 ? '-right' : '-left'), groups, ...local,
      extent: [[-depth, 0.025], [bottom, top]], normal: local.normal([-sign, 0, (inner - width / 2) / depth]),
      columns: 4, density: 0.67,
      receiver: (z, y) => local.receiver([sign * (xAt(z) - 0.023), y, z]),
      uv: ({ z, y }) => [z, y],
      matches: ({ x, z, y }, n) => n.x * -sign > 0.22 && Math.abs(x - sign * xAt(z)) < 0.065 &&
        y > bottom - 0.035 && y < top + 0.04,
    };
  });
}

const westDoorFrame = towerFrame(1, west.width / 2, 0);
const south = layout.plan.towers[0];
const southDoorOrigin = towerPoint(south, -south.wardDoorOffset, 0, -south.length / 2);
const southDoorFrame = frame(southDoorOrigin, towerAngle(south) + Math.PI);
const southDoorSpring = Math.max(0.07, height(...point(south.centre)) + 0.19) + 1.77;

function curtain(id, edge) {
  const [a, b] = layout.plan.curtain[0].slice(edge, edge + 2).map(point);
  const delta = new T.Vector2(b[0] - a[0], b[1] - a[1]);
  const length = delta.length();
  delta.normalize();
  const x = (a[0] + b[0]) / 2 + delta.y * gate.depth / 2;
  const z = (a[1] + b[1]) / 2 - delta.x * gate.depth / 2;
  const local = frame(new T.Vector3(x, 0, z), Math.atan2(delta.y, -delta.x));
  const name = 'Curtain 1.' + (edge + 1);
  return {
    id, groups: [name, name + ' upper courses and parapet'], ...local,
    extent: [[-length / 2 + 0.60, length / 2 - 0.60], [-0.85, 7.08]],
    normal: local.normal([0, 0, 1]), columns: 14, density: 0.24,
    receiver: (u, v) => local.receiver([u, v, 0.042]),
    uv: ({ x, y }) => [x, y],
    matches: ({ z }, n) => Math.abs(z) < 0.075 && n.z > 0.45,
  };
}

export const wardGround = {
  id: 'ward-and-approach', extent: [[-24, 24], [-41, 21]], normal: [0, 1, 0],
  columns: 96, rows: 124, density: 0.13,
  receiver: (x, z) => {
    const world = gatePoint(x, 0, z);
    return [x, height(world.x, world.z) - gate.threshold + 0.07, z];
  },
};

const door = west.wardDoor;
const radius = ((door.clear / 2) ** 2 + door.rise ** 2) / (2 * door.rise);
const crown = x => door.spring + door.rise - radius + Math.sqrt(radius ** 2 - x ** 2);

export const wardLightSurfaces = [
  ...jambs('west-ward-jamb', westDoorFrame, door.clear, west.wallDepths[1], door.clear / 2,
    door.threshold, door.spring),
  {
    id: 'west-door-soffit', groups: towerNames, ...westDoorFrame,
    extent: [[-door.clear / 2, door.clear / 2], [-west.wallDepths[1], 0.025]],
    normal: westDoorFrame.normal([0, -1, 0]), columns: 16, density: 0.68,
    receiver: (x, z) => westDoorFrame.receiver([x, crown(x) - 0.029, z]),
    uv: ({ x, z }) => [x, z],
    matches: ({ x, y }, n) => n.y < -0.76 && Math.abs(y - crown(x)) < 0.066,
  },
  ...jambs('west-slit-reveal', towerFrame(3, -west.width / 2, 0), west.slit.clear, west.wallDepths[3],
    west.slit.reveal / 2, west.slit.sill, west.slit.head),
  ...jambs('south-tower-jamb', southDoorFrame, 1.28, south.wallDepths[2], 0.64,
    southDoorSpring - 1.77, southDoorSpring, ['South tower survey envelope']),
  curtain('east-curtain-ward-face', 1),
  curtain('north-curtain-ward-face', 3),
];
