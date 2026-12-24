import * as T from 'three';
import { gateLightSurfaces } from './gate-light-surfaces.js';
import { wardGround, wardLightSurfaces } from './ward-light-surfaces.js';

const surfaces = [...gateLightSurfaces, ...wardLightSurfaces, wardGround];

async function readPreset(manifest) {
  if (!manifest?.atlas) return null;
  const { width, height, range, charts } = manifest;
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0 ||
    !Number.isFinite(range) || range <= 0 || !surfaces.every(({ id }) => {
      const chart = charts?.[id];
      return Array.isArray(chart) && chart.length === 4 &&
        chart.every(value => Number.isInteger(value) && value > 0) &&
        chart[2] > 1 && chart[3] > 1 && chart[0] + chart[2] < width && chart[1] + chart[3] < height;
    })) return null;
  try {
    const texture = await new T.TextureLoader().loadAsync(manifest.atlas);
    if (texture.image.width !== width || texture.image.height !== height) {
      texture.dispose();
      return null;
    }
    texture.minFilter = texture.magFilter = T.LinearFilter;
    texture.generateMipmaps = false;
    return { ...manifest, texture };
  } catch {
    return null;
  }
}

export async function readGateLight(manifests) {
  const entries = await Promise.all(Object.entries(manifests ?? {}).map(async ([preset, manifest]) =>
    [preset, await readPreset(manifest)]));
  const reference = entries.find(([, bake]) => bake)?.[1];
  // Both presets share one set of mesh UVs. An independently packed atlas falls
  // back to live light until the matching pair is rebuilt.
  return Object.fromEntries(entries.filter(([, bake]) => bake && bake.width === reference.width &&
    bake.height === reference.height && surfaces.every(({ id }) =>
      bake.charts[id].every((value, i) => value === reference.charts[id][i]))));
}

function mappedTriangles(mesh, inverse, bake, candidates) {
  const { width, height, charts } = bake;
  const source = mesh.geometry;
  const positions = source.attributes.position;
  const indices = source.index;
  const length = indices ? indices.count : positions.count;
  const fromMesh = inverse.clone().multiply(mesh.matrixWorld);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const mid = new T.Vector3(), normal = new T.Vector3(), edge = new T.Vector3();
  const triangle = [a, b, c];
  const mapped = new Map();

  for (let start = 0; start < length; start += 3) {
    for (let j = 0; j < 3; j++) {
      const index = indices ? indices.getX(start + j) : start + j;
      triangle[j].fromBufferAttribute(positions, index).applyMatrix4(fromMesh);
    }
    normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
    mid.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    const surface = candidates.find(surface => {
      if (!surface.matches(surface.toLocal ? surface.toLocal(mid) : mid,
        surface.normalToLocal ? surface.normalToLocal(normal) : normal)) return false;
      const uv = triangle.map(vertex => surface.uv(surface.toLocal ? surface.toLocal(vertex) : vertex));
      return surface.extent.every(([lo, hi], axis) =>
        Math.max(...uv.map(pair => pair[axis])) >= lo && Math.min(...uv.map(pair => pair[axis])) <= hi);
    });
    if (!surface) continue;

    const [x, y, w, h] = charts[surface.id];
    const corners = triangle.flatMap(vertex => {
      const uv = surface.uv(surface.toLocal ? surface.toLocal(vertex) : vertex).map((value, axis) => {
        const [lo, hi] = surface.extent[axis];
        return (value - lo) / (hi - lo);
      });
      // U runs along the passage on the jambs. The soffit and floor use V.
      return [...uv, uv[surface.normal[0] ? 0 : 1], surface.groups ? 2 : 1];
    });
    mapped.set(start, { corners, tile: [(x + 0.5) / width, (y + 0.5) / height, (w - 1) / width, (h - 1) / height] });
  }
  if (!mapped.size) return null;
  const coordinates = new Float32Array(length * 4);
  const tiles = new Float32Array(length * 4);
  for (const [start, { corners, tile }] of mapped) {
    coordinates.set(corners, start * 4);
    for (let corner = 0; corner < 3; corner++) tiles.set(tile, (start + corner) * 4);
  }
  const geometry = indices ? source.toNonIndexed() : source.clone();
  geometry.setAttribute('gateIrradianceUv', new T.Float32BufferAttribute(coordinates, 4));
  geometry.setAttribute('gateIrradianceTile', new T.Float32BufferAttribute(tiles, 4));
  return { geometry, count: mapped.size };
}

