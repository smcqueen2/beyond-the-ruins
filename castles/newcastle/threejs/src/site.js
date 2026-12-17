import * as T from 'three';
import layout from './Layout.json';
import terrainBytes from './land.bin';

const { plan, terrain } = layout;
const [east, north] = plan.eastNorthPerPixel;
const [originX, originY] = plan.imageOrigin;

// Local metre offsets from the grid origin. Three.js north is negative Z.
export function point([x, y]) {
  const u = x - originX;
  const v = y - originY;
  return [u * east + v * north, -(u * north - v * east + plan.northAdjustment)];
}

export const gate = {
  ...plan.gateway,
  position: point(plan.gateway.centre),
  angle: Math.atan2(north, east),
};

export function gatePoint(x, y, z) {
  const sin = Math.sin(gate.angle);
  const cos = Math.cos(gate.angle);
  return new T.Vector3(gate.position[0] + x * cos + z * sin, y,
    gate.position[1] - x * sin + z * cos);
}

export function towerAngle(tower) {
  return gate.angle - T.MathUtils.degToRad(tower.angle);
}

export function towerPoint(tower, x, y, z) {
  const [east, south] = point(tower.centre);
  const angle = towerAngle(tower);
  const sin = Math.sin(angle), cos = Math.cos(angle);
  return new T.Vector3(east + x * cos + z * sin, y, south - x * sin + z * cos);
}

const pixels = new DataView(terrainBytes.buffer, terrainBytes.byteOffset, terrainBytes.byteLength);
function sample(col, row) {
  return pixels.getInt16(2 * (row * terrain.columns + col), true) * 0.01;
}

function rawHeight(x, z) {
  const u = T.MathUtils.clamp(x - terrain.west, 0, terrain.columns - 1);
  const v = T.MathUtils.clamp(z + terrain.north, 0, terrain.rows - 1);
  const i = Math.min(Math.floor(u), terrain.columns - 2);
  const j = Math.min(Math.floor(v), terrain.rows - 2);
  return T.MathUtils.lerp(
    T.MathUtils.lerp(sample(i, j), sample(i + 1, j), u - i),
    T.MathUtils.lerp(sample(i, j + 1), sample(i + 1, j + 1), u - i), v - j
  );
}

const smooth = T.MathUtils.smoothstep;
const sin = Math.sin(gate.angle);
const cos = Math.cos(gate.angle);
function gateOffset(x, z) {
  const dx = x - gate.position[0];
  const dz = z - gate.position[1];
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

export function height(x, z) {
  const [across, along] = gateOffset(x, z);
  const ground = rawHeight(x, z);
  // A short, provisional earth grade replaces the modern steps at the threshold.
  const feather = (1 - smooth(Math.abs(across), 1.3, 4.35)) *
    (1 - smooth(along, 1, 8.7)) * smooth(along, -4.2, -1.1);
  const contact = (1 - smooth(Math.abs(across), 0.95, 1.35)) *
    (1 - smooth(Math.abs(along), 1.07, 2.65));
  const slope = gate.threshold - 0.045 - Math.max(0, along - 1.05) * 0.28 + 0.031 * contact;
  return T.MathUtils.lerp(ground, slope, feather);
}

function comparisonGround() {
  const zones = plan.footings.filter(building => building.floor).map(({ floor }) => {
    const points = floor.map(point);
    return {
      points,
      left: Math.min(...points.map(p => p[0])), right: Math.max(...points.map(p => p[0])),
      north: Math.min(...points.map(p => p[1])), south: Math.max(...points.map(p => p[1])),
    };
  });
  return (x, z) => {
    for (const { points, left, right, north, south } of zones) {
      if (x < left || x > right || z < north || z > south) continue;
      let inside = false, nearest = 1.0;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, az] = points[j], [bx, bz] = points[i];
        const dx = bx - ax, dz = bz - az;
        if ((az > z) !== (bz > z) && x < ax + dx * (z - az) / dz) inside = !inside;
        const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
        nearest = Math.min(nearest, Math.hypot(x - ax - dx * t, z - az - dz * t));
      }
      if (inside) return smooth(nearest, 0.03, 0.57);
    }
    return 0;
  };
}

