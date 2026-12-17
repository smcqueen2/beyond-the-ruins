import * as T from 'three';

const turn = Math.PI * 2;

export function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

class PlantBatch {
  constructor() {
    this.positions = [];
    this.colors = [];
    this.uvs = [];
    this.indices = [];
  }
  vertex(x, y, z, color, u = 0, v = 0) {
    const index = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.colors.push(...color);
    this.uvs.push(u, v);
    return index;
  }
  mesh(material, name, casts = false) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// As at Ogmore, bowed branch sprays use a cutout atlas of small leaves. Their
// orientation is fixed in world space, so parallax and shadows survive orbiting.
function leavesTexture() {
  const random = randomStream(7674);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const angle = i * 2.399, radius = 22 + random() * 134;
    const x = 192 + Math.cos(angle) * radius, y = 192 + Math.sin(angle) * radius;
    ctx.strokeStyle = '#6c6249';
    ctx.lineWidth = 1.0 + random() * 2;
    ctx.beginPath();
    ctx.moveTo(192, 195);
    ctx.quadraticCurveTo((x + 192) / 2 + 12, (y + 195) / 2 - 17, x, y);
    ctx.stroke();
    for (let k = 0; k < 71; k++) {
      const ray = random() * turn, length = 58 * Math.sqrt(random());
      const u = x + Math.cos(ray) * length, v = y + Math.sin(ray) * length;
      if (Math.hypot(u - 192, v - 192) > 179) continue;
      const shade = Math.floor(124 + 119 * random());
      ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + Math.floor(shade * 0.91) + ')';
      ctx.beginPath();
      ctx.ellipse(u, v, 4 + random() * 6, 1.8 + random() * 2.4, ray, 0, turn);
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function planting() {
  const random = randomStream(79063);
  const groups = [
    [49, -9, 13, 31, 17, 6.7], [67, -51, 38, 23, 20, 8],
    [-53, -38, 31, 22, 15, 7.7], [-55, 34, 27, 19, 15, 6.6],
    [60, 44, 27, 20, 11, 6.8], [-42, -73, 43, 14, 12, 7.8],
    [37, -13, 7, 32, 25, 1.2], [32, 19, 9, 9, 8, 1.4],
    [-38, -2, 8, 40, 13, 1.4], [27, 45, 23, 10, 10, 1.45],
    [-11, -47, 31, 9, 9, 1.65],
  ];
  return groups.map(([x, z, w, d, count, scale]) => Array.from({ length: count }, () => ({
    x: x + (random() - 0.5) * w, z: z + (random() - 0.5) * d,
    size: scale * (0.62 + 0.7 * random()), seed: Math.floor(random() * 2 ** 32),
  })));
}

function tree(branches, sprays, tree, height, detailed) {
  const { x, z, size } = tree;
  const y = height(x, z);
  const random = randomStream(tree.seed);
  const shrub = size < 2.5, tilt = random() * turn;
  const tint = [[0.29, 0.39, 0.12], [0.35, 0.44, 0.15], [0.19, 0.32, 0.14], [0.32, 0.38, 0.13]]
    [Math.floor(random() * 4)];
  const base = new T.Vector3(x, y - 0.16, z);
  const fork = new T.Vector3(x + Math.cos(tilt) * size * 0.075, y + size * (shrub ? 0.14 : 0.43),
    z + Math.sin(tilt) * size * 0.075);
  const up = new T.Vector3(0, 1, 0), east = new T.Vector3(1, 0, 0);

  function limb(start, stop, root, tip) {
    const direction = stop.clone().sub(start).normalize();
    const side = new T.Vector3().crossVectors(direction, Math.abs(direction.y) > 0.91 ? east : up).normalize();
    const other = new T.Vector3().crossVectors(side, direction);
    const count = root > 0.09 ? 7 : 5, first = branches.positions.length / 3, offset = random();
    for (let i = 0; i <= count; i++) {
      const angle = i * turn / count;
      const radial = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(other, Math.sin(angle));
      const dark = 0.72 + random() * 0.34;
      for (const [origin, width, v] of [[start, root, 0], [stop, tip, start.distanceTo(stop) * 0.42]]) {
        const at = origin.clone().addScaledVector(radial, width * (1 + 0.07 * Math.cos(angle * 3)));
        branches.vertex(at.x, at.y, at.z, [dark, dark, dark], offset + i / count * 0.35, v);
      }
      if (i) {
        const j = first + i * 2;
        branches.indices.push(j - 2, j, j + 1, j - 2, j + 1, j - 1);
      }
    }
  }

  function spray(center, radius) {
    for (let fan = 0; fan < (detailed ? 4 : 3); fan++) {
      const angle = fan * 2.399 + random(), roll = 0.29 + random() * 1.01;
      const width = radius * (0.78 + random() * 0.38);
      const place = center.clone().add(new T.Vector3(Math.cos(angle) * radius * 0.30,
        (random() - 0.40) * radius * 0.65, Math.sin(angle) * radius * 0.30));
      const shade = (0.65 + 0.35 * random()) * (0.68 + 0.33 * (place.y - y) / size);
      const color = tint.map(c => c * shade);
      const pivot = sprays.vertex(place.x, place.y + 0.24 * width, place.z, color, 0.5, 0.5);
      for (let k = 0; k < 6; k++) {
        const phase = k * turn / 6, u = Math.cos(phase), v = Math.sin(phase);
        const reach = width * (0.85 + 0.20 * random()), shallow = v * reach * Math.cos(roll);
        sprays.vertex(place.x + u * reach * Math.cos(angle) - shallow * Math.sin(angle),
          place.y + v * reach * Math.sin(roll), place.z + u * reach * Math.sin(angle) + shallow * Math.cos(angle),
          color.map(c => c * (0.92 + 0.22 * v)), 0.5 + 0.56 * u, 0.5 + 0.56 * v);
        sprays.indices.push(pivot, pivot + 1 + k, pivot + 1 + ((k + 1) % 6));
      }
    }
  }

  limb(base, fork, size * 0.034, size * 0.022);
  if (detailed && !shrub) {
    for (let i = 0; i < 4; i++) {
      const a = tilt + i * turn / 4, reach = size * (0.07 + random() * 0.09);
      const endX = x + Math.cos(a) * reach, endZ = z + Math.sin(a) * reach;
      const end = new T.Vector3(endX, height(endX, endZ) - 0.035, endZ);
      limb(base.clone().lerp(fork, 0.15), end, size * 0.017, size * 0.002);
    }
  }
  for (let i = 0; i < (detailed ? 7 : 5); i++) {
    const angle = tilt + i * 2.399, spread = size * (0.10 + 0.17 * random());
    const joint = fork.clone().add(new T.Vector3(Math.cos(angle) * spread, size * (0.12 + random() * 0.24),
      Math.sin(angle) * spread));
    limb(fork, joint, size * 0.016, size * 0.007);
    for (let j = 0; j < (detailed ? 4 : 3); j++) {
      const ray = angle + (random() - 0.5) * 2.8, reach = size * (0.05 + 0.13 * random());
      const tip = joint.clone().add(new T.Vector3(Math.cos(ray) * reach,
        size * (0.013 + 0.16 * random()), Math.sin(ray) * reach));
      limb(joint, tip, size * 0.006, size * 0.0012);
      spray(tip, size * (shrub ? 0.32 : 0.19) * (0.77 + random() * 0.58));
    }
  }
  spray(fork.clone().add(new T.Vector3(0, size * 0.33, 0)), size * 0.23);
}

export function hillsidePlants(height, maps, clear, wear) {
  const group = new T.Group();
  group.name = 'Interpretive hill vegetation';
  const leafMap = leavesTexture();
  const leaves = new T.MeshLambertMaterial({
    map: leafMap, vertexColors: true, side: T.DoubleSide, alphaTest: 0.38, alphaToCoverage: true,
  });
  const bark = new T.MeshStandardMaterial({ map: maps.bark, vertexColors: true, roughness: 0.96, side: T.DoubleSide });
  const roots = [];
  for (const grove of planting()) {
    const branches = new PlantBatch(), sprays = new PlantBatch();
    let near = false;
    for (const specimen of grove) {
      if (!clear(specimen.x, specimen.z, specimen.size * 0.37) || wear(specimen.x, specimen.z) > 0.22) continue;
      const detailed = Math.hypot(specimen.x - 9, specimen.z - 5) < 57;
      near ||= detailed;
      tree(branches, sprays, specimen, height, detailed);
      roots.push(specimen);
    }
    if (branches.positions.length) group.add(branches.mesh(bark, 'Tapered branches and roots', near),
      sprays.mesh(leaves, 'Alpha-cut foliage sprays', near));
  }
  return { group, roots };
}

export function turfClumps(height, allow, grade) {
  const group = new T.Group();
  group.name = 'Short turf and edge grasses';
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const random = randomStream(87353);
  for (let z = -48; z < 49; z += 12) for (let x = -48; x < 62; x += 12) {
    const batch = new PlantBatch();
    for (let i = 0; i < 148; i++) {
      const u = x + 12 * random(), v = z + 12 * random();
      if (!allow(u, v) || random() < 0.30) continue;
      const [wear, shelter] = grade(u, v);
      if (random() < wear * 1.25 || Math.abs(height(u + 0.3, v) - height(u - 0.3, v)) > 0.48) continue;
      const size = (0.077 + random() ** 1.9 * 0.10) * (0.8 + 0.6 * shelter);
      const turnFrom = random() * turn;
      const ground = height(u, v) - 0.022;
      for (let j = 0; j < 4; j++) {
        const a = turnFrom + j * 2.399, dx = Math.cos(a), dz = Math.sin(a);
        const w = size * (0.058 + random() * 0.09), reach = size * (0.55 + random() * 0.56);
        const leaf = 0.62 + random() * 0.53;
        const color = [0.15 * leaf, 0.23 * leaf, 0.079 * leaf];
        const index = batch.vertex(u - dz * w, ground, v + dx * w, color.map(channel => channel * 0.53));
        batch.vertex(u + dz * w, ground, v - dx * w, color.map(channel => channel * 0.65));
        batch.vertex(u + dx * reach * 0.31 + dz * w * 0.46, ground + reach * 0.66,
          v + dz * reach * 0.31 - dx * w * 0.46, color);
        batch.vertex(u + dx * reach * 0.61, ground + reach * 0.92, v + dz * reach * 0.61, color.map(channel => channel * 1.21));
        batch.indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
      }
    }
    if (batch.positions.length) group.add(batch.mesh(material, 'Local turf patch'));
  }
  return group;
}
