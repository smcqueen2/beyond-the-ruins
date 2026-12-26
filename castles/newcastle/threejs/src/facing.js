import * as T from 'three';

// The offline daylight export always uses the full masonry. Only the
// interactive viewer opts into simpler relief on phones or a light retry.
let compact = false;
export function compactFacing(enabled) {
  compact = enabled;
}

// Mitred wall sections recalculate normals after their stones are laid.
// Wait for that pass to finish so the small face areas retain precision.
export function packFacingNormals(scene) {
  scene.traverse(mesh => {
    if (!mesh.isMesh || !mesh.name.includes(' facing (')) return;
    const normal = mesh.geometry.attributes.normal;
    if (!normal || normal.normalized) return;
    const packed = Int8Array.from(normal.array, n => Math.round(n * 127));
    mesh.geometry.setAttribute('normal', new T.BufferAttribute(packed, 3, true));
  });
}

const styles = {
  rubble: { height: [0.117, 0.25], width: [0.16, 0.63], gap: 0.013, relief: [0.015, 0.055], bevel: 0.017 },
  ashlar: { height: [0.21, 0.27], width: [0.27, 0.58], gap: 0.007, relief: [0.012, 0.032], bevel: 0.010 },
  plinth: { height: [0.20, 0.28], width: [0.31, 0.72], gap: 0.010, relief: [0.014, 0.045], bevel: 0.014 },
  gateRubble: { height: [0.096, 0.237], width: [0.15, 0.61], gap: 0.011,
    relief: [0.007, 0.027], bevel: 0.013, finish: true, irregular: true },
  gateAshlar: { height: [0.152, 0.264], width: [0.24, 0.64], gap: 0.008,
    relief: [0.004, 0.012], bevel: 0.008, finish: true },
  gatePlinth: { height: [0.145, 0.281], width: [0.27, 0.67], gap: 0.009,
    relief: [0.007, 0.021], bevel: 0.011, finish: true, irregular: true },
  exposedCore: { height: [0.08, 0.176], width: [0.12, 0.39], gap: 0.012,
    relief: [0.009, 0.032], bevel: 0.013, finish: true, irregular: true },
  rubbleCrown: { height: [0.13, 0.27], width: [0.13, 0.42], gap: 0.010,
    relief: [0.009, 0.039], bevel: 0.013, finish: true, irregular: true },
  coping: { height: [0.61, 0.67], width: [0.46, 1.08], gap: 0.008,
    relief: [0.006, 0.016], bevel: 0.008, finish: true },
  paving: { height: [0.30, 0.57], width: [0.34, 0.83], gap: 0.009,
    relief: [0.005, 0.017], bevel: 0.007, finish: true },
};

function stream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function clip(points, signedDistance) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const u = signedDistance(...a), v = signedDistance(...b);
    if (u >= 0) result.push(a);
    if ((u < 0) !== (v < 0)) {
      const t = u / (u - v);
      result.push([T.MathUtils.lerp(a[0], b[0], t), T.MathUtils.lerp(a[1], b[1], t)]);
    }
  }
  return result;
}

