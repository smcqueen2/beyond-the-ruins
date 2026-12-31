import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{
    contents:"export {newportEnvironment} from './newport-environment.js'; export {daylight} from './finish.js'",
    resolveDir:import.meta.dirname
  },
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','three/*']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {newportEnvironment,daylight} = library.exports
const {parts} = require('../../../sites/newport/scene.json')
const grid = require('../../../sites/newport/terrain.json')
const water = parts.filter(p=>p.material==='water')
const level = phase => {
  const p = water.find(p=>p.phase===phase)
  return p.at[2]+p.size[2]
}
const low = level('present'), high = level('past')
assert(high>low)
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
  assert.equal(pieces.length,16)
  skiff.name = 'skiff'
  const river = water.map(p=>make(p.phase,new T.MeshStandardMaterial({name:'water'})))
  const ambient = new T.HemisphereLight(), light = new T.DirectionalLight()
  const scene = new T.Scene(), base = make('both',new T.MeshStandardMaterial({name:'grass'}))
  const climate = newportEnvironment({scene,light,ambient,center:new T.Vector3(),radius:130,
    finish:lite ? null : {sky:new T.Texture()},parts,grid,mobile:true,meshes:[past,present,both,skiff,...river],base})
  for (let i=0;i<4;i++) {
    climate.light(i)
    assert.equal(light.intensity>0,i!==3)
    assert(ambient.intensity>0)
    if (!lite) assert(light.position.clone().normalize().distanceTo(climate.sky.uniforms.keyDir.value)<1e-8)
  }
  const steps = [0,.07,.26,.5,.92,1], heights = []
  for (const t of steps.concat(steps.toReversed())) {
    climate.restore(t<.5 ? 'present':'past',t)
    assert.equal(past.visible,t>0)
    assert.equal(present.visible,t<1)
    assert(both.visible && !both.material.clippingPlanes)
    assert(past.material.clipShadows && present.material.clipShadows)
    assert.equal(past.layers.isEnabled(1),t===0 || t===1)
    const y = past.material.clippingPlanes[0].constant
    assert.equal(present.material.clippingPlanes[0].constant,-y)
    const sheets = river.map(m=>level(m.userData.phase)+m.position.y)
    assert(Math.abs(sheets[0]-sheets[1])<1e-8)
    heights.push([y,sheets[0]])
  }
  assert.deepEqual(heights,heights.toReversed())
  assert.equal(heights[0][1],low)
  assert.equal(heights[steps.length-1][1],high)
  assert(heights[1][1]>low && heights[1][1]<high)
  for (const berth of [0,.5,1]) for (const waterLevel of [0,.5,1]) {
    climate.restore('past',1,{waterLevel,berth})
    const {x,y,z} = skiff.position
    assert(Math.abs(Math.hypot(x,z)-5.5*berth)<1e-8)
    assert(Math.abs(y-(1-waterLevel)*(low-high))<1e-8)
    for (const m of river) assert(Math.abs(level(m.userData.phase)+m.position.y-y-high)<1e-8)
  }
  if (lite) continue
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
console.log('PASS Newport lighting, exposure, reversible reveal, tide, off-axis reflection and cache')
