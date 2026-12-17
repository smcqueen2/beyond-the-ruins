import { courses } from "../../../newcastle/threejs/src/facing.js";

// As at Ogmore, combine per-stone tones with a wall-scale mineral pattern so
// the texture does not restart at every stone or repeat with every course.
export function gateStoneFinish(material, grain, strength) {
  material.customProgramCacheKey = () => "coity-mineral-" + strength;
  material.onBeforeCompile = shader => {
    shader.uniforms.gateGrain = { value: grain };
    shader.uniforms.gateStrength = { value: strength };
    shader.vertexShader = "varying vec3 gateStone;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n gateStone = position;");
    shader.fragmentShader = "varying vec3 gateStone; uniform sampler2D gateGrain; uniform float gateStrength;\n" +
      shader.fragmentShader.replace("#include <map_fragment>", `
        #include <map_fragment>
        vec2 strata = vec2(dot(gateStone.xz, vec2(.69,.47)), gateStone.y);
        float flecks = texture2D(gateGrain, strata * vec2(2.04,3.7)).r;
        float beds = texture2D(gateGrain, strata * vec2(.17,1.53) + flecks * .07).r;
        float damp = (1. - smoothstep(.1,1.6,gateStone.y - 2.35)) * smoothstep(.22,.62,beds);
        diffuseColor.rgb *= (1. + gateStrength * (1.8 * beds + .78 * flecks - 1.27)) * (1. - .20 * damp);
      `);
  };
  return material;
}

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

export function masonryFacing(parent, material, {
  left, right, bottom, top, outlines = [], seed, ironBeds = false, gate = false, surface = () => 0, riseAt,
  kind = "rubble", runs, tone = [1, 1, 1],
}) {
  const breaks = Array.from(new Set(outlines.flatMap(outline => outline.map(([,y]) => y))))
    .filter(y => y > bottom && y < top).sort((a, b) => a - b);
  const initial = parent.children.length;
  courses(parent, material, {
    left, right, bottom, top, surface, seed, breaks, kind,
    runs: runs ?? (y => solidRuns(left, right, outlines, y)),
  });
  if ((!ironBeds && !gate && !riseAt) || parent.children.length === initial) return;

  // Muted reddish bands are visible on the church-facing rubble at Coity.
  const { position, color } = parent.children.at(-1).geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    if (riseAt) position.setY(i, y + riseAt(x) * (y - bottom) / (top - bottom));
    const beds = Math.sin(10.8 * y + .41 * Math.sin(1.6 * x)) * .5 + .5;
    const blotch = Math.sin(1.39 * x + 2.08 * y) * Math.cos(.52 * x - .56 * y);
    const influence = ironBeds && Math.max(0, beds + .43 * blotch - .49) * Math.exp(-((y - 2.05) ** 2) / 10.4);
    const local = gate ? .97 + .075 * blotch : 1;
    color.setXYZ(i, color.getX(i) * tone[0] * local * (1 + .21 * influence),
      color.getY(i) * tone[1] * local * (1 - .22 * influence),
      color.getZ(i) * tone[2] * local * (1 - .34 * influence));
  }
  if (riseAt) parent.children.at(-1).geometry.computeVertexNormals();
}
