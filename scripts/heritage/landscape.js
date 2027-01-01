import * as T from 'three'
import { contours } from './contours.mjs'

// Keep the relief registered to the actual ground triangles in the
// direct and reflected views. The flat extension has the same material
// but no local terrain data. A change of era only moves a uniform.
export function groundCover(base,grid,parts) {
  const {geometry,material} = base
  const field = contours(grid,parts,geometry.attributes.position.count)
  geometry.setAttribute('bankCover',new T.BufferAttribute(field,3,true))
  for (const {geometry:g} of base.children) {
    g.setAttribute('bankCover',new T.BufferAttribute(new Int8Array(3*g.attributes.position.count),3,true))
  }
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  const rebuilt = {value:0}
  material.customProgramCacheKey = ()=>key+'-contours'
  material.onBeforeCompile = function(shader,renderer) {
    before.call(this,shader,renderer)
    shader.uniforms.rebuilt = rebuilt
    shader.vertexShader = 'attribute vec3 bankCover; uniform float rebuilt; varying vec2 vBank;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vBank = vec2(bankCover.x,mix(bankCover.z,bankCover.y,rebuilt));
      `)
    shader.fragmentShader = '#define BANK_COVER\nvarying vec2 vBank;\n'+shader.fragmentShader
  }
  return (phase,progress = phase==='past' ? 1 : 0)=>{rebuilt.value = progress}
}

// Use the existing grass scan at the scale of individual leaves, small
// patches and broad sweeps of pasture. Use the same world-space projection
// where grass returns through an authored path, including at a turn.
export const pasture = /* glsl */ `
  vec2 swath = mat2(.84,-.54,.54,.84)*patchPos;
  // Warp the larger repeats along the existing swathes of heath.
  // Fade their fine stems before distant slopes reveal a diagonal grid.
  swath += vec2(13.*heath,8.*mottling);
  float mip = log2(max(.05,pixelSize)*98.);
  float longGrass = textureLod(turf,swath*vec2(.013,.008),max(4.,mip-3.)).r;
  float stem = textureLod(turf,patchPos*.089+swath*.019,max(3.,mip)).g;
  float growth = smoothstep(.19,.48,longGrass+.31*(stem-.23)+.068*(tuft-.5));
  vec3 coverTint = mix(vec3(.46,.74,.8),vec3(1.16,1.09,.98),growth);
  coverTint *= mix(.81,1.15,smoothstep(.13,.32,stem));
  coverTint = mix(coverTint,vec3(.83,.93,.89),smoothstep(.21,1.22,pixelSize));
  vec2 grassUv = patchPos/3.;
  vec3 green = texture2D(turf,grassUv).rgb;
  vec3 blades = texture2D(turf,grassUv.yx*vec2(-1.,1.)*1.61+.29).rgb;
  green = mix(green,blades,.76*smoothstep(.1,.86,sweep))*fieldTint*coverTint*vec3(.71,.72,.75);
  // Low light catches the dry ends of the sward. Break the smooth wash
  // at the scale of hand-sized clumps, fading to the hill colour in the
  // distance. Use the same variation at the frayed edges of paths.
  float stubble = .54*fine+.32*tuft+.14*grainNoise(patchPos*8.7);
  float closeCover = 1.-smoothstep(.12,.61,pixelSize);
  green *= mix(vec3(1.),mix(vec3(.56,.67,.73),vec3(1.38,1.19,.94),
    smoothstep(.2,.84,stubble)),closeCover);
`

// Bend the beds around the slope in world space. One geological motif
// would be misleading across 21 sites, so the palette, scale and coverage
// follow the actual slope, the rock scan and the site's own turf.
export const strata = /* glsl */ `
  // Avoid pulling lawn textures up an escarpment. Preserve the direction
  // of each face across the projection blend. Never use grass normals to
  // decide whether this is rock.
  vec3 bankNormal = normalize(vNormal) * mat3(viewMatrix);
  vec3 slope = abs(bankNormal);
  float breakup = .39*(sweep-.5)+.26*(tuft-.5)+.13*(fine-.5);
  float rockCover = smoothstep(.072,.395,1.-slope.y + breakup*min(1.,9.*(1.-slope.y)));
  float reach = grainNoise(worldPos.xz*.042+vec2(4.15,-2.98));
  float crest = worldPos.y+.063*worldPos.x-.148*worldPos.z
    +1.92*reach+.46*sweep+.125*tuft;
  vec2 yz = vec2(worldPos.z,crest), xy = vec2(worldPos.x,crest);
  float projection = smoothstep(.18,.86,slope.x);
  vec3 face = mix(texture2D(scarp,xy*.21).rgb,texture2D(scarp,yz*.21).rgb,projection);
  float grit = dot(face,vec3(.24,.62,.14));
  float tilt = .29*grit + .068*fine;
  float broad = crest*.62 + tilt + .55*grainNoise(vec2(.27*worldPos.y,.09*worldPos.z+.14*worldPos.x));
  float band = fract(broad);
  float joint = smoothstep(.66,.96,band)*(1.-smoothstep(.975,1.,band));
  float lip = 1.-smoothstep(.02,.24,band);
  float ridge = grainNoise(vec2(crest*2.45+tilt+1.04*sweep, .29*worldPos.x+.23*worldPos.z));
  float end = grainNoise(vec2(.63*(worldPos.x-worldPos.z)+.31*tuft,.28*crest));
  float depth = 1.-smoothstep(.03,.66,fwidth(broad));
  float fracture = smoothstep(.35,.74,end+.34*(grit-.32));
  float split = (1.-smoothstep(.006,.055,abs(end-.41)))*smoothstep(.28,.67,sweep);
  float exposed = smoothstep(.31,.68,.48*end+.34*sweep+.18*reach);
  fracture *= exposed;
  float shelf = depth * ((.49*joint-.34*lip)*fracture+.38*split+.45*(ridge-.5)*exposed);
  vec3 ledge = mix(vec3(grit),face,.17)*mix(vec3(.27,.34,.39),vec3(.69,.67,.61),reach);
  ledge *= (.25+.57*sweep+.35*tuft+.14*mottling) * (1.-shelf);
  // A broken shoulder of soil, flecked with the same chips as the rock.
  // Moss prefers fine, sheltered pockets and stops at the sheer faces.
  float pocket = .41*ridge+.28*tuft+.25*(1.-sweep)+.16*split+.18*joint*fracture;
  float moss = smoothstep(.32,.84,bankNormal.y)*smoothstep(.46,.69,pocket-.26*(grit-.3));
  float crumble = .39*(ridge-.5)+.23*(fine-.5)+.62*(grit-.3);
  float shoulder = 4.*rockCover*(1.-rockCover)*depth;
  rockCover = clamp(rockCover+shoulder*crumble,0.,1.);
  vec3 soil = vec3(.136,.088,.05)*(.37+1.43*grit+.49*tuft);
  ledge = mix(ledge,soil,.57*shoulder);
  vec3 carpet = vec3(.061,.081,.025)*(.41+1.29*grit+.64*fine);
  ledge = mix(ledge,carpet,.73*moss);
  #ifdef BANK_COVER
    // Exposed shoulders carry drier tips. The colder grass below a
    // bank follows the hollow even where the local slope runs flat.
    float contour = vBank.x*(.87+.54*tuft+.43*sweep);
    float straw = smoothstep(.015,.68,contour);
    float lush = smoothstep(.015,.64,-contour);
    layer.rgb *= mix(vec3(1.),vec3(1.48,1.05,.74),straw);
    layer.rgb *= mix(vec3(1.),vec3(.47,.82,.85),lush);
    // Break the sheltered edge into cool moss and flecks of earth
    // before the waterline pass. Leave open tracks and bare rock clear.
    float fringe = vBank.y*(.73+.37*tuft+.35*fine);
    float root = smoothstep(.045,.89,fringe);
    vec3 underWall = mix(carpet,soil,smoothstep(.27,.84,.64*fine+.36*tuft));
    vec3 verge = mix(layer.rgb*diffuseColor.rgb,underWall,.58);
    layer.rgb = mix(layer.rgb,.63*verge/max(diffuseColor.rgb,vec3(.01)),root);
  #endif
  float gritHeight = .052*ridge*exposed-.022*joint*fracture+.018*moss;
  layer.rgb = mix(layer.rgb,ledge/max(diffuseColor.rgb,vec3(.01)),rockCover);
`

// Derive the relief of the slope from the same height variations as the
// diffuse surface. Clamp the deflection along the skyline at grazing angles.
export const outcropNormal = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 along = -dFdx(vViewPosition), rise = -dFdy(vViewPosition);
  vec3 uFace = cross(rise,nonPerturbedNormal), vFace = cross(nonPerturbedNormal,along);
  float footprint = dot(along,uFace);
  // Fade the fine gradient after differentiation. The footprint already
  // contains fwidth and must stay outside the height derivatives.
  vec2 heights = vec2(grit,gritHeight), weights = vec2(.073,depth);
  vec3 relief = (dot(dFdx(heights),weights)*uFace+dot(dFdy(heights),weights)*vFace)
                *sign(footprint)/max(abs(footprint),1.e-7);
  vec3 weathered = normalize(nonPerturbedNormal - clamp(relief,vec3(-.43),vec3(.43)));
  normal = normalize(mix(normal,weathered,rockCover));
`
