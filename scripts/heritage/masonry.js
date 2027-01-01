// The tower unwrap closes after an integer number of repeats. Offset U by
// continuous world-space fields only. Scaling U or keying noise by the local
// texture coordinate would leave a vertical join through the last facet.
const fields = /* glsl */ `
  vec3 blockAxis = normalize(vNormal) * mat3(viewMatrix);
  float pavingFace = smoothstep(.57,.94,abs(blockAxis.y));
  float stoneFootprint = max(length(dFdx(worldPos)),length(dFdy(worldPos)));
  float nearStone = 1.-smoothstep(.023,.109,stoneFootprint);

  // Crossing fields stay legible when one projects along the face. Turn
  // the weathering into plan on horizontal copings and broken wall tops.
  vec2 run = mat2(.80,-.60,.60,.80)*worldPos.xz;
  vec2 cut = mix(vec2(worldPos.y),run.yx,pavingFace);
  float shelf = grainNoise(vec2(.094*run.x+.026*run.y,.12*cut.x+.037*run.y));
  float span = grainNoise(vec2(.17*run.y-.036*run.x,.22*cut.y-.057*run.x));
`

// Rubble has a three metre repeat, worked courses six. Keep both samples
// on the same bed for coursed walls. Changes of stone win over pale pointing
// at the edge of a patch. Use that exact blend again in the normal map.
function courses(rubble) {
  return fields + /* glsl */ `
    vec2 courseShift = vec2(shelf-.5,span-.5)*${rubble ? 'vec2(.145,.041)' : 'vec2(.071,.008)'};
    vec2 bedA = vMapUv+courseShift;
    vec2 bedB = vMapUv+vec2(.43,${rubble ? '.29' : '0.'})+courseShift*vec2(-.81,1.);
    vec4 blockA = texture2D(map,bedA);
    vec4 blockB = texture2D(map,bedB);
    float edgeSoftness = mix(.16,.060,nearStone);
    float joinBias = ${rubble ? '1.15*(blockA.g-blockB.g)' : '.64*(blockB.g-blockA.g)'};
    float relay = smoothstep(-edgeSoftness,edgeSoftness,
      shelf+.6*span-.8 + nearStone*joinBias);
    vec4 layer = mix(blockA,blockB,relay);
    // The scan has pale mortar and the generated coursing has dark joints.
    // Leave the existing stone-to-stone colour differences in those maps.
    ${rubble ? `
      float joint = smoothstep(.193,.295,layer.g);
      float ore = clamp(16.*(layer.r-.62*layer.g-layer.b),-.58,.58);
      layer.rgb *= mix(1.10,.74,joint);
    ` : `
      float joint = 1.-smoothstep(.12,.255,layer.g);
      float ore = clamp(6.4*(layer.r-layer.b),-.42,.42);
      layer.rgb *= mix(1.015,.87,joint);
    `}
    layer.rgb *= 1.+vec3(.34,.145,-.14)*ore*(1.-joint);
  `
}

const normals = /* glsl */ `
  #ifdef USE_NORMALMAP_TANGENTSPACE
    vec3 rockNormal = mix(texture2D(normalMap,bedA).xyz,
                          texture2D(normalMap,bedB).xyz,relay)*2.-1.;
    // Let the steep sides of a joint exclude more sky than a shallow lip.
    // Shade the turn only. Across the centre, preserve the pale pointing
    // in the rubble scan and the darker beds in the generated courses.
    float shoulder = 4.*joint*(1.-joint);
    float steep = smoothstep(.025,.24,1.-rockNormal.z);
    float recess = nearStone*stoneRelief*shoulder*(.14+.29*steep);
    rockNormal.xy *= 1.+.24*nearStone*shoulder;
    rockNormal.xy *= normalScale*mix(.70,1.08,nearStone)*stoneRelief;
    normal = normalize(tbn * rockNormal);
    // Even on the shady side, a downward-facing lip receives less sky.
    float lip = dot(normal-nonPerturbedNormal,viewMatrix[1].xyz);
    diffuseColor.rgb *= (1.-recess)*(1.+nearStone*clamp(.54*lip,-.24,.12));
  #endif
`

const rainfall = /* glsl */ `
  // Let runoff mark the ruined phase more strongly. Scale dampness by the
  // existing phase-specific sky visibility so sheltered rooms stay dry.
  float channel = grainNoise(vec2(2.46*run.y+.36*patchiness,.29*cut.y));
  float drainage = smoothstep(.50,.84,.55*streak+.51*channel+.12*(span-.5));
  float runOff = drainage*openSky*side*mix(.56,1.,ruin);
  float wet = max(runOff,.52*damp*side);
  float sunBleach = smoothstep(.21,.79,.54*shelf+.33*patchiness+.13*wash);
  layer.rgb *= mix(vec3(.78,.85,.92),vec3(1.22,1.14,1.08),sunBleach);
  layer.rgb *= mix(vec3(1.),vec3(.58,.64,.67),runOff);
  layer.rgb *= 1.+vec3(.086,.10,.12)*sunBleach*(1.-channel)*joint;
`

// Small jambs, arch stones and individual rubble fragments have the rock
// scan but no normal map. Derive a shallow surface gradient from the same
// flecks of stone as the colour. Suppress unresolved detail at grazing views.
const dressing = fields + /* glsl */ `
  vec4 layer = texture2D(map,vMapUv);
  vec3 tooling = texture2D(map,vec2(vMapUv.y,-vMapUv.x)*2.74+.34).rgb;
  float pitting = smoothstep(.18,.46,.58*layer.g+.42*tooling.g);
  float quarry = .48*shelf+.52*span;
  layer.rgb *= .85+.34*quarry + nearStone*(.41*(pitting-.5)+.23*(tooling.g-.34));
`

