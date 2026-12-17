import * as T from 'three';
import layout from './Layout.json';
import terrainBytes from './land.bin';
import { hillsidePlants, turfClumps } from './habitat.js';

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
export function gateOffset(x, z) {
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
      if (inside) return smooth(nearest, 0.02, 0.39);
    }
    return 0;
  };
}

function separation(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

function segments(axis) {
  const vertices = axis.map(point);
  return vertices.slice(1).map((b, i) => [vertices[i], b]);
}

const curtains = plan.curtain.flatMap(segments);
const courtyardWalls = plan.footings.flatMap(building => building.runs.flatMap(({ axis }) => segments(axis)));
const towers = plan.towers.map(tower => point(tower.centre));
const approach = [[1.7, 35], [0.5, 22], [0, 6], [0, -3], [-2.9, -10], [-5.8, -16], [-12.8, -21]];

export function groundCover(x, z) {
  const [across, along] = gateOffset(x, z);
  const opening = (1 - smooth(Math.abs(across), 1.0, 1.58)) * (1 - smooth(Math.abs(along), 1.1, 3.45));
  let distance = Infinity;
  for (let i = 1; i < approach.length; i++) {
    distance = Math.min(distance, separation(across, along, approach[i - 1], approach[i]));
  }
  const worn = (1 - smooth(distance, 0.82, 2.46)) * smooth(along, -25, -19) * (1 - smooth(along, 28, 37));
  let wallDistance = Infinity;
  for (const [a, b] of curtains) wallDistance = Math.min(wallDistance, separation(x, z, a, b));
  for (const [a, b] of towers) wallDistance = Math.min(wallDistance, Math.hypot(a - x, b - z) - 3.35);
  return [Math.max(opening, worn), 1 - smooth(wallDistance, 1.03, 3.45)];
}

function groundMesh(maps, showComparison, roots, court) {
  const geometry = new T.BufferGeometry();
  const positions = [], uvs = [], colours = [], cover = [], indices = [];
  // Retain the close samples and step down gradually toward the edge of the LiDAR crop.
  const axis = (min, max, fineMin, fineMax) => {
    const values = [min - 380, min - 120, min];
    for (let p = min; p < max;) {
      const d = Math.max(fineMin - p, p - fineMax, 0);
      p += d === 0 ? 0.5 : d < 36 ? 1 : d < 82 ? 2 : 4;
      if (p < max) values.push(p);
    }
    return [...values, max, max + 120, max + 380];
  };
  const xs = axis(terrain.west, terrain.west + terrain.columns - 1, -30, 41);
  const zs = axis(-terrain.north, -terrain.north + terrain.rows - 1, -28, 38);
  const sunlit = new T.Color('#899562'), muted = new T.Color('#5e7445');
  const rgb = new T.Color();
  for (const z of zs) {
    for (const x of xs) {
      const [wear, shelter] = groundCover(x, z);
      let rooted = 0;
      for (const root of roots) {
        if (Math.abs(root.x - x) > 4 || Math.abs(root.z - z) > 4) continue;
        rooted = Math.max(rooted, 1 - smooth(Math.hypot(root.x - x, root.z - z), 0.09, root.size * 0.25 + 0.20));
      }
      const slope = Math.hypot(height(x + 0.35, z) - height(x - 0.35, z), height(x, z + 0.35) - height(x, z - 0.35));
      const pattern = 0.5 + 0.22 * Math.sin(x * 0.08 + z * 0.15) + 0.19 * Math.cos(x * 0.31 - z * 0.24);
      positions.push(x, height(x, z), z);
      uvs.push(x / 2.5, -z / 2.5);
      rgb.copy(muted).lerp(sunlit, pattern);
      colours.push(rgb.r, rgb.g, rgb.b);
      cover.push(wear, Math.max(shelter * 0.32, rooted), smooth(slope, 0.31, 0.67), court(x, z));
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
  geometry.setAttribute('cover', new T.Float32BufferAttribute(cover, 4));
  geometry.computeVertexNormals();

  const material = new T.MeshStandardMaterial({ map: maps.grass, normalMap: maps.grassNormal,
    normalScale: new T.Vector2(0.66, 0.66), vertexColors: true, roughness: 0.95 });
  material.onBeforeCompile = shader => {
    shader.uniforms.pathMap = { value: maps.path };
    shader.uniforms.pathNormal = { value: maps.pathNormal };
    shader.uniforms.showComparison = showComparison;
    shader.vertexShader = 'attribute vec4 cover; varying vec4 vCover;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCover = cover;');
    shader.fragmentShader = 'uniform sampler2D pathMap, pathNormal; uniform float showComparison; varying vec4 vCover;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 grainUv = mat2(.81, -.58, .58, .81) * vMapUv;
        vec3 turf = mix(texture2D(map, vMapUv).rgb, texture2D(map, grainUv * .64 + .41).rgb, .42);
        vec3 gravel = texture2D(pathMap, grainUv * 1.66).rgb;
        vec3 grit = texture2D(pathMap, vMapUv * 4.4 + .31).rgb;
        float clods = texture2D(pathMap, grainUv * .19).r;
        float wear = smoothstep(.16, .95, vCover.x + (gravel.r - .23) * .66);
        float scree = vCover.z * smoothstep(.16, .51, clods) * .66;
        float aggregate = max(wear, max(scree, vCover.w * showComparison));
        vec3 earth = mix(vec3(.116, .079, .046), (gravel * .62 + grit * .38) * vec3(.99,.83,.67), .72);
        vec3 modernGravel = mix(vec3(.39,.30,.20), grit * vec3(1.02,.86,.71), .68);
        vec3 grassColour = turf * (1.23 + .82 * clods);
        diffuseColor.rgb = mix(grassColour * diffuseColor.rgb, earth, max(wear, scree));
        diffuseColor.rgb = mix(diffuseColor.rgb, modernGravel, vCover.w * showComparison);
        diffuseColor.rgb *= mix(1., .6, vCover.y);
      `).replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv )',
        'mix(texture2D(normalMap, vNormalMapUv), texture2D(pathNormal, grainUv * 1.66), aggregate)'));
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.name = '2022 LiDAR terrain with illustrative approach';
  return mesh;
}

export function landscape(scene, maps) {
  const showComparison = { value: 0 };
  const court = comparisonGround();
  const clear = (x, z, radius) =>
    towers.every(([a, b]) => Math.hypot(x - a, z - b) > 5.15 + radius) &&
    curtains.every(([a, b]) => separation(x, z, a, b) > 1.31 + radius);
  const plants = hillsidePlants(height, maps, clear, (x, z) => groundCover(x, z)[0]);
  const allowTurf = (x, z) => clear(x, z, 0.16) && court(x, z) < 0.08 &&
    courtyardWalls.every(([a, b]) => separation(x, z, a, b) > 0.61);
  scene.add(groundMesh(maps, showComparison, plants.roots, court), plants.group, turfClumps(height, allowTurf, groundCover));
  return visible => { showComparison.value = visible ? 1 : 0; };
}
