import * as T from 'three';

export function gateMaterials(maps) {
  // Sample the rock and plaster at different scales. The meshes supply the
  // bedding seams, so the surface itself can show grain without baked joints.
  function stone(color, { relief = 0.38, contrast = 1, roughness = 0.88, vertexColors = false } = {}) {
    const material = new T.MeshStandardMaterial({
      color, roughness, vertexColors, map: maps.gateStone, normalMap: maps.gateNormal,
      normalScale: new T.Vector2(relief, relief),
    });
    material.customProgramCacheKey = () => 'newcastle-portal-grain';
    material.onBeforeCompile = shader => {
      shader.uniforms.poreMap = { value: maps.pores };
      shader.uniforms.mineralContrast = { value: contrast };
      shader.fragmentShader = 'uniform sampler2D poreMap; uniform float mineralContrast;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', `
          float grain = texture2D(map, vMapUv * 1.48).r;
          float veining = texture2D(map, vMapUv * vec2(.69, 1.66) + .23).r;
          float pores = texture2D(poreMap, vMapUv * 4.8).r;
          float mineral = .53 * grain + .36 * veining + .11 * pores;
          diffuseColor.rgb *= clamp(1. + mineralContrast * (mineral - .38), .54, 1.33);
        `).replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + (.46 - pores) * .24 + (.38 - grain) * .14, .59, 1.);
        `);
    };
    return material;
  }

  return {
    rubble: stone('#918a7e', { relief: 0.82, contrast: 1.63, vertexColors: true }),
    wardRubble: stone('#8b8579', { relief: 0.82, contrast: 1.58, vertexColors: true }),
    plinth: stone('#978d7f', { relief: 0.81, contrast: 1.58, roughness: 0.85, vertexColors: true }),
    ashlar: stone('#aea38f', { relief: 0.55, contrast: 1.61, vertexColors: true }),
    tympanum: stone('#b5a996', { relief: 0.51, contrast: 1.53, vertexColors: true }),
    mortar: stone('#736d62', { relief: 0.28, contrast: 0.64, roughness: 0.94 }),
    core: stone('#807e75', { relief: 0.9, contrast: 1.84, roughness: 0.94, vertexColors: true }),
    brokenStone: stone('#79766b', { relief: 0.9, contrast: 1.75, roughness: 0.92 }),
    coping: stone('#a89c88', { relief: 0.56, contrast: 1.46, roughness: 0.83, vertexColors: true }),
    pocket: stone('#887b68', { relief: 0.36, contrast: 1.03, roughness: 0.94 }),
    sutton: ['#aca18c', '#b2a591', '#9e927e', '#a69b86', '#b4a992'].map(color =>
      stone(color, { relief: 0.55, contrast: 1.57, roughness: 0.86 })),
    wardDressings: ['#968b7b', '#918677', '#a49785'].map(color =>
      stone(color, { relief: 0.51, contrast: 1.35 })),
    paving: ['#918675', '#a69a86', '#9d9481', '#a29582'].map(color =>
      stone(color, { relief: 0.62, contrast: 1.38, roughness: 0.79 })),
  };
}
