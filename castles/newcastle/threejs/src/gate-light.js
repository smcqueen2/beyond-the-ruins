import * as T from 'three';
import { gateLightSurfaces } from './gate-light-surfaces.js';

export async function readGateLight(manifest) {
  if (!manifest?.atlas) return null;
  const { width, height, range, charts } = manifest;
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0 ||
    !Number.isFinite(range) || range <= 0 || !gateLightSurfaces.every(({ id }) => {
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

function mappedTriangles(mesh, inverse, bake) {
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
    const surface = gateLightSurfaces.find(surface => {
      if (!surface.matches(mid, normal)) return false;
      const uv = triangle.map(surface.uv);
      return surface.extent.every(([lo, hi], axis) =>
        Math.max(...uv.map(pair => pair[axis])) >= lo && Math.min(...uv.map(pair => pair[axis])) <= hi);
    });
    if (!surface) continue;

    const [x, y, w, h] = charts[surface.id];
    const corners = triangle.flatMap(vertex => {
      const uv = surface.uv(vertex).map((value, axis) => {
        const [lo, hi] = surface.extent[axis];
        return (value - lo) / (hi - lo);
      });
      // U runs along the passage on the jambs. The soffit and floor use V.
      return [...uv, uv[surface.normal[0] ? 0 : 1], 1];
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

function lightmappedMaterial(original, bake, useBake) {
  const material = original.clone();
  material.customProgramCacheKey = () => original.customProgramCacheKey() + '|newcastle-gate-light';
  material.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, {
      gateEnergyMap: { value: bake.texture }, gateEnergyRange: { value: bake.range }, useGateBake: useBake,
    });
    const varyings = 'varying vec4 vGateEnergy, vGateTile;\n';
    shader.vertexShader = 'attribute vec4 gateIrradianceUv, gateIrradianceTile;\n' + varyings +
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvGateEnergy = gateIrradianceUv; vGateTile = gateIrradianceTile;');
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
          irradiance = mix(irradiance, reflected, .74 * mouth * edge);
        }
      `);
  };
  return material;
}

export function installGateLight(portal, bake) {
  const useBake = { value: 0 };
  let triangles = 0;
  if (portal && bake) {
    portal.updateWorldMatrix(true, true);
    const inverse = portal.matrixWorld.clone().invert();
    const materials = new Map();
    portal.traverse(mesh => {
      if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial) return;
      const mapping = mappedTriangles(mesh, inverse, bake);
      if (!mapping) return;
      if (!materials.has(mesh.material)) materials.set(mesh.material, lightmappedMaterial(mesh.material, bake, useBake));
      mesh.material = materials.get(mesh.material);
      mesh.geometry = mapping.geometry;
      triangles += mapping.count;
    });
  }
  return {
    triangles,
    enable: enabled => { useBake.value = enabled && triangles > 0 ? 1 : 0; },
  };
}
