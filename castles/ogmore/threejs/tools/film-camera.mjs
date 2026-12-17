import { readFile } from 'node:fs/promises';

export const fps = 24;
export const cut = 22 * fps;
export const filmFrames = 40 * fps;
export const bannerStart = 204;
export const bannerFrames = 13 * fps;
export const dissolve = fps;

async function readRoute(file, initialSpeed) {
  const source = await readFile(new URL(`../../source/${file}`, import.meta.url), 'utf8');
  const route = source.match(/route=np\.array\((\[[\s\S]*?\]),float\)/)?.[1];
  if (!route) throw new Error(`Could not find the camera keyframes in ${file}`);
  const rows = [...route.matchAll(/\[([^\[\]]+)\]/g)].map(([, row]) => row.split(',').map(Number));
  return spline(rows, initialSpeed);
}

// Reproduce the clamped cubic that Blender's free Bezier handles describe.
// Solve for the first derivative at each keyframe in each camera channel.
function spline(rows, initialSpeed) {
  const times = rows.map(([time]) => time);
  const values = rows.map(([, ...channels]) => channels);
  const intervals = times.slice(1).map((time, i) => time - times[i]);
  const last = times.length - 1;
  const derivatives = values[0].map((_, channel) => {
    const slopes = intervals.map((dt, i) => (values[i + 1][channel] - values[i][channel]) / dt);
    const upper = [0];
    const rhs = [slopes[0] * initialSpeed];
    for (let i = 1; i < last; i++) {
      const [previous, next] = intervals.slice(i - 1, i + 1);
      const pivot = 2 * (previous + next) - next * upper[i - 1];
      upper[i] = previous / pivot;
      rhs[i] = (3 * (next * slopes[i - 1] + previous * slopes[i]) - next * rhs[i - 1]) / pivot;
    }
    rhs[last] = slopes[last - 1] * 0.2;
    for (let i = last - 1; i >= 0; i--) rhs[i] -= upper[i] * rhs[i + 1];
    return rhs;
  });
  return time => {
    const i = times.findIndex(end => end > time) - 1;
    const dt = intervals[i];
    const u = (time - times[i]) / dt;
    // Evaluate the cubic from its two values and two endpoint derivatives.
    return values[i].map((start, channel) => {
      const end = values[i + 1][channel];
      const [startSpeed, endSpeed] = derivatives[channel].slice(i, i + 2);
      return (1 - u) ** 2 * ((1 + 2 * u) * start + u * dt * startSpeed) +
        u ** 2 * ((3 - 2 * u) * end + (u - 1) * dt * endSpeed);
    });
  };
}

const [river, ward] = await Promise.all([readRoute('flight.py', 0.54), readRoute('tour.py', 0.80)]);

export function filmCamera(frame) {
  const shot = frame < cut ? river : ward;
  return shot((frame < cut ? frame : frame - cut) / fps);
}
