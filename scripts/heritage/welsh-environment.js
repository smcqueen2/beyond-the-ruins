import * as T from 'three'
import { limestone, quarry } from './wogan.js'
import { lights, skyColor, groundColor } from '../../castles/ogmore/threejs/src/rig.json'
import { steelLight } from '../../castles/ogmore/threejs/src/resident-materials.js'
import { skyLight, mirrorView, reflectedSky } from './atmosphere.js'
import { heightAt, planting } from './groves.mjs'
import { groundScatter } from '../../castles/ogmore/threejs/src/ground-scatter.js'
import { woodland } from './woodland.js'
import { foreshore } from './foreshore.js'
import { horizon, outlyingGroves } from './horizon.mjs'
import { chapelGlass } from './chapel-glass.js'

// Artistic lighting studies. The raking light favours one face of the
// approach. Wind, colour and mist suggest the setting, never a dated
// observation. Water extent, height and colour remain in the site model.
const settings = {
  // Bearing north of east in degrees, wave action, haze, crown hue.
  abergavenny:      [158,.69,1.14,.207],
  aberystwyth:      [6,1.37,1.08,.191],
  beaumaris:        [-76,.82,.85,.212],
  caernarfon:       [-91,1.08,.82,.204],
  caerphilly:       [-53,.68,.77,.207],
  carew:            [27,.74,1.03,.196],
  conwy:            [51,1.16,.92,.209],
  'dinas-bran':     [66,0,1.28,.187],
  dolbadarn:        [151,.91,1.08,.228],
  dryslwyn:         [-61,.72,1.08,.202],
  ewloe:            [8,.49,1.34,.231],
  holt:             [-21,.74,1.18,.219],
  llandovery:       [-141,.81,.98,.208],
  llansteffan:      [48,1.25,1.13,.187],
  llawhaden:        [-101,0,1.24,.216],
  loughor:          [58,1.08,1.06,.202],
  'newcastle-emlyn':[149,.78,1.03,.224],
  oystermouth:      [-39,1.06,.95,.198],
  pembroke:         [-12,.77,.84,.21],
  tretower:         [131,.51,1.24,.214],
  weobley:          [-123,.98,1.17,.19]
}

// The Ewloe study describes two wooded gullies (sites/ewloe/README.md).
// Carry the illustrative canopy towards the far lip so the flat outer
// edge of the small model no longer dominates the view from the south.
const ewloeBank = [
  [-72,73,29,16],[-49,81,21,15],[-24,89,36,17],[3,77,25,15],
  [32,82,30,14],[53,78,26,17],[79,77,33,15],[104,86,19,16],
  [-84,100,31,14],[-41,106,38,16],[-9,102,33,15],[22,107,26,14],
  [45,97,30,18],[69,110,28,17],[91,102,25,15],[102,61,24,12],
  [-98,69,24,18],[-94,43,28,13],[-109,99,33,16],[-117,53,19,16],
  [-145,95,36,18],[-111,147,57,17],[-66,139,38,16],[9,151,54,17],
  [61,143,33,15],[137,121,39,16],[143,44,41,19],[96,47,27,14]
]

// Apply the same cloud alignment to the moving water and the dome.
// Use smaller crosswaves on enclosed pools, longer swells on open coasts.
const ripples = /* glsl */ `
  float seconds = riverSeconds*wind;
  float chop = grainNoise(q*vec2(2.1,8.4)+seconds*vec2(.23,1.53))-.5;
  float swell = grainNoise(q*vec2(.78,2.46)+seconds*vec2(-.13,.85))-.5;
  float ripple = .77+wind*(chop*detail+.43*body*swell);
  float rim = .5+body*wind*(grainNoise(q*vec2(.34,1.03)+seconds*vec2(.07,.43))-.5);
`

function water(material,time,uniforms,wind) {
  material.userData.ripples = ripples
  material.userData.skySample = 'cloudReflection(mirror,castleSky)'
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+'-welsh-water'
  material.onBeforeCompile = function(shader,renderer) {
    before.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms,{riverSeconds:time,wind:{value:wind}})
    shader.fragmentShader = 'uniform float wind;\n'+reflectedSky+shader.fragmentShader
  }
}

// Trunks near the edge of the sun's shadow map can leave a sharp
// rectangular cut across a slope. Let the last strip of the ground
// return smoothly to the soft shade baked beneath the canopies.
function fadeDistantShadows(material) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+'-woodland-edge'
  material.onBeforeCompile = function(shader,renderer) {
    before.call(this,shader,renderer)
    const fade = T.ShaderChunk.shadowmap_pars_fragment.replace(
      'return mix( 1.0, shadow, shadowIntensity );', `
        vec2 edge = min(shadowCoord.xy,1.-shadowCoord.xy);
        float strength = smoothstep(.002,.065,min(edge.x,edge.y));
        return mix(1.,shadow,shadowIntensity*strength);
      `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',fade)
  }
}