const relief = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 acrossFace = -dFdx(vViewPosition);
  vec3 upFace = -dFdy(vViewPosition);
  vec3 u = cross(upFace,normal), v = cross(normal,acrossFace);
  float area = dot(acrossFace,u);
  vec3 slope = (dFdx(pitting)*u + dFdy(pitting)*v)*sign(area)/max(abs(area),1.e-8);
  vec3 detail = nearStone*stoneRelief*clamp(.0036*slope,vec3(-.26),vec3(.26));
  normal = normalize(normal-detail);
  diffuseColor.rgb *= 1.+clamp(dot(normal-nonPerturbedNormal,viewMatrix[1].xyz)*.32,-.12,.09);
`

// The tinted rock scan has a warm cast and flecks of blue. Keep its fine
// pits in the normals, but let the authored stone carry the colour of the
// block. The three scales tie a cut return back to the longer wall.
const cutGrain = /* glsl */ `
  vec3 quarryMean = vec3(.552,.337,.184);
  vec3 mineral = layer.rgb / quarryMean;
  float luminance = dot(mineral,vec3(.26,.61,.13));
  float toolingLight = clamp(tooling.g/.337-.98,-.61,.61);
  vec3 flecked = mix(vec3(luminance),min(mineral,vec3(1.65)),.25);
  layer.rgb = quarryMean*(mix(vec3(1.),flecked,.47)+.13*toolingLight*nearStone);
`

// Tie long runs together with patches of exposed mineral and traces of
// growth in open, damp joints. The same model in use has no such growth.
const patina = /* glsl */ `
  float exposure = openSky * smoothstep(.10,.77,.41*span+.36*streak+.23*patchiness);
  float deposits = smoothstep(.40,.83,.55*wash+.34*span+.21*flecks);
  // Let growth collect on upward ledges, in pointing and along the toe.
  // A soffit can share the UVs of a coping but cannot hold rain like one.
  float ledge = smoothstep(.36,.92,blockAxis.y);
  float stipple = nearStone*(grainNoise(23.*vec2(run.x,cut.x)+4.*run.y)-.5);
  float colony = .48*patchiness+.27*flecks+.25*channel+.29*stipple;
  float moisture = max(ledge,.58*damp*side+.65*wet);
  float moss = ruin*exposure*min(1.,moisture)*smoothstep(.43,.76,colony+.22*joint);
  layer.rgb *= mix(vec3(.83,.87,.92),vec3(1.18,1.13,1.07),deposits);
  layer.rgb *= mix(vec3(1.),vec3(.26,.53,.21)*(1.+.51*stipple),moss);
  stoneRelief *= 1.-.31*moss;
  // Retain the colour break across ashlar bands at a distance without
  // turning the pointing into bright stripes in low, grazing light.
  layer.rgb *= 1.+.16*(1.-nearStone)*(deposits-.5)+.16*runOff;
`

// Preserve the authored palette. Only the palest reconstruction stone
// (e.g. Conwy's pale wash) veils the scan. Let the substrate show through
// where water drains. The cut faces already carry their pigment per vertex.
function wash(name) {
  const facing = name==='facing'
  const mean = facing ? 'quarryMean' : 'vec3(.2423,.1845,.1248)'
  return /* glsl */ `
    float pigment = ${facing ? 'vColor.g' : 'diffuse.g*.1845/.76'};
    float coat = smoothstep(.55,.79,pigment)*(1.-ruin)*(.81-.38*wet-.14*joint);
    vec3 chalk = ${mean}*(.84+.17*wash+.08*patchiness+.08*stipple);
    layer.rgb = mix(layer.rgb,chalk,coat);
    stoneRelief *= 1.-.57*coat;
  `
}

// Plaster has no normal texture. Use its own scanned aggregate and the
// same view-space gradient as worked stone, at a shallower depth.
const plaster = fields + /* glsl */ `
  vec4 layer = texture2D(map,vMapUv);
  float pitting = smoothstep(.064,.30,layer.g);
  float stoneRelief = .35;
`

export function masonry(shader,name,fabric = false) {
  if (name==='plaster') {
    shader.fragmentShader = shader.fragmentShader
      .replace('vec4 layer = texture2D(map, vMapUv);',plaster)
      .replace('#include <normal_fragment_maps>',relief)
    return
  }
  const cutStone = name === 'dressing' || name==='facing'
  const cut = dressing + (fabric ? cutGrain : '') + (name==='facing' ? ' float joint=0.;' : '')
  const wall = name!=='dressing'
  const weather = wall ? rainfall + (fabric ? patina : '') : ''
  const coating = fabric && (name==='stone' || name==='facing') ? wash(name) : ''
  shader.fragmentShader = shader.fragmentShader
    .replace('vec4 layer = texture2D(map, vMapUv);',cutStone ? cut : courses(name === 'stone'))
    .replace('diffuseColor *= layer;', 'float stoneRelief = 1.;\n'+weather+coating+'\n diffuseColor *= layer;')
    .replace('#include <normal_fragment_maps>',cutStone ? relief : normals)
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor -= ${cutStone ? '.16*pitting*nearStone' : '.054*(1.-joint)'};
      ${wall ? 'roughnessFactor -= wet*(.29-.13*joint);' : ''}
      ${fabric && wall ? 'roughnessFactor = mix(roughnessFactor,.97,moss);' : ''}
      ${coating ? 'roughnessFactor = mix(roughnessFactor,.94,coat);' : ''}
    `)
  if (fabric && wall) shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      #ifdef USE_DIFFUSE_ROUGHNESS
        material.diffuseRoughness *= 1.-.63*wet*(1.-moss);
      #endif
    `)
}
