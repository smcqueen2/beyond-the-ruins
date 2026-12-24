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


export function bakedSiteMaterials(layers, ground, bake) {
  const materials = new Map();
  const gate = plan.gates.northeast;
  const [dx, dy] = northGateFrame(gate);
  const origin = new THREE.Vector2(gate.center[0], -gate.center[1]);
  const axis = new THREE.Vector2(dx, -dy);
  const field = bake.site?.field;
  const grid = bake.site?.probes;

  function prepare(mesh, terrain) {
    const gateChart = mesh.geometry.hasAttribute("gateLightUv");
    if (!gateChart && !field) return;
    const original = mesh.material;
    const baked = original.clone();
    const mode = terrain ? "field" : gateChart ? "gate" : "probe";
    baked.customProgramCacheKey = () => original.customProgramCacheKey() + "|coity-daylight-" + mode;
    baked.onBeforeCompile = (shader, renderer) => {
      original.onBeforeCompile(shader, renderer);
      Object.assign(shader.uniforms, {
        siteEnergy: { value: bake.texture },
        energyRange: { value: bake.limit },
        atlasSize: { value: new THREE.Vector2(bake.width, bake.height) },
        gateLightOrigin: { value: origin },
        gateLightAxis: { value: axis },
        gateHalfDepth: { value: gate.depth / 2 },
      });
      if (field && grid) {
        shader.uniforms.fieldRect = { value: new THREE.Vector4(...field.rect) };
        shader.uniforms.fieldBounds = { value: new THREE.Vector4(...field.bounds) };
        shader.uniforms.probeRect = { value: new THREE.Vector4(...grid.originPixels, grid.columns - 1, grid.rows - 1) };
        shader.uniforms.probeBounds = { value: new THREE.Vector4(...grid.start, grid.step[0] * (grid.columns - 1),
          grid.step[1] * (grid.rows - 1)) };
      }
      const declaration = `
        varying vec3 sitePosition;
        varying vec3 siteNormal;
        ${gateChart ? "varying vec2 gateAtlasUv;" : ""}
      `;
      shader.vertexShader = declaration + (gateChart ? "attribute vec2 gateLightUv;\n" : "") +
        shader.vertexShader.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          sitePosition = position;
          siteNormal = normal;
          ${gateChart ? "gateAtlasUv = gateLightUv;" : ""}
        `);
      shader.fragmentShader = declaration + `
        uniform sampler2D siteEnergy;
        uniform float energyRange, gateHalfDepth;
        uniform vec2 atlasSize, gateLightOrigin, gateLightAxis;
        uniform vec4 fieldRect, fieldBounds, probeRect, probeBounds;
        vec3 sampleDaylight(vec2 texel) {
          vec3 result = texture2D(siteEnergy,texel/atlasSize).rgb;
          return result * result * energyRange;
        }
        vec3 probe(vec2 st,float side,float level) {
          float band = (probeRect.w+1.0)*(side + 5.0*level);
          return sampleDaylight(probeRect.xy + st*probeRect.zw + vec2(0.,band));
        }
        vec3 facingLight(vec2 st,vec3 n,float level) {
          float xSide = n.x > 0. ? 0. : 1.;
          float zSide = n.z < 0. ? 2. : 3.;
          vec3 weight = vec3(abs(n.x),abs(n.z),max(.10,n.y));
          return (probe(st,xSide,level)*weight.x + probe(st,zSide,level)*weight.y +
            probe(st,4.,level)*weight.z)/(weight.x+weight.y+weight.z);
        }
      ` + shader.fragmentShader.replace("#include <lights_fragment_maps>", `
        #include <lights_fragment_maps>
        vec2 en = vec2(sitePosition.x,-sitePosition.z);
        ${gateChart ? `
          if (gateAtlasUv.x >= 0.0) {
            vec3 indirect = sampleDaylight(gateAtlasUv*atlasSize);
            float along = dot(sitePosition.xz-gateLightOrigin,gateLightAxis);
            float ward = smoothstep(-gateHalfDepth+.06,-gateHalfDepth+.92,along);
            float deck = 1.-smoothstep(gateHalfDepth+1.7,gateHalfDepth+3.1,along);
            // Adapt within the north-east vault. Preserve the chart at the
            // lips and keep the sunlit ward at the original exposure.
            float inside = 1.-smoothstep(.36,.98,abs(along)/gateHalfDepth);
            float shade = 1.-smoothstep(.12,.68,dot(indirect,vec3(.213,.715,.072)));
            float weight = .53 - .25*inside*shade;
            irradiance = mix(irradiance,indirect,weight*ward*deck);
          } else
        ` : ""}
        {
          ${field && terrain ? `
            vec2 st = (en-fieldBounds.xz)/(fieldBounds.yw-fieldBounds.xz);
            vec2 edge = min(st,1.-st);
            if(min(edge.x,edge.y) > .014) {
              float fade = smoothstep(.014,.045,min(edge.x,edge.y));
              vec3 indirect = sampleDaylight(fieldRect.xy+st*fieldRect.zw);
              irradiance = mix(irradiance,indirect,.37*fade);
            }
          ` : field ? `
            vec2 st = (en-probeBounds.xy)/probeBounds.zw;
            vec2 edge = min(st,1.-st);
            if(min(edge.x,edge.y) > 0.) {
              vec3 n = normalize(siteNormal);
              float above = smoothstep(3.0,9.0,sitePosition.y);
              vec3 indirect = mix(facingLight(st,n,0.),facingLight(st,n,1.),above);
              float fade = smoothstep(0.,.065,min(edge.x,edge.y));
              float up = smoothstep(-.8,-.15,n.y);
              irradiance = mix(irradiance,indirect,.29*fade*up);
            }
          ` : ""}
        }
      `);
    };
    materials.set(mesh, { original, baked });
  }

  for (const layer of layers.values()) {
    if (layer.userData.activity) continue;
    for (const mesh of layer.children) prepare(mesh, false);
  }
  if (field) prepare(ground, true);
  return materials;
}
