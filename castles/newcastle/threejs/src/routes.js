import { CubicBezierCurve3, MathUtils, Vector3 } from 'three';
import layout from './Layout.json';
import { gate, gatePoint, height, towerPoint } from './site.js';
import { surface } from './finish.js';
import { chapters } from './chapters.mjs';

function eye(x, z, overGround = 1.62) {
  const position = gatePoint(x, 0, z);
  position.y = Math.max(gate.threshold - 0.045, height(position.x, position.z)) + overGround;
  return position;
}

const west = layout.plan.towers[1];
// The guard stands below the threshold. Aim at his actual footing rather
// than the raised visitor path, with space above the spear and below the boots.
export const post = gatePoint(1.06,0,-4.47);
post.y = surface(post.x,post.z);
const approach = gatePoint(.35, 0, 14.4);
approach.y = height(approach.x, approach.z) + 1.7;
export const views = {
  entrance: [approach, gatePoint(-1.48, 4.34, .9)],
  overview: [[41, 30, 52], [3, 2.1, 0]],
  south: [eye(-4.9, 24.8, 2.35), gatePoint(-3.68, 4.30, 1.6)],
  gateway: [eye(0.2, 10.1, 1.77), gatePoint(0, 2.55, 0.6)],
  west: [towerPoint(west, -22.25, 8.8, 9.4), towerPoint(west, 0.65, 5.47, 0.10)],
  'west-ward': [towerPoint(west, 18.9, 4.1, 2.0), towerPoint(west, 1.25, 5.1, -0.55)],
  // Look back from just beyond the bread stall. Its customer used to
  // stand between this stop and the south gate, almost against the lens.
  ward: [eye(-3.3, -15.05), gatePoint(-2.5, 2.6, -0.5)],
  walker: [eye(-3.15, -14.1, 1.4), eye(-3.58, -10.4, 1)],
  attendant: [gatePoint(.84, post.y+1.38, -1.32), gatePoint(.98, post.y+1.04, -4.47)],
  north: [[8, 12.5, -49], [0.5, 2.2, -18.8]],
  bluff: [[61, 14, -15.5], [17, 0.1, -4.0]],
  buildings: [[-8.6, 9.6, 4.1], [7.8, 1.9, -9.9]],
  foundations: [[-12, 42, 16], [11.5, 0, -4.8]],
};
export const wideViews = new Map([['overview', 1.35], ['bluff', 1.35], ['south', 0.74], ['west', 1.0],
  ['west-ward', 0.72], ['north', 1.03], ['buildings', 1.8], ['foundations', 0.79]]);

// Build the same resolved endpoint for orbit, jumping, skipping and travelling.
// Give the reading card room without changing the actual drawing buffer.
export function lens(view, width, height, reading) {
  const portrait = width <= 760 && height > 510;
  let fov = view === 'entrance' ? 69 : width < height ? 58 : 47;
  let x = 0, y = 0;
  if (reading && portrait) {
    const angle = view === 'entrance' ? 58 : 49;
    fov = 360 / Math.PI * Math.atan(Math.tan(angle * Math.PI / 360) / .55);
    y = .164 - .027 * Math.min(1, width / (.55 * height));
  } else if (reading) {
    x = view === 'overview' ? -.067 : -.112;
    y = .037;
    if (view === 'overview') fov = 55;
  } else if (view === 'buildings' && portrait) {
    fov = 68;
    x = -.034;
  } else if (view === 'daily-errand') {
    fov = portrait ? 101 : 84;
    if (portrait) y = .095;
  } else if (view === 'attendant') {
    // Keep the spearhead below the mode switch and the soles above the
    // portrait caption. The point is closer to the eye than the heels.
    const top = portrait ? (height < 711 ? 170 : 185) : Math.min(104,.24*height);
    const bottom = portrait ? 165 : Math.min(85,.13*height);
    const span = Math.min(.77, 1-(top+bottom)/height);
    fov = 360/Math.PI*Math.atan(.37/span);
    y = (bottom-top)/(2*height)-.03*span;
  } else if (view === 'walker' && portrait) {
    fov = 66;
    y = .047;
  }
  if (reading && view === 'foundations') {
    if (height <= 510) x = -.225;
    if (portrait && height <= 680) y -= .065;
  }
  return { fov, x, y };
}

