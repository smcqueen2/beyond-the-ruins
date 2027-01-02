import * as T from 'three'
import { masonry } from './masonry.js'
import { pointing } from './rubble.js'
import { finishJoinery } from './carpentry.js'
import { strata, cutBank, outcropNormal, pasture } from './landscape.js'
import { tracks } from './tracks.mjs'
import { shoreField } from './shore.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { cover, envelope, skylight } from '../wards/daylight.js'
import { reflectionView } from '../wards/reflection-view.js'

// Keep a single draw per finish and phase, isolating any moving assembly.
export function batchParts(parts, assembly) {
  const batches = new Map()
  parts.updateMatrixWorld(true)
  for (const group of parts.children) {
    const phase = group.userData.phase
    const name = assembly?.(group) || ''
    for (const mesh of group.children) {
      const key = phase + name + mesh.material.uuid
      if (!batches.has(key)) batches.set(key, {phase, name, material:mesh.material, geometry:[]})
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
      batches.get(key).geometry.push(geometry.applyMatrix4(mesh.matrixWorld))
    }
  }
  const result = new T.Group()
  for (const {phase,name,material,geometry} of batches.values()) {
    const mesh = new T.Mesh(mergeGeometries(geometry), material)
    mesh.name = name
    mesh.userData.phase = phase
    result.add(mesh)
  }
  return result
}