function lightmappedMaterial(original, lighting, ground) {
  const material = original.clone();
  material.customProgramCacheKey = () => original.customProgramCacheKey() + (ground ? '|hill-light' : '|stone-light');
  material.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, lighting);
    const varyings = 'varying vec4 vGateEnergy, vGateTile;\n';
    if (ground) {
      Object.assign(shader.uniforms, ground);
      shader.vertexShader = 'uniform mat4 groundToGate; uniform vec4 groundExtent, groundTile;\n' + varyings +
        shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec2 location = (groundToGate * modelMatrix * vec4(position, 1.)).xz;
          vGateEnergy = vec4((location - groundExtent.xy) / groundExtent.zw, 0., 3.);
          vGateTile = groundTile;
        `);
    } else {
      shader.vertexShader = 'attribute vec4 gateIrradianceUv, gateIrradianceTile;\n' + varyings +
        shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvGateEnergy = gateIrradianceUv; vGateTile = gateIrradianceTile;');
    }
    shader.fragmentShader = varyings + 'uniform sampler2D gateEnergyMap;\n' +
      'uniform float gateEnergyRange, useGateBake;\n' +
      shader.fragmentShader.replace('#include <lights_fragment_maps>', `
        #include <lights_fragment_maps>
        if (useGateBake > 0.5 && vGateEnergy.w > 0.5) {
          vec2 uv = vGateTile.xy + clamp(vGateEnergy.xy, 0., 1.) * vGateTile.zw;
          vec3 stored = texture2D(gateEnergyMap, uv).rgb;
          vec3 reflected = stored * stored * gateEnergyRange;
          float mouth = smoothstep(0., .17, vGateEnergy.z) *
            (1. - smoothstep(.82, 1., vGateEnergy.z));
          vec2 overflow = abs(vGateEnergy.xy - clamp(vGateEnergy.xy, 0., 1.));
          float edge = 1. - smoothstep(.005, .035, max(overflow.x, overflow.y));
          vec2 side = smoothstep(vec2(0.), vec2(.12), vGateEnergy.xy) *
            (1. - smoothstep(vec2(.88), vec2(1.), vGateEnergy.xy));
          // Retain a little more sky response on the recessed soffit and
          // inner reveals. Leave the floor, ward and outer voussoirs alone.
          float lining = 1. - smoothstep(.35, .8, abs((normal * mat3(viewMatrix)).y));
          float shadow = 1. - smoothstep(.09, .52, dot(reflected, vec3(.213,.715,.072)));
          float weight = .74 - .14 * shadow * (gl_FrontFacing ? lining : 1.);
          float zone = vGateEnergy.w < 1.5 ? weight * mouth * edge :
            (vGateEnergy.w < 2.5 ? .64 : .49) * side.x * side.y;
          irradiance = mix(irradiance, reflected, zone);
        }
      `);
  };
  return material;
}

export function installGateLight(scene, bakes) {
  const bake = Object.values(bakes)[0];
  const portal = scene.getObjectByName('Romanesque south gateway');
  const lighting = {
    gateEnergyMap: { value: bake?.texture }, gateEnergyRange: { value: bake?.range }, useGateBake: { value: 0 },
  };
  let triangles = 0;
  if (portal && bake) {
    scene.updateMatrixWorld(true);
    const inverse = portal.matrixWorld.clone().invert();
    const materials = new Map();
    const groups = new Map([[portal.name, gateLightSurfaces]]);
    for (const surface of wardLightSurfaces) {
      for (const name of surface.groups) {
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(surface);
      }
    }
    for (const [name, candidates] of groups) {
      scene.getObjectByName(name)?.traverse(mesh => {
        if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial) return;
        const mapping = mappedTriangles(mesh, inverse, bake, candidates);
        if (!mapping) return;
        if (!materials.has(mesh.material)) materials.set(mesh.material, lightmappedMaterial(mesh.material, lighting));
        mesh.material = materials.get(mesh.material);
        mesh.geometry = mapping.geometry;
        triangles += mapping.count;
      });
    }
    const ground = scene.getObjectByName('2022 LiDAR terrain with illustrative approach');
    if (ground) {
      const [x, y, w, h] = bake.charts[wardGround.id];
      const [[x0, x1], [z0, z1]] = wardGround.extent;
      ground.material = lightmappedMaterial(ground.material, lighting, {
        groundToGate: { value: inverse },
        groundExtent: { value: new T.Vector4(x0, z0, x1 - x0, z1 - z0) },
        groundTile: { value: new T.Vector4((x + 0.5) / bake.width, (y + 0.5) / bake.height,
          (w - 1) / bake.width, (h - 1) / bake.height) },
      });
    }
  }
  return {
    triangles,
    available: preset => Boolean(bakes[preset] && triangles > 0),
    enable: preset => {
      const selected = bakes[preset];
      lighting.useGateBake.value = selected && triangles > 0 ? 1 : 0;
      if (!selected) return;
      lighting.gateEnergyMap.value = selected.texture;
      lighting.gateEnergyRange.value = selected.range;
    },
  };
}