export function viewpoint(view, width, height, reading) {
  const [eye, aim] = views[view];
  const position = new Vector3(...eye), target = new Vector3(...aim);
  if (view === 'entrance' && width < height) target.copy(gatePoint(-.55, 3.55, .9));
  const aspect = width / height * (width <= 760 && reading && view !== 'entrance' ? 1.64 : 1);
  if (aspect < 1 && wideViews.has(view)) {
    position.sub(target).multiplyScalar(1 + (1 - aspect) * wideViews.get(view)).add(target);
  }
  // OrbitControls limits looking up to nine degrees. Match its eye on approach.
  const offset = position.clone().sub(target);
  if (offset.y < -Math.sin(Math.PI * .05) * offset.length()) {
    position.setFromSphericalCoords(offset.length(), Math.PI * .55, Math.atan2(offset.x, offset.z)).add(target);
  }
  return { position, target, ...lens(view, width, height, reading) };
}

// South approach, west tower, then an orbit of the bluff and a descent to
// the foundations. Each pair of handles is in world metres (east, up, south).
// Turn towards the masonry during the arc, independently of travel direction.
const shots = [
  [8, [25, 9, 47], [34, 27, 55], -8],
  [8, [37, 25, 50], [21, 7, 38], -6],
  [10, [29, 18, 22], [18, 22, 1], -52],
  [8, [5, 7, -3], [-3, 9, -3], -16],
  [10, [-9, 22, 14], [-32, 22, 17], -36],
  [14, [-38, 42, -47], [36, 45, -48], -26],
  [12, [52, 32, 22], [17, 46, 32], -12],
];
const order = chapters.map(({key}) => key === 'ruins' ? 'entrance' : key);
const { lerp, smoothstep, degToRad } = MathUtils;
function aim({ position, target }) {
  const { x, y, z } = target.clone().sub(position);
  return { yaw: Math.atan2(z, x), rise: Math.atan2(y, Math.hypot(x, z)), radius: Math.hypot(x, z) };
}

export function route(from, to, width, height, reading = true) {
  const a = order.indexOf(from), b = order.indexOf(to), index = Math.min(a, b);
  if (index < 0 || Math.abs(a - b) !== 1) return null;
  const first = viewpoint(order[index], width, height, reading);
  const last = viewpoint(order[index + 1], width, height, reading);
  const [seconds, p, q, tilt] = shots[index];
  const curve = new CubicBezierCurve3(first.position, new Vector3(...p), new Vector3(...q), last.position);
  const left = aim(first), right = aim(last);
  const delta = right.yaw - left.yaw;
  // Both the gate and the north circuit turn almost 180 degrees. Keep
  // looking at the castle, even when the shorter pan faces out to the fields.
  const pan = index === 2 ? delta - 2 * Math.PI : index === 5 ? delta : Math.atan2(Math.sin(delta), Math.cos(delta));
  function sample(time) {
    const u = smoothstep(a < b ? time : seconds - time, 0, seconds);
    if (u === 0) return first;
    if (u === 1) return last;
    const position = curve.getPoint(u);
    const yaw = left.yaw + pan * u - (index === 6 ? degToRad(16) * 4 * u * (1 - u) : 0);
    const rise = lerp(left.rise, right.rise, u) + degToRad(tilt) * 4 * u * (1 - u);
    const target = new Vector3(Math.cos(yaw), Math.tan(rise), Math.sin(yaw))
      .multiplyScalar(lerp(left.radius, right.radius, u)).add(position);
    // Slide the subject towards the centre as the reading pane disappears.
    const frame = 1 - .78 * Math.sin(Math.PI * u) ** 2;
    return { position, target, fov: lerp(first.fov, last.fov, u),
      x: lerp(first.x, last.x, u) * frame, y: lerp(first.y, last.y, u) * frame };
  }
  return { seconds, sample };
}