// Build one sky-visibility field per era, so missing roofs let light into the ruins.
export function daylight(parts, mobile, animate = false) {
  const n = mobile ? 112 : 188, depth = 16
  const fields = {}
  for (const phase of ['past','present']) {
    const objects = parts.filter(o => o.userData.phase === phase || o.userData.phase === 'both')
      .filter(o => !['water','grass','earth','path','rock'].includes(o.material.name))
    if (!objects.length) return null
    const grid = envelope(objects,n)
    const {dx,dz,x0,z0,minY,maxY} = grid
    const map = new T.Data3DTexture(skylight(grid,depth),n,n,depth)
    map.format = T.RedFormat
    map.minFilter = map.magFilter = T.LinearFilter
    map.unpackAlignment = 1
    map.needsUpdate = true
    const span = new T.Vector3(n*dx,n*dz,(maxY-minY)*depth/(depth-1))
    const origin = new T.Vector3(x0,z0,minY-span.z/(2*depth))
    fields[phase] = {map,span,origin,grid}
  }
  const access = {value:null}, skySpan = {value:null}, skyOrigin = {value:null}
  // Each field has its own bounds. Cross-fade world-space samples, never
  // the raw voxels, as the roof opens and closes during a restoration.
  const otherMap = {value:null}, otherSpan = {value:null}, otherOrigin = {value:null}
  const skyBlend = {value:0}
  const opposite = phase => phase==='present' ? 'past' : 'present'
  const seen = new Set()
  function shade(material) {
    if (seen.has(material)) return
    seen.add(material)
    const previous = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-heritage-sky'
    material.onBeforeCompile = function(shader, renderer) {
      previous.call(this,shader,renderer)
      Object.assign(shader.uniforms,{access,skySpan,skyOrigin})
      if (animate) Object.assign(shader.uniforms,{otherMap,otherSpan,otherOrigin,skyBlend})
      shader.fragmentShader = `
        #define CASTLE_SKY
        uniform highp sampler3D access;
        uniform vec3 skySpan,skyOrigin;
        ${animate ? `
          uniform highp sampler3D otherMap;
          uniform vec3 otherSpan,otherOrigin;
          uniform float skyBlend;
        ` : ''}
      ` + shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        // Share one reading between weathering and indirect lighting.
        vec3 facade = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec3 offset = normalize(vNormal) * mat3(viewMatrix);
        vec3 cell = ((facade + offset * .82).xzy - skyOrigin)/skySpan;
        float edge = min(min(cell.x,cell.y),min(1.-cell.x,1.-cell.y));
        float shade = (1.-texture(access,cell).r) * smoothstep(0.,.03,edge);
        ${animate ? `
          if (skyBlend>0.) {
            vec3 across = ((facade + offset * .82).xzy - otherOrigin)/otherSpan;
            float border = min(min(across.x,across.y),min(1.-across.x,1.-across.y));
            float alternate = (1.-texture(otherMap,across).r) * smoothstep(0.,.03,border);
            shade = mix(shade,alternate,skyBlend);
          }
        ` : ''}
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse *= 1.-shade*vec3(.605,.65,.692);
        reflectedLight.indirectSpecular *= 1.-.46*shade;
      `)
    }
  }
  // Each phase has its own roof silhouette. Keep the exposure deterministic
  // for the same eye position and smooth across a doorway, even in free flight.
  function shelter(phase,eye) {
    const here = cover(fields[phase].grid,eye)
    if (!skyBlend.value) return here
    return T.MathUtils.lerp(here,cover(fields[opposite(phase)].grid,eye),skyBlend.value)
  }
  return {shade, shelter, era(phase,progress = phase==='past' ? 1 : 0) {
    if (animate) {
      const other = fields[opposite(phase)]
      otherMap.value = other.map
      otherSpan.value = other.span
      otherOrigin.value = other.origin
      skyBlend.value = phase==='past' ? 1-progress : progress
    }
    const {map,span,origin} = fields[phase]
    access.value = map
    skySpan.value = span
    skyOrigin.value = origin
  }}
}

// Use continuous world positions to break up repetition across aligned stretches of masonry.
// The local palettes describe the desired base colour, not a multiplier over a dark scan.
const means = {stone:0x877763, coursed:0x979797, slate:0x716f68, timber:0x74685d, grass:0x98845a,
  earth:0x483524, rock:0xc49d77, plaster:0x7d7258}
const variation = `
  float grainHash(vec2 p) {
    vec3 h = fract(vec3(p.xyx)*.1031);
    h += dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float grainNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(grainHash(i),grainHash(i+vec2(1.,0.)),f.x),
               mix(grainHash(i+vec2(0.,1.)),grainHash(i+1.),f.x),f.y);
  }
`

function adjust(colour, kind) {
  const colourScale = new T.Color(colour)
  const reference = new T.Color(means[kind])
  for (const c of ['r','g','b']) colourScale[c] *= .76/reference[c]
  return colourScale
}

function margin(shader,shore) {
  if (!shore) return
  Object.assign(shader.uniforms,shore)
  shader.fragmentShader = `
    uniform sampler2D coast;
    uniform vec2 coastPhase;
    uniform float coastWidth;
    float shoreAt(vec2 point) {
      vec2 uv = point/coastWidth + .5;
      vec2 edge = min(uv,1.-uv);
      return dot(texture2D(coast,uv).rg,coastPhase) * smoothstep(0.,.008,min(edge.x,edge.y));
    }
  ` + shader.fragmentShader
}

// The ground slopes beneath the walls. Sample the rendered triangle, never
// a fixed world height or a bilinear blend across the other side of a ditch.
// A single-channel 257² grid takes at most 259 KiB and needs no linear
// filtering support for floating point textures.
function contactMap({heights,size,step}) {
  const levels = new T.DataTexture(new Float32Array(heights),size,size,T.RedFormat,T.FloatType)
  levels.needsUpdate = true
  return {levels:{value:levels}, spacing:{value:step}}
}

function contact(shader, field) {
  Object.assign(shader.uniforms,field)
  shader.fragmentShader = `
    uniform highp sampler2D levels;
    uniform float spacing;
    float groundAt(vec2 point) {
      float last = float(textureSize(levels,0).x-1);
      vec2 uv = point/spacing + .5*last;
      if (min(uv.x,uv.y)<0. || max(uv.x,uv.y)>=last) return 0.;
      ivec2 cell = ivec2(uv);
      vec2 f = fract(uv);
      float b = texelFetch(levels,cell+ivec2(1,0),0).r;
      float c = texelFetch(levels,cell+ivec2(0,1),0).r;
      if (f.x+f.y < 1.) {
        float a = texelFetch(levels,cell,0).r;
        return (1.-f.x-f.y)*a + f.x*b + f.y*c;
      }
      float d = texelFetch(levels,cell+ivec2(1,1),0).r;
      return (f.x+f.y-1.)*d + (1.-f.y)*b + (1.-f.x)*c;
    }
  ` + shader.fragmentShader
}

function surface(name, colour, maps, ground, shore, field, ruin, fabric, paths, mobile) {
  const wall = name === 'stone' || name === 'coursed' || name==='facing'
  const followsGround = field && (wall || name === 'path')
  const kind = name === 'path' ? 'earth' : name === 'dressing' || name==='facing' ? 'rock' : name
  const map = maps[kind]
  const normalMap = maps[kind+'-n'] || null
  const colourScale = adjust(colour,kind)
  // r188's rough diffuse lobes retain colour in raking light. A dressed
  // return scatters less than a torn rubble core. Reuse the existing maps.
  const mineral = fabric && !mobile && (wall || name==='dressing' || name==='plaster')
  const params = {color:colourScale,map,normalMap,roughness:name==='slate' ? .63 : .93}
  const mat = mineral
    ? new T.MeshPhysicalMaterial({...params,diffuseRoughness:name==='stone' ? .61 : .39})
    : new T.MeshStandardMaterial(params)
  mat.name = name
  if (fabric && wall && name!=='facing') mat.userData.fabricColour = new T.Color(colour)
  if (name==='facing') mat.vertexColors = true
  mat.normalScale.setScalar(name === 'stone' ? 1.25 : name === 'coursed' ? 1.03 : .85)
  const trail = name === 'path' && fabric
  const terrain = kind === 'earth' || name === 'grass' || name === 'rock'
  mat.customProgramCacheKey = () => 'castle-' + name + (shore ? '-shore' : '') + (followsGround ? '-base' : '') +
    (fabric ? '-fabric' : '') + (trail && paths ? '-tracks' : '')
  mat.onBeforeCompile = shader => {
    if (followsGround) contact(shader,field)
    if (wall) {
      shader.uniforms.ruin = ruin
      shader.fragmentShader = 'uniform float ruin;\n' + shader.fragmentShader
    }
    if (name === 'path') {
      shader.uniforms.turf = {value:maps.grass}
      shader.uniforms.turfTint = {value:adjust(ground || '#879664','grass')}
      if (paths) {
        Object.assign(shader.uniforms,paths)
        shader.uniforms.ruin = ruin
        shader.fragmentShader = 'uniform sampler2D routes; uniform vec3 bounds; uniform float ruin;\n' + shader.fragmentShader
      }
      shader.vertexShader = 'attribute vec2 verge; varying vec2 vVerge;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvVerge = verge;')
      shader.fragmentShader = 'uniform sampler2D turf; uniform vec3 turfTint; varying vec2 vVerge;\n' + shader.fragmentShader
    }
    if (name === 'coursed') {
      shader.uniforms.grit = {value:maps.rock}
      shader.fragmentShader = 'uniform sampler2D grit;\n' + shader.fragmentShader
    }
    if (name === 'grass') {
      margin(shader,shore)
      shader.uniforms.scarp = {value:maps.rock}
      shader.fragmentShader = 'uniform sampler2D scarp;\n' + shader.fragmentShader
    }
    shader.fragmentShader = variation + shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 worldPos = cameraPosition - vViewPosition * mat3(viewMatrix);
      vec2 bed = vec2(worldPos.x + .53*worldPos.z,worldPos.y + .31*worldPos.z);
      vec4 layer = texture2D(map, ${trail ? 'worldPos.xz/3.' : 'vMapUv'});
      ${terrain ? `
        vec2 patchPos = worldPos.xz;
        float sweep = grainNoise(patchPos*.28);
        float pixelSize = length(fwidth(patchPos));
        float tuft = mix(grainNoise(patchPos*1.54),.5,smoothstep(.21,.92,pixelSize));
        float fine = mix(grainNoise(patchPos*4.64),.5,smoothstep(.065,.31,pixelSize));
        float mottling = .74*grainNoise(patchPos*.058) + .42*sweep + .18*tuft + .10*fine;
        vec4 crossLayer = texture2D(map, (${trail ? 'patchPos.yx/3.' : 'vMapUv.yx'}*vec2(-1.,1.))*1.61+.29);
        layer = mix(layer,crossLayer,smoothstep(.1,.86,sweep)*.76);
        float heath = grainNoise(patchPos*.027+vec2(5.1,-.4));
        vec3 fieldTint = mix(vec3(.36,.48,.55),vec3(1.28,1.19,1.03),mottling);
        fieldTint *= mix(vec3(.58,.76,.86),vec3(1.17,1.04,.82),smoothstep(.13,.88,heath+.35*(sweep-.5)));
        fieldTint = mix(fieldTint,vec3(.79,.86,.76),.41*smoothstep(.26,1.15,pixelSize));
        // The rock height must precede the screen-space fades in fieldTint.
        ${fabric && name === 'rock' ? cutBank : ''}
        layer.rgb *= fieldTint;
        ${name === 'path' ? `
          // The footprint is authored. Only the wear inside it is illustrative.
          float halfWidth = vVerge.y;
          float margin = halfWidth-abs(vVerge.x);
          ${fabric ? `
          ${pasture}
          float breakup = .32*(sweep-.5)+.38*(tuft-.5)+.42*(fine-.5);
          float coverage = margin/min(1.,halfWidth);
          ${paths ? `
            vec2 other = texture2D(routes,(patchPos-bounds.xy)/bounds.z).rg;
            coverage = max(coverage,mix(other.r,other.g,ruin));
          ` : ''}
          float wear = smoothstep(.06,.83,coverage+breakup);
          ` : `
          float breakup = .41*(sweep-.5)+.41*(tuft-.5)+.34*(fine-.5);
          float wear = smoothstep(.04,.79,margin/min(1.,halfWidth)+breakup);
          `}
          ${field ? `
            // Break up the last two centimetres where a sloping track
            // disappears into the soil. Preserve level and elevated paths.
            float gap = worldPos.y-groundAt(worldPos.xz);
            wear *= smoothstep(.001,.019,gap+.012*(tuft-.5)+.009*(fine-.5));
            ${fabric ? `
            // The cut ends and sides of adjacent low floor boxes must
            // not stand up from the path as little vertical strips.
            if (gap<.16 && abs((normalize(vNormal)*mat3(viewMatrix)).y)<.68) discard;
            ` : ''}
          ` : ''}
          ${fabric ? `
          if (wear<.04 || margin<.006) discard;
          float center = smoothstep(.5,.94,coverage);
          vec3 grass = green*turfTint/max(diffuseColor.rgb,vec3(.01));
          float worn = wear*(.5+.5*center);
          float sprouts = smoothstep(.22,.37,stem+.11*(tuft-.5));
          wear *= 1.-.61*(1.-worn)*sprouts;
          layer.rgb = mix(layer.rgb,vec3(.056,.037,.021),.25);
          layer.rgb *= vec3(.57,.51,.49) * (1.-.25*worn+.41*(fine-.5));
          ` : `
          if (wear<.21 || margin<.006) discard;
          float lane = abs(vVerge.x)/max(.01,halfWidth);
          float center = 1.-smoothstep(.1,.49,lane);
          vec3 blades = texture2D(turf,worldPos.xz/3.).rgb;
          vec3 grass = blades*turfTint*fieldTint/max(diffuseColor.rgb,vec3(.01));
          layer.rgb *= vec3(.51,.43,.4) * (1.-.24*center+.34*(fine-.5));
          `}
          layer.rgb = mix(grass,layer.rgb,wear);
        ` : ''}
        ${name === 'grass' ? `
          ${fabric ? pasture.replaceAll('turf','map') + '\n layer.rgb = green;' : ''}
          ${strata}
          ${shore ? `
            // Shingle and wet stone along the waterline. Leave dry slopes alone.
            float shoreWeight = shoreAt(patchPos);
            ${fabric ? `
            float wrack = .43*(sweep-.5)+.31*(tuft-.5)+.22*(fine-.5)+.28*(growth-.5);
            float shingle = smoothstep(.45,.81,shoreWeight+wrack)*smoothstep(.08,.29,shoreWeight);
            float soaked = smoothstep(.56,.93,shoreWeight+wrack*.37);
            vec3 stones = texture2D(scarp,patchPos*.5).rgb;
            stones = mix(vec3(dot(stones,vec3(.26,.62,.12))),stones,.52);
            stones *= mix(vec3(.45,.41,.36),vec3(.18,.2,.19),soaked);
            stones *= .53+.42*tuft+.31*fine+.14*mottling;
            // Wet rock keeps its orientation on the face of a cliff.
            layer.rgb *= mix(vec3(1.),vec3(.42,.49,.47),soaked*rockCover);
            layer.rgb = mix(layer.rgb,stones/max(diffuseColor.rgb,vec3(.01)),shingle*(1.-rockCover));
            ` : `
            float wrack = .31*(sweep-.5) + .29*(tuft-.5) + .16*(fine-.5);
            float shingle = smoothstep(.35,.7,shoreWeight+wrack)*smoothstep(.08,.29,shoreWeight);
            float soaked = smoothstep(.56,.93,shoreWeight+wrack*.37);
            vec3 stones = texture2D(scarp,patchPos*.5).rgb;
            stones = mix(vec3(dot(stones,vec3(.26,.62,.12))),stones,.52);
            stones *= mix(vec3(.45,.41,.36),vec3(.13,.16,.145),soaked);
            stones *= .53+.42*tuft+.31*fine+.14*mottling;
            layer.rgb = mix(layer.rgb,stones/max(diffuseColor.rgb,vec3(.01)),shingle);
            `}
          ` : ''}
        ` : ''}
      ` : `
        ${name === 'coursed' ? `
          // Vary the surface across repeats with the same pitted rock as the arch faces.
          vec3 grain = texture2D(grit,bed*.46).rgb;
          layer.rgb *= .61+1.09*dot(grain,vec3(.33,.53,.14));
        ` : ''}
        float wash = grainNoise(bed*vec2(.20,.11));
        float streak = grainNoise(bed*vec2(2.8,.25));
        float patchiness = grainNoise(bed*1.1);
        layer.rgb *= .58+.44*wash+.20*streak+.18*patchiness;
        ${wall ? `
          float baseHeight = ${field ? 'groundAt(worldPos.xz)' : '0.'};
          float above = worldPos.y-baseHeight;
          float flecks = grainNoise(bed*vec2(8.7,9.2));
          float height = above + .67*(patchiness-.46) + .39*(streak-.5) + .31*(flecks-.5);
          float damp = (1.-smoothstep(.05,1.38,height))*smoothstep(-.57,-.08,above);
          float trace = (1.-smoothstep(.10,.63,height)) * smoothstep(.1,.82,patchiness*.7+flecks*.56);
          float side = 1.-smoothstep(.55,.93,abs((normalize(vNormal)*mat3(viewMatrix)).y));
          // A room beneath a roof can meet soil at floor level too.
          // Keep contact subtle in shelter and omit growth in occupied phases.
          float openSky = 1.;
          #ifdef CASTLE_SKY
            openSky = smoothstep(.012,.26,1.-shade);
          #endif
          damp *= mix(.17,1.,openSky)*mix(.70,1.,ruin);
          trace *= openSky*ruin;
          layer.rgb *= mix(vec3(1.),vec3(.49,.53,.45),damp*side);
          layer.rgb *= mix(vec3(1.),vec3(.69,.84,.57),trace*side*smoothstep(-.31,0.,above));
        ` : ''}
      `}
      diffuseColor *= layer;
    `)
    if (wall || name==='dressing' || (fabric && name==='plaster')) masonry(shader,name,fabric)
    if (name === 'grass' || (fabric && name === 'rock')) shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_maps>',outcropNormal)
    if (name === 'timber' || name === 'slate') finishJoinery(shader,name,fabric)
  }
  return mat
}