// The modern approach at Abergavenny sits over an open medieval ditch.
// Ordinary terrain planting would put the roots several metres underground.
// Work on the batched, world-space banks and leave the paved strip clear.
function gateVerges(scene,meshes,parts,grid,mobile) {
  const path = parts.find(p=>p.phase==='present' && p.material==='earth' && p.type==='floor')
  const bank = meshes.find(m=>m.userData.phase==='present' && m.material.name==='grass')
  if (!path || !bank || !grid) return
  const {geometry} = bank
  geometry.computeBoundingBox()
  const {min,max} = geometry.boundingBox
  if (max.x-min.x>20 || max.z-min.z>20 || geometry.attributes.position.count>96) return
  const [east,north] = path.at, [width,length] = path.size
  const angle = (path.rotate || 0)*Math.PI/180, c = Math.cos(angle), s = Math.sin(angle)
  const verge = new T.Group()
  groundScatter(verge,geometry,{
    bounds:[min.x,-max.z,max.x,-min.z],seed:1420,lite:mobile,density:mobile ? 37 : 22,
    cover(x,y,z) {
      const u = Math.abs(c*(x-east)+s*(y-north))-width/2
      const v = c*(y-north)-s*(x-east)+length/2
      if (u<.19+.062*Math.sin(2.64*v) || v<.81 || z<heightAt(grid,x,y)) return 0
      return -(.42+.54*Math.exp(-u))
    }
  })
  scene.add(verge)
  // Remove the fine cover as the fill gives way to the trestle.
  return (phase,progress)=>{verge.visible = phase==='present' && !progress}
}

export function welshEnvironment(id,entrance) {
  const glass = id==='oystermouth' ? chapelGlass() : null
  const cameras = views => entrance ? [entrance,...views] : views
  const [bearing,wind,haze,hue] = settings[id]
  function environment({scene,light:sun,ambient,center,radius,finish,parts,meshes,base,mobile,views,grid}) {
    const sky = finish && skyLight(scene,finish.sky,[74,-31],true)
    const time = finish && wind ? {value:0} : undefined
    if (finish) {
      fadeDistantShadows(base.material)
      for (const material of new Set(meshes.map(m=>m.material))) {
        if (material.name==='water') water(material,time,sky.uniforms,wind)
      }
      if (wind) foreshore(scene,grid,parts,cameras(views),mobile,wind)
    }
    ambient.color.setHex(skyColor)
    ambient.groundColor.setHex(groundColor)
    function light(index) {
      const [,[x,y,z],colour,power,fill] = lights[index]
      const angle = bearing*Math.PI/180
      const direction = (index===1 ? new T.Vector3(Math.cos(angle),.79,-Math.sin(angle))
        : new T.Vector3(x,z,-y)).normalize()
      steelLight.value = index
      sun.color.setHex(colour)
      sun.intensity = power*.88
      glass?.light(direction,sun.intensity)
      sun.position.copy(center).addScaledVector(direction,3*radius)
      ambient.intensity = fill*1.08
      sky?.align(index,direction)
      if (sky) {
        scene.fog.density *= haze
        if (index===1) {
          sky.uniforms.tint.value.setHex(0xfff6ec)
          sky.uniforms.gain.value = 1.57
        }
      }
    }
    light(1)
    const restore = finish && id==='abergavenny' ? gateVerges(scene,meshes,parts,grid,mobile) : undefined
    return {light,time,wind,sky,restore,mirror:time && mirrorView(mobile,time)}
  }
  environment.fabric = true
  if (glass) environment.glaze = glass.fit
  if (['pembroke','dryslwyn','ewloe'].includes(id)) environment.outcrop = limestone
  if (id==='holt') environment.outcrop = quarry
  environment.detailViews = cameras
  environment.woodland = {
    planting(grid,groves,views,parts,mobile) {
      const stands = groves.concat(id==='ewloe' ? ewloeBank : [],outlyingGroves(id,grid))
      return planting(grid,stands,cameras(views),parts,mobile,groves.length)
    },
    draw:(scene,roots,mobile)=>woodland(scene,roots,mobile,hue)
  }
  environment.surround = (grid,mobile)=>horizon(id,grid,mobile)
  return environment
}