function groundMesh(maps, showComparison) {
  const geometry = new T.BufferGeometry();
  const positions = [], uvs = [], colours = [], track = [], courts = [], threshold = [], indices = [];
  const court = comparisonGround();
  // Refine around the south gate. Blend the edge of the crop into the distant view.
  const axis = (min, max, fineMin, fineMax) => {
    const values = [min - 380, min - 120, min];
    for (let p = min + 1; p < max; p += p >= fineMin && p < fineMax ? 0.5 : 1) values.push(p);
    return [...values, max, max + 120, max + 380];
  };
  const xs = axis(terrain.west, terrain.west + terrain.columns - 1, -30, 38);
  const zs = axis(-terrain.north, -terrain.north + terrain.rows - 1, -28, 33);
  const sunlit = new T.Color('#769055'), muted = new T.Color('#536c42');
  const rgb = new T.Color();
  for (const z of zs) {
    for (const x of xs) {
      const y = height(x, z);
      const [across, along] = gateOffset(x, z);
      const wear = 1 - smooth(Math.abs(across + Math.sin(along * 0.47) * 0.19), 0.78, 1.85);
      const pattern = 0.5 + 0.23 * Math.sin(x * 0.39 + z * 0.24) + 0.2 * Math.cos(z * 0.83 - x * 0.52);
      positions.push(x, y, z);
      uvs.push(x / 3.0, -z / 3.0);
      rgb.copy(muted).lerp(sunlit, pattern);
      colours.push(rgb.r, rgb.g, rgb.b);
      track.push(wear * smooth(along, -12, -5) * (1 - smooth(along, 16, 23)));
      threshold.push((1 - smooth(Math.abs(along), 1.05, 4.1)) * (1 - smooth(Math.abs(across), 1.05, 1.8)));
      courts.push(court(x, z));
    }
  }
  for (let row = 0; row < zs.length - 1; row++) {
    for (let col = 0; col < xs.length - 1; col++) {
      const p = row * xs.length + col;
      indices.push(p, p + xs.length, p + 1, p + 1, p + xs.length, p + xs.length + 1);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('track', new T.Float32BufferAttribute(track, 1));
  geometry.setAttribute('court', new T.Float32BufferAttribute(courts, 1));
  geometry.setAttribute('threshold', new T.Float32BufferAttribute(threshold, 1));
  geometry.computeVertexNormals();

  const material = new T.MeshStandardMaterial({ map: maps.grass, vertexColors: true, roughness: 1 });
  material.onBeforeCompile = shader => {
    shader.uniforms.pathMap = { value: maps.path };
    shader.uniforms.showComparison = showComparison;
    shader.vertexShader = 'attribute float track, court, threshold; varying float vTrack, vCourt, vThreshold;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvTrack = track;\nvCourt = court;\nvThreshold = threshold;');
    shader.fragmentShader = 'uniform sampler2D pathMap; uniform float showComparison; varying float vTrack, vCourt, vThreshold;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 grit = texture2D(pathMap, vMapUv * 1.7).rgb;
        float wear = smoothstep(.17, .86, vTrack + grit.r * .42);
        vec3 earth = mix(vec3(.18, .135, .088), grit * .58, .53);
        diffuseColor.rgb = mix(diffuseColor.rgb * 1.65, earth, wear);
        float wornGrit = texture2D(pathMap, vMapUv * 4.3 + .31).r;
        vec3 landing = mix(vec3(.19, .157, .113), vec3(.37, .31, .22), smoothstep(.10, .57, wornGrit));
        diffuseColor.rgb = mix(diffuseColor.rgb, landing, vThreshold * wear * .68);
        vec3 gravel = mix(vec3(.31, .275, .224), grit * .88, .42);
        diffuseColor.rgb = mix(diffuseColor.rgb, gravel, vCourt * showComparison);
      `);
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.name = '2022 LiDAR terrain with illustrative approach';
  return mesh;
}

function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function vegetation() {
  const random = randomStream(79063);
  const group = new T.Group();
  group.name = 'Illustrative hillside vegetation';
  const leaf = new T.IcosahedronGeometry(1, 2);
  const vertices = leaf.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const variation = 1 + 0.11 * Math.sin(x * 21 + y * 24) * Math.cos(z * 18);
    vertices.setXYZ(i, x * variation, y * variation, z * variation);
  }
  leaf.computeVertexNormals();
  const crowns = new T.InstancedMesh(leaf, new T.MeshStandardMaterial({ roughness: 1 }), 260);
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(0.10, 0.20, 1, 7),
    new T.MeshStandardMaterial({ color: '#514a34', roughness: 1 }), 56);
  const colours = ['#4c633c', '#596c40', '#66784a', '#6c7c50', '#3e573b'].map(value => new T.Color(value));
  const form = new T.Object3D();
  const groves = [
    [49, -10, 21, 46, 24], [64, -49, 43, 28, 11], [-58, -39, 27, 24, 12], [-53, 33, 17, 20, 9],
  ];
  let crown = 0, trunk = 0;
  for (const [x, z, spreadX, spreadZ, count] of groves) {
    for (let i = 0; i < count; i++) {
      const px = x + (random() - 0.5) * spreadX;
      const pz = z + (random() - 0.5) * spreadZ;
      const y = height(px, pz);
      const size = 0.68 + random() * 0.85;
      form.position.set(px, y + 1.65 * size, pz);
      form.rotation.set(0.05, 0, -0.03);
      form.scale.set(size, 3.4 * size, size);
      form.updateMatrix();
      trunks.setMatrixAt(trunk++, form.matrix);
      for (let j = 0; j < 4; j++) {
        const off = j === 0 ? 0 : 1.15;
        form.position.set(px + off * Math.cos(j * 2.09) * size,
          y + (j === 0 ? 4.7 : 3.3) * size, pz + off * Math.sin(j * 2.09) * size);
        form.rotation.set(random() * 0.5, random() * 6.28, random() * 0.5);
        form.scale.set(size * (1.35 + random() * 0.6), size * 1.55, size * 1.5);
        form.updateMatrix();
        crowns.setMatrixAt(crown, form.matrix);
        crowns.setColorAt(crown++, colours[Math.floor(random() * colours.length)]);
      }
    }
  }
  for (let i = 0; i < 36; i++) {
    const x = 30 + 24 * random(), z = -31 + 53 * random();
    const size = 0.23 + random() * 0.62;
    form.position.set(x, height(x, z) + size * 0.52, z);
    form.rotation.set(0, random() * 6.28, 0);
    form.scale.set(size * 1.35, size, size);
    form.updateMatrix();
    crowns.setMatrixAt(crown, form.matrix);
    crowns.setColorAt(crown++, colours[i % colours.length]);
  }
  crowns.count = crown;
  trunks.count = trunk;
  crowns.castShadow = true;
  crowns.receiveShadow = true;
  trunks.castShadow = true;
  group.add(trunks, crowns);
  return group;
}

export function landscape(scene, maps) {
  const showComparison = { value: 0 };
  scene.add(groundMesh(maps, showComparison), vegetation());
  return visible => { showComparison.value = visible ? 1 : 0; };
}
