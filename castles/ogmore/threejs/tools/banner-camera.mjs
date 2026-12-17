import { readFile } from 'node:fs/promises';
import { filmCamera, fps, spline } from './film-camera.mjs';

export const flyoverEnd = 12 * fps;
export const walkEnd = 24 * fps;
export const bannerFrames = 32 * fps;
export const dissolve = fps;
const flyoverStart = 8.5 * fps;

const { bridge } = JSON.parse(await readFile(new URL('../src/Layout.json', import.meta.url), 'utf8'));
const middle = ([x, y], [a, b]) => [(x + a) / 2, (y + b) / 2];
const [east, north] = middle(bridge[0], bridge[3]);
const [farEast, farNorth] = middle(bridge[1], bridge[2]);
const span = Math.hypot(farEast - east, farNorth - north);
const alongBridge = distance => [east + distance * (farEast - east) / span, north + distance * (farNorth - north) / span];

// Local time, east, north, eye level, heading, pitch and lens in millimetres.
// The bridge centre line leads to the slight change of alignment at the arch.
const doorwayWalk = spline([
  [0, ...alongBridge(-2.15), 10.38, 43, 9.5, 22.5],
  [2.25, ...alongBridge(2.3), 10.62, 42, 8.5, 22.6],
  [4.75, ...alongBridge(7.55), 10.85, 40.5, 5.7, 22.0],
  [6.75, ...alongBridge(11.75), 10.88, 39.5, 3.1, 21.2],
  [8.35, ...alongBridge(15.1), 10.87, 38.5, 1.3, 19.5],
  [9.05, -2.78, -7.09, 10.84, 38, 0.7, 19.2],
  [10.35, -0.73, -5.45, 10.82, 44, 1.0, 19.3],
  [12, 1.9, -3.99, 10.92, 55, 3.7, 21.5],
], 0.87, 0.72);

// Climb away from the south range and arc east to reveal the ward and Ewenny.
// A separate look target keeps the keep and the curtain within the banner crop.
const aerial = spline([
  [0, 31, -50, 44, -3, 3, 10, 23.5],
  [2.5, 44, -47, 50, -3.5, 4, 10, 23.5],
  [5.25, 57, -38, 57, -4, 6, 10, 23.2],
  [8, 64, -24, 65, -5, 7, 9, 22.5],
], 0.75, 0.65);

function fromTarget([x, y, z, targetX, targetY, targetZ, lens]) {
  const east = targetX - x;
  const north = targetY - y;
  const degrees = 180 / Math.PI;
  return [x, y, z, Math.atan2(north, east) * degrees,
    Math.atan2(targetZ - z, Math.hypot(east, north)) * degrees, lens];
}

export function bannerCamera(frame) {
  if (frame >= bannerFrames) {
    const lead = flyoverStart - dissolve + frame - bannerFrames;
    return [filmCamera(lead), lead / fps];
  }
  const seconds = (flyoverStart + frame) / fps;
  if (frame < flyoverEnd) return [filmCamera(flyoverStart + frame), seconds];
  if (frame < walkEnd) return [doorwayWalk((frame - flyoverEnd) / fps), seconds];
  return [fromTarget(aerial((frame - walkEnd) / fps)), seconds];
}
