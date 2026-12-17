import * as THREE from "three";
import plan from "./Layout.json";
import { northGateFrame } from "./north-east-gate.js";

export async function readGateLight(loader, bake) {
  if (!bake?.mappings || !bake.data) return null;
  try {
    const texture = await loader.loadAsync(bake.data);
    if (texture.image.width !== bake.width || texture.image.height !== bake.height) {
      texture.dispose();
      return null;
    }
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    return { ...bake, texture };
  } catch {
    return null;
  }
}

export function gateLightCoordinates(bake) {
  const expected = new Set(Object.keys(bake?.mappings ?? {}));
  let valid = true;
  return {
    ready: () => !!bake && valid && expected.size === 0,
    attach(group, source, geometry) {
      const id = source.userData.bakeSurface?.id;
      if (!bake || !id) return;
      const mapping = bake.mappings[id];
      if (!expected.delete(id) || !Array.isArray(mapping?.charts) || !mapping.charts.length ||
          geometry.index || mapping.count !== geometry.attributes.position.count) {
        valid = false;
        return;
      }
      const coordinates = new Float32Array(mapping.count * 2).fill(-1);
      for (const [start, chart] of mapping.charts) {
        if (!Number.isInteger(start) || start < 0 || start + 6 > mapping.count || chart.length !== 12 ||
            chart.some(value => !Number.isFinite(value) || value < 0 || value > 1)) {
          valid = false;
          return;
        }
        coordinates.set(chart, start * 2);
      }
      geometry.setAttribute("gateLightUv", new THREE.BufferAttribute(coordinates, 2));
    },
  };
}

export function bakedGateMaterials(layers, bake) {
  const materials = new Map();
  const gate = plan.gates.northeast;
  const [dx, dy] = northGateFrame(gate);
  const origin = new THREE.Vector2(gate.center[0], -gate.center[1]);
  const axis = new THREE.Vector2(dx, -dy);
  for (const layer of layers.values()) {
    for (const mesh of layer.children) {
      if (!mesh.geometry.hasAttribute("gateLightUv")) continue;
      const original = mesh.material;
      const baked = original.clone();
      baked.customProgramCacheKey = () => original.customProgramCacheKey() + "|gate-daylight";
      baked.onBeforeCompile = (shader, renderer) => {
        original.onBeforeCompile(shader, renderer);
        Object.assign(shader.uniforms, {
          gateIrradiance: { value: bake.texture },
          gateEnergyRange: { value: bake.limit },
          gateLightOrigin: { value: origin },
          gateLightAxis: { value: axis },
          gateHalfDepth: { value: gate.depth / 2 },
        });
        shader.vertexShader = "attribute vec2 gateLightUv; varying vec2 gateAtlasUv; varying vec2 gateLightPosition;\n" +
          shader.vertexShader.replace("#include <begin_vertex>",
            "#include <begin_vertex>\n gateAtlasUv = gateLightUv; gateLightPosition = position.xz;");
        shader.fragmentShader = `varying vec2 gateAtlasUv; varying vec2 gateLightPosition;
          uniform sampler2D gateIrradiance; uniform float gateEnergyRange, gateHalfDepth;
          uniform vec2 gateLightOrigin, gateLightAxis;
        ` + shader.fragmentShader.replace("#include <lights_fragment_maps>", `
          #include <lights_fragment_maps>
          if (gateAtlasUv.x >= 0.0) {
            vec3 sampleEnergy = texture2D(gateIrradiance, gateAtlasUv).rgb;
            sampleEnergy *= sampleEnergy * gateEnergyRange;
            float along = dot(gateLightPosition - gateLightOrigin, gateLightAxis);
            float ward = smoothstep(-gateHalfDepth + .06, -gateHalfDepth + .92, along);
            float deck = 1.0 - smoothstep(gateHalfDepth + 1.7, gateHalfDepth + 3.1, along);
            irradiance = mix(irradiance, sampleEnergy, 0.63 * ward * deck);
          }
        `);
      };
      materials.set(mesh, baked);
    }
  }
  return materials;
}
