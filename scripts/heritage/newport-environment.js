import * as T from 'three'
import { restoration } from './restoration.js'
import { skyLight, mirrorView, reflectedSky } from './atmosphere.js'
import { lights, skyColor, groundColor } from '../../castles/ogmore/threejs/src/rig.json'
import { steelLight } from '../../castles/ogmore/threejs/src/resident-materials.js'
import { heightAt } from './banks.js'
import {onBoat,drift,bearing,approach,dockTravel} from './newport/river.mjs'
import {cityGround} from './newport/city-ground.js'

// The tidal range comes from Newport's two authored water surfaces.
// Run short waves and longer swells at different speeds. Keep the
// silhouette and the reflection locked to the actual moving surface.
const ripples = /* glsl */ `
  float chop = grainNoise(q*vec2(2.1,8.4)+riverSeconds*vec2(.23,1.53))-.5;
  float swell = grainNoise(q*vec2(.78,2.46)+riverSeconds*vec2(-.13,.85))-.5;
  float ripple = .77+chop*detail+.43*body*swell;
  float rim = .5+body*(grainNoise(q*vec2(.34,1.03)+riverSeconds*vec2(.07,.43))-.5);
`

// A contact shadow follows the tapered hull even at rest. Two low
// diverging waves start at the moving shoulders and reverse on casting
// off. Distort the actual reflected scene, without another water pass.
const wake = /* glsl */ `
  vec2 axis = vec2(${-drift[0]/dockTravel},${-drift[1]/dockTravel});
  vec2 lateral = vec2(-axis.y,axis.x);
  float along = dot(point.xz,axis)-skiff.x;
  float across = dot(point.xz,lateral);
  float hullShade = 0., crest = 0.;
  if (skiff.z>0. && abs(along)<10. && abs(across)<4.) {
    float section = abs(across)+.49*max(0.,abs(along)-2.1);
    hullShade = skiff.z*(1.-smoothstep(.55,1.04,section))*(1.-smoothstep(3.1,3.7,abs(along)));
    float course = sign(skiff.y);
    float run = 2.8-course*along;
    float offset = abs(across)-(.37+.235*run);
    float strength = skiff.z*smoothstep(.1,3.6,abs(skiff.y))*smoothstep(-.45,1.,run)
                   * (1.-smoothstep(4.,12.,run))*(1.-smoothstep(.1,.62,abs(offset)))
                   * (1.-smoothstep(.08,.36,stepAt));
    float wave = offset*14.+chop*.8;
    n.xz += strength*.145*sin(wave)*(sign(across)*lateral+.235*course*axis);
    n = normalize(n);
    crest = strength*smoothstep(.33,.99,cos(wave))*(.56+chop);
  }
`

// Keep the landmark red stone. Cooler silt, a dark wicking margin at
// high water and patchy growth on exposed rubble break up the courses.
const weather = /* glsl */ `
  float flood = tideMark + .19*(patchiness-.5)+.26*(streak-.5);
  float wetBand = (1.-smoothstep(flood-.17,flood+.42,worldPos.y))*side;
  float ochre = grainNoise(run*.46 + vec2(.68*cut.x,.41*cut.y));
  float salt = smoothstep(.55,.82,.63*ochre+.31*patchiness+.14*streak);
  float washout = smoothstep(.02,.62,worldPos.y-flood) * openSky;
  float growth = smoothstep(.38,.73,.29*ochre+.32*patchiness+.44*flecks);
  float moss = growth*openSky*ruin*(.58*pavingFace+.48*(1.-smoothstep(.25,1.21,above)));
  // Keep the irregular drainage pattern in open shade, but soften
  // the darkest bands on the stretches between the three towers.
  diffuseColor.rgb *= 1. + .33*runOff;
  float clay = dot(diffuseColor.rgb,vec3(.21,.72,.07));
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(clay),.2);
  diffuseColor.rgb *= mix(vec3(1.),vec3(.83,.87,.97),openSky);
  diffuseColor.rgb *= mix(vec3(1.),vec3(.29,.41,.43),wetBand);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.35,.31,.24),salt*washout*(.1+.27*ruin));
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.061,.079,.029),moss);
  roughnessFactor -= .23*wetBand;
`

