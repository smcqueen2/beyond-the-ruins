import * as T from 'three';

// A small, camera-independent map of the sky screened by masonry. Project
// each solid core onto the hill and store a vertical column as 32 bits,
// one per 50 cm. The many individual facing stones never enter this pass.
// Keep both eras so a demolished wall cannot shade today's open ward.
function columns(scene, layers, today, size) {
  const castle = new Uint32Array(size * size), ruin = castle.slice();
  const low = new Float32Array(size * size).fill(Infinity);
  const high = new Float32Array(size * size).fill(-Infinity);
  const touched = [], a = new T.Vector3(), b = a.clone(), c = a.clone();
  const scale = size / 64;
  function cover() {
    const u = b.x - a.x, v = b.z - a.z, s = c.x - a.x, t = c.z - a.z;
    const d = u * t - v * s;
    if (Math.abs(d) < 1e-6) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x)));
    const z0 = Math.max(0, Math.ceil(Math.min(a.z, b.z, c.z)));
    const x1 = Math.min(size - 1, Math.max(a.x, b.x, c.x));
    const z1 = Math.min(size - 1, Math.max(a.z, b.z, c.z));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const f = ((x - a.x) * t - (z - a.z) * s) / d;
      const g = (u * (z - a.z) - v * (x - a.x)) / d;
      if (f < 0 || g < 0 || f + g > 1) continue;
      const i = z * size + x;
      const y = a.y + f * (b.y - a.y) + g * (c.y - a.y);
      if (low[i] === Infinity) touched.push(i);
      low[i] = Math.min(low[i], y);
      high[i] = Math.max(high[i], y);
    }
  }
  const south = scene.getObjectByName('South tower survey envelope');
  function visit(mesh, past = true, now = true, cropped = false) {
    if (mesh === layers.completion) now = false;
    if (mesh === today.ruins || mesh === layers.footings) past = false;
    if (mesh === south) cropped = true;
    for (const child of mesh.children) visit(child, past, now, cropped);
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.name.includes(' facing (')) return;
    const { attributes: { position }, index } = mesh.geometry;
    // Ignore carving, rolls, individual dressings and other fine detail.
    if (position.count > 360) return;
    function vertex(p, i) {
      p.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
      p.x = (p.x + 32) * scale - .5;
      p.z = (p.z + 32) * scale - .5;
    }
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      vertex(a, i);
      vertex(b, i + 1);
      vertex(c, i + 2);
      cover();
    }
    const below = y => y >= 12.75 ? -1 : (1 << Math.max(0, Math.round(2 * y + 6))) - 1;
    for (const i of touched) {
      const mask = below(high[i]) & ~below(low[i]);
      if (past) castle[i] |= mask;
      if (now) ruin[i] |= cropped ? mask & below(today.join) : mask;
      low[i] = Infinity;
      high[i] = -Infinity;
    }
    touched.length = 0;
  }
  scene.updateMatrixWorld(true);
  visit(scene.getObjectByName('Recorded masonry, interpreted envelope'));
  visit(layers.completion);
  visit(layers.footings);
  visit(today.ruins);
  return [castle, ruin];
}

// Summed-area tables keep the filtering cost constant at both radii.
// Sample just above the surface so projecting heads shade their reveals.
export function shelter(scene, layers, today, compact) {
  const n = compact ? 128 : 192, stride = n + 1;
  const map = new Uint8Array(n * n * 32 * 4);
  const sum = new Uint32Array(stride * stride);
  function box(r, x, z) {
    const left = Math.max(0, x - r), right = Math.min(n, x + r + 1);
    const top = Math.max(0, z - r) * stride, bottom = Math.min(n, z + r + 1) * stride;
    const total = sum[bottom + right] + sum[top + left] - sum[bottom + left] - sum[top + right];
    return Math.round(255 * total / (4 * (2 * r + 1) ** 2));
  }
  for (const [era, field] of columns(scene, layers, today, n).entries()) {
    for (let y = 0; y < 32; y++) {
      let i = 0;
      for (let z = 0; z < n; z++) {
        let row = 0;
        for (let x = 0; x < n; x++) {
          const bits = field[i++] >>> y;
          row += 2 * (bits & 1) + ((bits >>> 1) & 1) + ((bits >>> 2) & 1);
          const j = (z + 1) * stride + x + 1;
          sum[j] = sum[j - stride] + row;
        }
      }
      let j = y * n * n * 4 + era;
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
        map[j] = box(n / 64, x, z);
        map[j + 2] = box(n / 16, x, z);
        j += 4;
      }
    }
  }
  const volume = new T.Data3DTexture(map, n, n, 32);
  volume.minFilter = volume.magFilter = T.LinearFilter;
  volume.needsUpdate = true;
  return volume;
}

// Two cone samples, narrow at a reveal and broad across a courtyard.
// Use geometric normals so the aperture doesn't flicker with pore detail.
// This only attenuates diffuse fill, leaving the directional light intact.
export function shade(shader, volume, point) {
  shader.uniforms.shelterMap = { value: volume };
  shader.fragmentShader = 'uniform highp sampler3D shelterMap;\n' + shader.fragmentShader
    .replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      vec3 N = transformNormalByInverseViewMatrix(nonPerturbedNormal, viewMatrix);
      vec3 loc = (${point}).xzy + vec3(32.,32.,3.);
      vec3 grid = vec3(1./64.,1./64.,1./16.);
      vec2 closeWall = texture(shelterMap, (loc + N.xzy * 1.24) * grid).rg;
      vec2 farWall = texture(shelterMap, (loc + N.xzy * 3.96) * grid).ba;
      vec2 blocked = closeWall * .92 + farWall * .77;
      vec2 edge = abs(loc.xy - 32.);
      float reach = 1.-smoothstep(29.,32.,max(edge.x,edge.y));
      float openSky = exp(-1.95 * mix(blocked.x, blocked.y, age) * reach);
      reflectedLight.indirectDiffuse *= mix(vec3(.13,.16,.19), vec3(1.), openSky);
    `);
}