// One reflection for the largest open reach of water. High cisterns and small pools
// keep their own sky reflection. Phones use sky only unless the environment
// provides a compact, cached projection. The light path never loads a mirror.
export function waterReflection(parts, meshes, mobile, projection) {
  const water = meshes.filter(m => m.material.name === 'water')
  if ((mobile && !projection) || !water.length) return
  const reaches = parts.filter(p => p.material === 'water')
    .sort((a,b) => b.size[0]*b.size[1] - a.size[0]*a.size[1])
  const mirror = new Reflector(new T.PlaneGeometry(),{textureWidth:640,textureHeight:448,multisample:0})
  mirror.rotation.x = -Math.PI/2
  const {textureMatrix,tDiffuse} = mirror.material.uniforms
  const reflection = {
    basinMap:tDiffuse, basinMatrix:textureMatrix, basinLevel:{value:0}, basinWeight:{value:0}
  }
  for (const mesh of water) mesh.material.userData.reflection = reflection
  // Batched vertices already contain the world elevation. Their mesh origins
  // are at zero. Clip actual water triangles, not a bay-sized bounding sphere.
  const visible = {}
  for (const phase of ['past','present']) {
    visible[phase] = reflectionView(water.filter(o =>
      o.userData.phase === phase || o.userData.phase === 'both'),0)
  }
  return (renderer,scene,camera,phase) => {
    reflection.basinWeight.value = 0
    const surface = reaches.find(p => !p.phase || p.phase === 'both' || p.phase === phase)
    if (!surface || !renderer.extensions.has('EXT_color_buffer_float')) return
    const shown = water.filter(obj => obj.visible)
    for (const mesh of shown) mesh.updateMatrixWorld()
    const level = surface.at[2] + surface.size[2] + (shown[0]?.position.y || 0)
    if (camera.position.y < level + .08) return
    camera.updateMatrixWorld()
    if (!visible[phase](camera)) return
    mirror.position.y = level
    mirror.updateMatrixWorld()
    const lens = projection ? projection(camera,mirror.getRenderTarget(),renderer.shadowMap.needsUpdate,phase,level) : camera
    if (!lens) {
      reflection.basinWeight.value = 1
      return
    }
    try {
      for (const mesh of shown) mesh.visible = false
      mirror.onBeforeRender(renderer,scene,lens)
      reflection.basinLevel.value = level
      reflection.basinWeight.value = 1
    } finally {
      for (const mesh of shown) mesh.visible = true
    }
  }
}

