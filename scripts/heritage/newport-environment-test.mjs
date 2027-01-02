import assert from 'node:assert/strict'
import {mock} from 'node:test'
import { createRequire } from 'node:module'
import {approach,bearing,dockTravel} from './newport/river.mjs'
import {dock} from './newport/dock.js'

// Use a controlled click time so the reversal and zero-duration cases
// are reproducible even under a slow build.
{
  const tide = {}, boat = {}, motion = {matches:false}
  const demo = dock(tide,boat,motion,()=>{})
  const {state} = demo
  let now=0
  const clock = mock.method(performance,'now',()=>now)
  try {
    tide.onclick()
    demo.update(now+=1200)
    assert.equal(state.hullSpeed,0)
    boat.onclick()
    demo.update(now+=2800)
    assert.equal(state.berth,.5)
    assert(Math.abs(state.hullSpeed+1.5*dockTravel/5.6)<1e-8)
    boat.onclick()
    demo.update(now+=1400)
    assert(state.berth===.25 && state.hullSpeed>0)
    demo.update(now+=1400)
    assert.equal(state.hullSpeed,0)
    assert.equal(state.berth,0)
    boat.onclick()
    boat.onclick()
    demo.update(now)
    assert.equal(state.hullSpeed,0)
    motion.matches = true
    boat.onclick()
    demo.update(now)
    assert.equal(state.berth,1)
    assert.equal(state.hullSpeed,0)
  } finally {
    clock.mock.restore()
  }
}

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{
    contents:`export {newportEnvironment} from './newport-environment.js'
      export {courtyard} from './newport/courtyard.js'
      export {daylight} from './finish.js'
      export {heightAt} from './banks.js'`,
    resolveDir:import.meta.dirname
  },
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','three/*']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {newportEnvironment,daylight,heightAt} = library.exports
const {parts} = require('../../../sites/newport/scene.json')
const grid = require('../../../sites/newport/terrain.json')
const water = parts.filter(p=>p.material==='water')
const level = phase => {
  const p = water.find(p=>p.phase===phase)
  return p.at[2]+p.size[2]
}
const low = level('present'), high = level('past')
assert(high>low)
const turn = new T.Matrix4().makeRotationY(T.MathUtils.degToRad(bearing))
const site = (x,y) => new T.Vector3(x,10,-y).applyMatrix4(turn)
for (const mobile of [false,true]) {
  const scene = new T.Scene(), model = {grid,textured:false}
  const renderer = {extensions:{has:name=>name==='EXT_color_buffer_float'}}
  const settings = {scene,model,renderer,mobile}
  const sky = new T.Group()
  sky.name = 'Sky'
  sky.material = {uniforms:{panorama:{value:null}}}
  scene.add(sky)
  for (const name of ['grass','path'])
    scene.add(new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({name,map:new T.Texture()})))
  assert.equal(library.exports.courtyard(settings),undefined)
  model.textured = true
  const update = library.exports.courtyard(settings)
  const camera = new T.PerspectiveCamera(58,1,.13,12000)
  camera.position.copy(site(-24,-4)).setY(3)
  camera.lookAt(site(-17,8).setY(0))
  const frame = {camera,time:1,progress:1,tier:2,moving:false}
  const grass = ()=>scene.getObjectByName('Newport courtyard grass')
  update({...frame,progress:0})
  assert(!grass())
  for (const tier of [0,1,2,1,0]) {
    const reflect = update({...frame,tier})
    assert.equal(!!reflect,!mobile && tier===2)
    assert.equal(grass().count,(mobile ? [650,1800,2400] : [1200,3800,8400])[tier])
    assert(grass().visible)
  }
  assert.equal(update({...frame,moving:true}),undefined)
  update({...frame,progress:0})
  assert(!grass().visible)
  camera.position.copy(site(70,0))
  assert.equal(update(frame),undefined)
  assert(!grass().visible)
}
for (const lite of [true,false]) {
  const stone = new T.MeshStandardMaterial({name:'stone'})
  function make(phase,material) {
    const m = new T.Mesh(new T.BoxGeometry(2,24,2),material)
    m.position.y = 6
    m.userData.phase = phase
    m.layers.enable(1)
    return m
  }
  const [past,present,both] = ['past','present','both'].map(p=>make(p,stone))
  const skiff = make('past',new T.MeshStandardMaterial({name:'timber'}))
  const pieces = parts.filter(p=>newportEnvironment.assembly({
    position:new T.Vector3(p.at[0],p.at[2],-p.at[1]),children:[{material:{name:p.material}}]
  })==='skiff')
  assert.equal(pieces.length,17)
  skiff.name = 'skiff'
  const river = water.map(p=>make(p.phase,new T.MeshStandardMaterial({name:'water'})))
  const ambient = new T.HemisphereLight(), light = new T.DirectionalLight()
  const scene = new T.Scene(), base = make('both',new T.MeshStandardMaterial({name:'grass'}))
  const landscape = new T.Group()
  landscape.add(base)
  scene.add(landscape)
  const climate = newportEnvironment({scene,landscape,light,ambient,center:new T.Vector3(),radius:130,
    finish:lite ? null : {sky:new T.Texture(),make:()=>new T.MeshStandardMaterial()},parts,grid,mobile:true,
    meshes:[past,present,both,skiff,...river],base})
  const group = new T.Group(), road = make('present',new T.MeshStandardMaterial())
  group.add(road)
  climate.addCity(group)
  const streets = scene.getObjectByName('Present-day banks')
  assert.equal(group.parent,streets.parent)
  assert(road.material.clipShadows && base.material.clipShadows)
  const cut = site(-54,-42)
  const wet = eye => river.every(({material})=>material.clipIntersection &&
    material.clippingPlanes.some(plane=>plane.distanceToPoint(eye)>=0))
  // Check the actual indexed surface against the camera sampler. A
  // fall-through near the underpass or a filled dock breaks the tour.
  scene.updateMatrixWorld()
  for (const [x,y,h] of [[-105,-42,0],[-70,-42,0],[-66,-171,-4.4],[-54,-42,-4.4],
    [-42,101,-4.4],[-38,82,0],[0,10,0],[2,0,-5.04],[101,7,-5.04],[138,32,0],[3.23,-8.91]]) {
    const eye = site(x,y)
    const ray = new T.Raycaster(eye,new T.Vector3(0,-1,0))
    const hit = ray.intersectObject(streets)[0].point.y
    if (h!==undefined) assert(Math.abs(hit-h)<1e-5)
    assert(Math.abs(hit-climate.terrainHeight(eye))<1e-5)
  }
  for (let i=0;i<4;i++) {
    climate.light(i)
    assert.equal(light.intensity>0,i!==3)
    assert(ambient.intensity>0)
    if (!lite) assert(light.position.clone().normalize().distanceTo(climate.sky.uniforms.keyDir.value)<1e-8)
  }
  const steps = [0,.07,.26,.5,.92,1], heights = []
  for (const t of steps.concat(steps.toReversed())) {
    climate.restore(t<.5 ? 'present':'past',t)
    assert.equal(landscape.visible,t>0)
    assert.equal(streets.parent.visible,t<.5)
    assert(wet(site(1,0)) && wet(site(75,0)))
    const citySide = road.material.clippingPlanes[0].distanceToPoint(cut)
    const oldSide = base.material.clippingPlanes[0].distanceToPoint(cut)
    assert(Math.abs(citySide+oldSide)<1e-7)
    assert.equal(wet(cut),oldSide>=0)
    if (!t) assert(!wet(cut))
    if (t===1) {
      assert(wet(cut))
      assert.equal(climate.terrainHeight(cut),heightAt(grid,cut.x,-cut.z))
    }
    assert.equal(past.visible,t>0)
    assert.equal(present.visible,t<1)
    assert(both.visible && !both.material.clippingPlanes)
    assert(past.material.clipShadows && present.material.clipShadows)
    assert.equal(past.layers.isEnabled(1),t===0 || t===1)
    const y = past.material.clippingPlanes[0].constant
    assert.equal(present.material.clippingPlanes[0].constant,-y)
    const sheets = river.map(m=>level(m.userData.phase)+m.position.y)
    assert(Math.abs(sheets[0]-sheets[1])<1e-8)
    heights.push([y,sheets[0],citySide,climate.terrainHeight(cut)])
  }
  assert.deepEqual(heights,heights.toReversed())
  assert.equal(heights[0][1],low)
  assert.equal(heights[steps.length-1][1],high)
  // Trace water from the Usk under the garden bridge, around the west
  // curtain and back under the town gate bridge. Check the actual terrain
  // triangles and clipping at both tides, including the two river mouths.
  const circuit = [[13,39],[-4,39],[-12,37],[-65,29],[-74,28],[-74,-18],
    [-57,-34],[-14,-34],[-4,-38],[13,-38]]
  for (const waterLevel of [0,1]) {
    climate.restore('past',1,{waterLevel})
    const surface = low+(high-low)*waterLevel
    // The landing is well inland of the modern water mask. Check the
    // rendered triangles and clipping planes, including the inner bay.
    for (let x=15;x>=-7;x-=.25) for (const y of [-.65,0,.65]) {
      const p = site(x,y)
      assert(wet(p) && climate.terrainHeight(p)<surface-.35,
        'Dock interrupted at '+[x,y]+' at water level '+surface)
    }
    for (let i=1;i<circuit.length;i++) {
      const [x,y] = circuit[i-1], [u,v] = circuit[i]
      const length = Math.hypot(u-x,v-y), count = Math.ceil(4*length)
      for (let j=0;j<=count;j++) for (const offset of [-1,0,1]) {
        const p = site(x+(u-x)*j/count-(v-y)*offset/length,
          y+(v-y)*j/count+(u-x)*offset/length)
        assert(wet(p) && climate.terrainHeight(p)<surface-.1,
          'Moat interrupted near '+p.toArray()+' at water level '+surface)
      }
    }
  }
  for (const [x,y] of [[-11.53,46],[-22.36,-43],[-6,-52],[-23,0],[-10.25,0]]) {
    assert(climate.terrainHeight(site(x,y))>high,'Flooded approach or court')
  }
  assert(heights[1][1]>low && heights[1][1]<high)
  for (const berth of [0,.5,1]) for (const waterLevel of [0,.5,1]) {
    climate.restore('past',1,{waterLevel,berth})
    const {x,y,z} = skiff.position
    const target = site(-dockTravel*berth,0)
    assert(Math.hypot(x-target.x,z-target.z)<1e-8)
    assert(Math.abs(y-(1-waterLevel)*(low-high))<1e-8)
    for (const m of river) assert(Math.abs(level(m.userData.phase)+m.position.y-y-high)<1e-8)
  }
  if (lite) continue
  const shader = {uniforms:{},fragmentShader:''}
  river[0].material.onBeforeCompile(shader)
  const skiffState = shader.uniforms.skiff.value
  climate.restore('past',1,{berth:.25,hullSpeed:-2,waterLevel:0})
  assert.deepEqual(skiffState.toArray(),[approach-.25*dockTravel,-2,1])
  climate.restore('present',0)
  assert.deepEqual(skiffState.toArray(),[approach,0,0])
  // The mock reveal spans the 24 m test wall centred at y=6.
  const crossing = (high+.075+6.05)/24.1
  climate.restore('present',crossing)
  assert(Math.abs(skiffState.z-.5)<1e-6)
  climate.restore('present',crossing+.02)
  assert.equal(skiffState.z,1)
  climate.restore('present',crossing)
  assert(Math.abs(skiffState.z-.5)<1e-6)
  const camera = new T.PerspectiveCamera(48,1,.04,12000), target = new T.WebGLRenderTarget()
  for (const [w,h,dx,dy] of [[1280,800,-.08,.007],[390,844,0,.105],[844,390,-.13,.007]]) {
    camera.setViewOffset(w,h,w*dx,h*dy,w,h)
    const sample = (dirty=false)=>climate.mirror(camera,target,dirty,'present',low)
    const reflected = sample(), p = new T.Vector3(.43,.52,-4)
    const at = p.clone().project(camera)
    const uv = p.setX(-p.x).project(reflected)
    assert(Math.abs(uv.x+.92*at.x)<1e-8 && Math.abs(uv.y-.92*at.y)<1e-8)
    assert.equal(target.width>target.height,w>h)
    assert(!sample())
    assert(sample(true))
    climate.time.value += .5
    assert(sample())
  }
}

// Model a shelter with a surviving floor and a lost roof. A view beneath
// that roof should pass smoothly between the two skylight estimates.
const pieces = ['both','past'].map((phase,i) => {
  const slab = new T.Mesh(new T.BoxGeometry(7,.3,9).translate(0,i*6,0),new T.MeshStandardMaterial())
  slab.userData.phase = phase
  return slab
})
const fill = daylight(pieces,true,true), eye = new T.Vector3(0,2,0)
for (const t of [0,.29,.499,.501,.81,1,.64,.19,0]) {
  const phase = t<.5 ? 'present' : 'past'
  fill.era(phase,t)
  assert(Math.abs(fill.shelter(phase,eye)-t)<1e-6)
}
console.log('PASS Newport urban banks, underpass, lighting, exposure, reversible reveal, tidal moat, off-axis reflection and cache')
