import { courses } from "../../../newcastle/threejs/src/facing.js";

// Clip the facing to the same opening polygons used to build the underlying wall.
function gapAt(outline, y) {
  const points = [];
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[(i + 1) % outline.length];
    if ((y0 > y) === (y1 > y)) continue;
    points.push(x0 + (x1 - x0) * (y - y0) / (y1 - y0));
  }
  return points.length ? [Math.min(...points) - .025, Math.max(...points) + .025] : null;
}

function solidRuns(left, right, outlines, y) {
  const gaps = outlines.map(outline => gapAt(outline, y)).filter(Boolean).sort((a, b) => a[0] - b[0]);
  const runs = [];
  let start = left;
  for (const [a, b] of gaps) {
    if (a > start) runs.push([start, Math.min(a, right)]);
    start = Math.max(start, b);
  }
  if (start < right) runs.push([start, right]);
  return runs;
}

export function masonryFacing(parent, material, { left, right, bottom, top, outlines = [], seed, ironBeds = false }) {
  const breaks = Array.from(new Set(outlines.flatMap(outline => outline.map(([,y]) => y))))
    .filter(y => y > bottom && y < top).sort((a, b) => a - b);
  const initial = parent.children.length;
  courses(parent, material, {
    left, right, bottom, top, surface: () => 0, seed, breaks,
    runs: y => solidRuns(left, right, outlines, y),
  });
  if (!ironBeds || parent.children.length === initial) return;

  // Muted reddish bands are visible on the church-facing rubble at Coity.
  const { position, color } = parent.children.at(-1).geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const beds = Math.sin(10.8 * y + .41 * Math.sin(1.6 * x)) * .5 + .5;
    const blotch = Math.sin(1.39 * x + 2.08 * y) * Math.cos(.52 * x - .56 * y);
    const influence = Math.max(0, beds + .43 * blotch - .49) * Math.exp(-((y - 2.05) ** 2) / 10.4);
    color.setXYZ(i, color.getX(i) * (1 + .21 * influence),
      color.getY(i) * (1 - .22 * influence), color.getZ(i) * (1 - .34 * influence));
  }
}