function water(colour, sky, shore, field, rock) {
  const mat = new T.MeshStandardMaterial({color:colour, roughness:.31, metalness:.03})
  mat.name = 'water'
  mat.onBeforeCompile = shader => {
    margin(shader,shore)
    if (shore && field) {
      contact(shader,field)
      shader.uniforms.riverbed = {value:rock}
      shader.fragmentShader = 'uniform sampler2D riverbed;\n' + shader.fragmentShader
    }
    if (mat.userData.reflection) {
      Object.assign(shader.uniforms,mat.userData.reflection)
      shader.fragmentShader = `
        uniform sampler2D basinMap;
        uniform mat4 basinMatrix;
        uniform float basinLevel, basinWeight;
      ` + shader.fragmentShader
    }
    shader.uniforms.castleSky = {value:sky}
    shader.fragmentShader = 'uniform sampler2D castleSky;\n' + variation + shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 point = cameraPosition - vViewPosition * mat3(viewMatrix);
        // Suppress wavelets smaller than the projected pixel. A larger swell
        // still breaks up the reflected silhouette at a distance.
        float stepAt = max(length(dFdx(point)),length(dFdy(point)));
        float detail = 1.-smoothstep(.034,.26,stepAt);
        float body = 1.-smoothstep(.23,2.2,stepAt);
        vec2 q = mat2(.91,.41,-.41,.91)*point.xz;
        q.y += 2.7*grainNoise(q*.082);
        ${mat.userData.ripples || `float chop = grainNoise(q*vec2(2.1,8.4))-.5;
        float ripple = .77+chop*detail+.38*body*(grainNoise(q*vec2(.78,2.46))-.5);
        float rim = .5+body*(grainNoise(q*vec2(.34,1.03))-.5);`}
        float reach = grainNoise((mat2(.75,.66,-.66,.75)*q)*vec2(.072,.22))-.5;
        vec3 n = normalize(vec3((rim-.5)*.06+.055*reach,1.,(ripple-.77)*.16+(rim-.5)*.059));
        ${mat.userData.wake || ''}
        normal = mat3(viewMatrix)*n;
        vec3 sight = normalize(point-cameraPosition);
        vec3 mirror = reflect(sight,n);
        vec2 st = vec2(.5+atan(mirror.z,mirror.x)*.15915494,.5+asin(clamp(mirror.y,-1.,1.))*.31831);
        vec3 reflectedSky = ${mat.userData.skySample || 'texture2D(castleSky,st).rgb'};
        ${mat.userData.reflection ? `
          vec4 reflected = basinMatrix * vec4(point.x,-point.z,0.,1.);
          vec2 sampleAt = reflected.xy/max(.001,reflected.w) + n.xz*.139;
          vec2 margin = min(sampleAt,1.-sampleAt);
          float mask = smoothstep(0.,.03,min(margin.x,margin.y)) *
                       (1.-smoothstep(.05,.3,abs(point.y-basinLevel)));
          reflectedSky = mix(reflectedSky,texture2D(basinMap,sampleAt).rgb,mask*basinWeight);
        ` : ''}
        float fresnel = pow(1.-clamp(-dot(sight,n),0.,1.),3.);
        diffuseColor.rgb *= .49+.16*rim+.23*reach;
      `).replace('#include <opaque_fragment>',`
        float poolShade = 0.;
        #ifdef CASTLE_SKY
          poolShade = shade;
        #endif
        // Avoid a solid white shape where a low sun catches many small
        // unresolved wavelets at once. Retain the real shadow boundary.
        vec3 glint = reflectedLight.directSpecular;
        outgoingLight -= glint - glint/(1.+glint*11.);
        float depthTint = .21+.5*fresnel;
        outgoingLight = mix(outgoingLight,reflectedSky*vec3(.88,.98,1.),
                            depthTint*(1.-.58*poolShade));
        outgoingLight *= 1.-.23*poolShade;
        ${shore ? `
          ${field ? `
          float cove = shoreAt(point.xz);
          // Use the actual depth over the terrain triangles. A steep
          // wall and a gently shelving beach need different widths.
          float depth = max(0.,point.y-groundAt(point.xz));
          float nearBank = smoothstep(.035,.49,cove);
          float shallow = nearBank*(1.-smoothstep(.13,1.52,depth));
          vec3 refracted = refract(sight,n,1./1.333);
          vec2 bedPoint = point.xz + min(depth,1.6)*refracted.xz/max(.55,-refracted.y);
          vec3 gravel = texture2D(riverbed,bedPoint*.5).rgb;
          vec3 bed = gravel*vec3(.18,.35,.42)*(.51+.37*rim+.46*ripple);
          outgoingLight = mix(outgoingLight,bed,shallow*.71*(1.-fresnel)*(1.-.8*poolShade));
          outgoingLight *= 1.-.25*shallow;
          float fringe = 1.-smoothstep(.03,.17+.07*rim,depth+.04*swell);
          float fleck = smoothstep(.11,.57,.7*swell+.43*chop*detail+reach*.65);
          outgoingLight += vec3(.17,.19,.18)*fringe*nearBank*fleck*body*(1.-.8*poolShade);
          ` : `
          float cove = shoreAt(point.xz);
          float shallow = smoothstep(.01,.87,cove+.11*(rim-.5));
          vec3 bed = vec3(.115,.151,.108)*(.51+.37*rim+.46*ripple);
          outgoingLight = mix(outgoingLight,bed,shallow*.57*(1.-fresnel));
          outgoingLight *= 1.-.32*smoothstep(.63,.96,cove);
          `}
        ` : ''}
        ${mat.userData.wake ? `
          outgoingLight *= 1.-.46*hullShade;
          outgoingLight += vec3(.29,.34,.32)*crest*(1.-.8*poolShade);
        ` : ''}
        #include <opaque_fragment>
      `)
  }
  return mat
}

// Only reflect the sky on authored glazing. The subtle variation is in
// the glass itself and implies no new openings, panes or lead patterns.
function glazing(colour,sky) {
  const mat = new T.MeshStandardMaterial({name:'glass',color:colour,roughness:.27})
  mat.customProgramCacheKey = () => 'castle-glass'
  mat.onBeforeCompile = shader => {
    shader.uniforms.glassSky = {value:sky}
    shader.fragmentShader = 'uniform sampler2D glassSky;\n'+variation+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec3 place = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec2 glass = vec2(place.x+.81*place.z,place.y);
        float ripple = grainNoise(glass*vec2(5.1,1.4))-.5;
        float clarity = 1.-smoothstep(.02,.12,length(fwidth(glass)));
        float flow = (grainNoise(glass*vec2(2.3,13.2)+.57*ripple)-.5)*clarity;
        roughnessFactor = .23+.16*abs(ripple)+.08*flow;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Sun glints and the reflected sky follow the same shallow waviness.
        vec3 rippleNormal = vec3(.058*ripple,.044*flow,.047*ripple+.016*flow);
        normal = normalize(normal+mat3(viewMatrix)*rippleNormal);
      `)
      .replace('#include <opaque_fragment>',`
        vec3 sight = normalize(place-cameraPosition);
        vec3 paneNormal = normal * mat3(viewMatrix);
        vec3 ray = reflect(sight,paneNormal);
        vec2 uvGlass = vec2(.5+atan(ray.z,ray.x)*.159155,.5+asin(clamp(ray.y,-1.,1.))*.31831);
        float open = 1.;
        #ifdef CASTLE_SKY
          open = smoothstep(.055,.74,1.-shade);
        #endif
        float tilt = pow(1.-abs(clamp(dot(paneNormal,sight),-1.,1.)),5.);
        float returnLight = (.08+.72*tilt)*smoothstep(-.07,.31,ray.y)*open;
        vec3 cloud = texture2D(glassSky,uvGlass).rgb;
        vec3 body = outgoingLight*vec3(.84+.21*ripple,.91+.18*ripple,.88+.2*ripple);
        outgoingLight = mix(body,cloud,returnLight);
        #include <opaque_fragment>
      `)
  }
  return mat
}