// The actual grade and the two authored tides bound the wet bank.
// Do not repeat the tide mark on the flat yard or on distant hills.
const bank = /* glsl */ `
  float alluvium = (1.-smoothstep(tideMark-.18,tideMark+.77,
    worldPos.y+.39*(sweep-.5)+.27*(tuft-.5)+.14*(fine-.5)));
  float dampBank = alluvium*smoothstep(.035,.49,shoreWeight);
  diffuseColor.rgb *= mix(vec3(1.),vec3(.34,.48,.53),dampBank);
  roughnessFactor -= .22*dampBank;
`

function dress(material, time, uniforms, high) {
  const water = material.name==='water'
  const wall = material.name==='stone' || material.name==='coursed'
  const land = material.name==='grass'
  if (!water && !wall && !land) return
  if (water) {
    material.userData.ripples = ripples
    material.userData.wake = wake
    material.userData.skySample = 'cloudReflection(mirror,castleSky)'
  }
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+'-usk'
  material.onBeforeCompile = function(shader,renderer) {
    before.call(this,shader,renderer)
    if (water) {
      Object.assign(shader.uniforms,uniforms,{riverSeconds:time})
      shader.fragmentShader = 'uniform vec3 skiff;\n' + reflectedSky + shader.fragmentShader
    } else {
      shader.uniforms.tideMark = {value:high}
      shader.fragmentShader = 'uniform float tideMark;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(land ? bank : weather))
    }
  }
}

function restoreTide(meshes,low,high,skiff) {
  const reveal = restoration(meshes)
  const water = meshes.filter(m=>m.material.name==='water' && m.userData.phase!=='both')
  const hull = meshes.filter(m=>m.name==='skiff')
  return (phase,t = phase==='past' ? 1 : 0,{waterLevel=1,berth=0,hullSpeed=0}={}) => {
    const {y,base} = reveal(phase,t)
    // Reach high water before the boat appears. The two levels represent
    // different tides, not an inferred change across the centuries.
    const tide = waterLevel*T.MathUtils.smoothstep(y,base,high-.3)
    const level = T.MathUtils.lerp(low,high,tide)
    // The low hull clears the reveal plane well before the roof.
    const visible = hull.length && t>0 ? T.MathUtils.smoothstep(y,level-.1,level+.25) : 0
    skiff.set(approach-dockTravel*berth,hullSpeed,visible)
    for (const mesh of hull) mesh.position.set(drift[0]*berth,level-high,drift[1]*berth)
    for (const mesh of water) {
      mesh.position.y = level-(mesh.userData.phase==='past' ? high : low)
    }
    return tide
  }
}

export function newportEnvironment({scene,light:sun,ambient,center,radius,finish,parts,meshes,base,grid,mobile,landscape}) {
  const levels = parts.filter(p=>p.material==='water').map(p=>p.at[2]+p.size[2])
  const low = Math.min(...levels), high = Math.max(...levels)
  const sky = finish && skyLight(scene,finish.sky,[82,3])
  const time = finish ? {value:0} : undefined
  const skiff = new T.Vector3()
  if (finish) {
    const surfaces = new Set([base.material,...meshes.map(m=>m.material)])
    const uniforms = {...sky.uniforms,skiff:{value:skiff}}
    for (const material of surfaces) dress(material,time,uniforms,high)
    base.material.color.multiply(new T.Color(.68,.71,.76))
    margin(landscape,(x,y)=>heightAt(grid,x,y),low,high,mobile)
  }
  ambient.color.setHex(skyColor)
  ambient.groundColor.setHex(groundColor)
  function light(index) {
    const [,[east,north,up],colour,power,fill] = lights[index]
    // Give the east-facing range raking morning light across the
    // recessed arches. These are lighting studies, not a solar survey.
    const direction = index===1 ? new T.Vector3(.84,.76,.41) : new T.Vector3(east,up,-north)
    direction.normalize()
    steelLight.value = index
    sun.color.setHex(colour)
    sun.intensity = power*.9
    sun.position.copy(center).addScaledVector(direction,3*radius)
    ambient.intensity = fill*1.05
    sky?.align(index,direction)
    if (sky && index===1) {
      sky.uniforms.tint.value.setHex(0xfff9ed)
      sky.uniforms.gain.value = 1.57
    }
  }
  light(1)
  const rebuild = restoreTide(meshes,low,high,skiff)
  const {addCity,terrainHeight,reveal} = cityGround(scene,landscape,base,grid,meshes,high,finish)
  if (finish) {
    const bank = new T.Group()
    margin(bank,(x,y)=>terrainHeight({x,z:-y}),low,high,mobile)
    addCity(bank)
  }
  return {light,time,sky,addCity,terrainHeight,mirror:mirrorView(mobile,time),
    restore(phase,t = phase==='past' ? 1 : 0,controls) {
      reveal(t)
      return rebuild(phase,t,controls)
    }
  }
}