// Draw each wall panel as a single buffer. The joint colour comes from the
// underlying wall core and the bevels resolve in both sun and diffuse light.
export function courses(parent, material, {
  left, right, bottom, top, surface, runs = () => [[left, right]], kind = 'rubble', seed, breaks = [],
  ground = () => 0,
}) {
  const style = styles[kind];
  const bevels = !compact || kind === 'gateAshlar' || parent.name === 'Romanesque south gateway';
  const random = stream(seed);
  const range = ([a, b]) => T.MathUtils.lerp(a, b, random());
  const positions = [], uvs = [], colours = [], indices = [];
  const stone = new T.Color(), moss = new T.Color('#839075');
  let count = 0;

  function face(vertices, tone, offsetU, offsetV) {
    const vertex = positions.length / 3;
    for (const [x, y, z] of vertices) {
      positions.push(x, y, z);
      uvs.push(x * 0.69 + offsetU + z * 0.23, y * 0.69 + offsetV);
      colours.push(stone.r * tone, stone.g * tone, stone.b * tone);
    }
    for (let i = 1; i < vertices.length - 1; i++) indices.push(vertex, vertex + i, vertex + i + 1);
  }

  function block(outline) {
    const cx = outline.reduce((sum, [x]) => sum + x, 0) / outline.length;
    const cy = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
    const extension = range(style.relief) * (bevels ? 1 : .32);
    const lowerWeather = kind === 'plinth' ? 0.19 : 0.055;
    const damp = style.finish ? (1 - T.MathUtils.smoothstep(cy - ground(cx), 0.035, 1.04)) : 0;
    const age = (0.31 + random() * 0.69) * (style.finish ? damp * 0.22 : lowerWeather);
    const hue = random() < 0.29 ? 0.55 : 0.08 + random() * 0.13;
    stone.setHSL(hue, 0.031 + random() * 0.079, 0.62 + random() * 0.245).lerp(moss, age);
    if (style.finish) stone.multiplyScalar(1.08 - damp * 0.18);
    const offsetU = random(), offsetV = random();
    const front = outline.map(([x, y]) => {
      const inset = Math.min(0.16, style.bevel / (Math.hypot(x - cx, y - cy) || 1));
      const u = T.MathUtils.lerp(x, cx, inset), v = T.MathUtils.lerp(y, cy, inset);
      return [u, v, surface(u, v) + extension * (0.74 + random() * 0.38)];
    });
    face(front, 1, offsetU, offsetV);
    count++;
    if (!bevels) {
      // Keep every face, joint and silhouette. Omit the four extra side
      // vertices per edge but advance the seed so the bond stays identical.
      for (let i = 0; i < front.length; i++) random();
      return;
    }
    const root = outline.map(([x, y]) => [x, y, surface(x, y) - (style.finish ? 0.005 : 0.010)]);
    for (let i = 0; i < root.length; i++) {
      const j = (i + 1) % root.length;
      face([root[i], root[j], front[j], front[i]],
        style.finish ? 0.82 + random() * 0.18 : 0.68 + random() * 0.22, offsetU, offsetV);
    }
  }

  for (let low = bottom; low < top - 0.002;) {
    const targetHeight = range(style.height);
    const stop = breaks.find(y => y > low + 0.001) ?? top;
    const high = stop - low < targetHeight + 0.068 ? stop : low + targetHeight;
    const y0 = low + style.gap / 2, y1 = high - style.gap / 2;
    const lower = runs(y0), upper = runs(y1);
    for (let start = left - random() * 0.42; start < right;) {
      const end = Math.min(right, start + range(style.width));
      const x0 = start + style.gap / 2, x1 = end - style.gap / 2;
      if (x1 - x0 > 0.035) {
        const irregular = kind === 'rubble' || style.irregular;
        const cut = () => (x1 - x0) * range(irregular ? [0.025, 0.26] : [0.02, 0.095]);
        const lip = () => (y1 - y0) * range(irregular ? [0.08, 0.43] : [0.08, 0.19]);
        const slip = irregular ?
          Math.min(style.finish ? 0.036 : 0.021, (y1 - y0) * (style.finish ? 0.21 : 0.17)) : 0.002;
        const blank = [[x0 + cut(), y0 + random() * slip], [x1 - cut(), y0 + random() * slip],
          [x1, y0 + lip()], [x1 - random() * slip * 0.66, y1 - lip()],
          [x1 - cut(), y1 - random() * slip], [x0 + cut(), y1 - random() * slip],
          [x0 + random() * slip * 0.81, y1 - lip()], [x0, y0 + lip()]];
        for (let i = 0; i < lower.length; i++) {
          const [a, b] = lower[i], [c, d] = upper[i];
          const at = (s, t, y) => T.MathUtils.lerp(s, t, (y - y0) / (y1 - y0));
          let shape = clip(blank, (x, y) => x - at(a, c, y));
          shape = clip(shape, (x, y) => at(b, d, y) - x);
          if (shape.length > 2 && Math.max(...shape.map(([x]) => x)) - Math.min(...shape.map(([x]) => x)) > 0.035) {
            block(shape);
          }
        }
      }
      start = end;
    }
    low = high;
  }

  if (!count) return;
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', compact
    ? new T.BufferAttribute(Uint8Array.from(colours, c => Math.round(Math.min(1, c) * 255)), 3, true)
    : new T.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.name = kind + ' facing (' + count + ' stones)';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}