// Small changes in reflectance break up large sheets of metal. Work in
// metres across the assembled object and fade fine marks at a distance.
// The joints and raised rolls, where present, come from the model.
function metal(colour) {
  const mat = new T.MeshStandardMaterial({name:'metal',color:colour,metalness:.45,roughness:.8})
  mat.customProgramCacheKey = () => 'castle-metal'
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = variation + shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec3 place = cameraPosition - vViewPosition * mat3(viewMatrix);
      vec2 sheet = place.xz + place.y * vec2(.31,-.53);
      float footprint = length(fwidth(sheet));
      float wash = grainNoise(sheet * .82) - .5;
      float bloom = grainNoise(sheet * 4.6 + .38*wash) - .5;
      bloom *= 1. - smoothstep(.085,.28,footprint);
      float stain = grainNoise(sheet * 22.5 + bloom) - .5;
      stain *= 1. - smoothstep(.014,.056,footprint);
      float weather = .18*wash + .22*bloom + .16*stain;
      float oxide = smoothstep(-.12,.32,bloom+.36*wash+.41*stain);
      diffuseColor.rgb *= (1.+weather)*mix(vec3(1.),vec3(.89,.94,1.03),oxide);
      roughnessFactor = mix(.49,.86,oxide)-.17*weather;
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor = mix(.66,.18,oxide);
    `)
  }
  return mat
}

export async function castleFinish(parts,mobile,ground,grid,fabric = false) {
  const names = new Set(['sky','grass','rock'])
  for (const p of parts) {
    const name = p.material || (['roof','cone'].includes(p.type) ? 'slate' : 'stone')
    if (name in means) names.add(name)
    if (name === 'path') names.add('earth')
    if (['door','window'].includes(p.type)) {
      names.add('timber')
      names.add('stone')
    }
  }
  for (const name of ['grass','stone','coursed','earth','slate','timber']) if (names.has(name)) names.add(name+'-n')
  const base = document.body.hasAttribute('data-shared-surfaces') ? '../../assets/castle-surfaces/' : 'surfaces/'
  const maps = {}, loader = new T.TextureLoader()
  // Fetch the small CPU relief field alongside the textures. A missing
  // field leaves flat rubble faces and the rest of the finish intact.
  let joints
  if (fabric && names.has('stone')) names.add('pointing')
  await Promise.all([...names].map(async name => {
    if (name==='pointing') {
      const path = base+name+(mobile ? '-small' : '')+'.bin'
      const response = await fetch(path,{credentials:'omit',redirect:'error',mode:'same-origin'}).catch(()=>null)
      const bytes = response?.ok && await response.arrayBuffer().catch(()=>null)
      if (bytes?.byteLength===192*192) joints = pointing(new Uint8Array(bytes))
      return
    }
    const t = await loader.loadAsync(base+name+(mobile ? '-small' : '')+'.jpg')
    if (!name.endsWith('-n')) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = mobile ? 2 : 4
    maps[name] = t
  }))
  const sky = maps.sky
  // Equirectangular longitude jumps by one at the wrap. The implicit mip
  // choice there otherwise draws a pale line down an overcast sky.
  sky.minFilter = T.LinearFilter
  sky.anisotropy = 1
  sky.generateMipmaps = false
  sky.wrapT = T.ClampToEdgeWrapping
  const ruin = {value:0}
  const groundLevels = grid && contactMap(grid)
  const route = fabric && tracks(parts,mobile)
  let paths
  if (route) {
    const {field,n,x0,y0,width} = route
    const map = new T.DataTexture(field,n,n,T.RGFormat)
    map.minFilter = map.magFilter = T.LinearFilter
    map.needsUpdate = true
    paths = {routes:{value:map},bounds:{value:new T.Vector3(x0,-y0,width)}}
  }
  const field = grid && shoreField(grid,parts)
  let shore
  if (field) {
    const coast = new T.DataTexture(field,grid.size,grid.size,T.RGFormat)
    coast.minFilter = coast.magFilter = T.LinearFilter
    coast.needsUpdate = true
    shore = {coast:{value:coast},coastPhase:{value:new T.Vector2(1,0)},
      coastWidth:{value:grid.step*grid.size}}
  }
  return {sky, joints, era(phase,progress = phase==='past' ? 1 : 0,tide = progress) {
    ruin.value = 1-progress
    shore?.coastPhase.value.set(tide,1-tide)
  }, make(name,colour) {
    if (name === 'metal') return metal(colour)
    if (name === 'glass') return glazing(colour,sky)
    if (name === 'water') return water(colour,sky,shore,fabric && groundLevels,maps.rock)
    if (maps[name] || name === 'path' || name === 'dressing' || name === 'facing') return surface(name,colour,maps,ground,shore,groundLevels,ruin,fabric,paths,mobile)
  }}
}