newportEnvironment.assembly = ({position:{x,y,z},children}) =>
  onBoat(x,-z,y,children[0]?.material.name) ? 'skiff' : ''

// Concentrate smaller sprays amongst the boughs rather than enlarging
// the stand. Root positions and the sightline exclusions remain fixed.
newportEnvironment.woodland = (leaves,logs,roots,cards) => {
  const m = new T.Matrix4(), tint = new T.Color()
  for (let i=0;i<leaves.count;i++) {
    const [, ,z,h] = roots[Math.floor(i/cards)]
    leaves.getMatrixAt(i,m)
    leaves.getColorAt(i,tint)
    const lift = (m.elements[13]-z)/h
    const span = i%cards<4 ? .91 : .47+.26*Math.sin(i*1.34)**2
    const light = .6+.73*(lift-.53)/.29
    m.scale(new T.Vector3(span,span*(.83+.17*Math.sin(i*1.62)),span))
    leaves.setMatrixAt(i,m)
    leaves.setColorAt(i,tint.multiplyScalar(light))
  }
  leaves.material.alphaTest = .41
  logs.material.color.multiplyScalar(.7)
}

// A sparse silt and shingle fringe on the two exposed banks either side
// of the dock. Work in the generator's across-river/upstream frame. Sample
// the actual triangles and keep the projected towers and channel clear.
function margin(scene,surface,low,high,mobile) {
  const c = Math.cos(bearing*Math.PI/180), s = Math.sin(bearing*Math.PI/180)
  let seed = 52891
  const rand = () => ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const tint = new T.Color(), obj = new T.Object3D()
  const stones = new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshLambertMaterial({flatShading:true}),mobile ? 940 : 2400)
  const blades = [], colours = []
  let count = 0
  for (let i=0;i<stones.count;i++) {
    const along = (6.7+rand()*16.5)*(rand()<.5 ? 1 : -1)
    const across = 1.38+rand()*4.94
    const x = across*c-along*s, y = along*c+across*s
    const z = surface(x,y)
    if (!(z>low-.12 && z<-.1)) continue
    const group = .5+.24*Math.sin(along*1.26)+.26*Math.cos(along*2.9+across*1.64)
    if (rand()>group+.15) continue
    if (z>-.66) {
      const h = (.065+.19*rand())*(.6+group)
      for (let j=0;j<8;j++) {
        const a = j*2.4+i, u = Math.cos(a), v = Math.sin(a)
        const r = .018+.044*rand()
        const px = x+r*u, pz = -y+r*v
        const w = .007+.011*rand(), rise = h*(.72+.47*rand())
        blades.push(px-w*v,z-.094,pz+w*u, px+w*v,z-.094,pz-w*u,
          px+rise*u*.56,z+rise,pz+rise*v*.56)
        const green = .5+.54*rand()
        colours.push(.033,.035,.013,.024,.034,.009,.21*green,.215*green,.063*green)
      }
    } else {
      const size = .034+.184*rand()**3
      obj.rotation.set(.25*rand(),rand()*Math.PI,.56*rand())
      obj.scale.set(size,size*(.41+.49*rand()),size*(.74+.74*rand()))
      obj.position.set(x,z-.19*size,-y)
      obj.updateMatrix()
      stones.setMatrixAt(count,obj.matrix)
      const value = (.073+.15*rand())*(z<high ? .51 : .83)
      stones.setColorAt(count++,tint.setRGB(value,value*(.75+.22*rand()),value*(.59+.28*rand())))
    }
  }
  stones.count = count
  stones.receiveShadow = true
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.computeVertexNormals()
  const tufts = new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  tufts.receiveShadow = true
  scene.add(stones,tufts)
}
