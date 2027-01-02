import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {approach,bearing,dockTravel} from './river.mjs'
import {portraitDistance} from './entrance.mjs'
import {passage,passageDuration} from './passage.mjs'

const require = createRequire(new URL('../../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const {views,parts,glazing} = require('../../../sites/newport/scene.json')
const dock = views.find(v=>v.key==='dock')
assert.deepEqual(passage(0),{eye:dock.eye,look:dock.look,fov:48,berth:0,hullSpeed:0})
const phoneEye = dock.eye.map((v,i)=>dock.look[i]+(v-dock.look[i])*portraitDistance.dock)
assert.deepEqual(passage(0,true),{...passage(0),eye:phoneEye})
assert.deepEqual(passage(-1),passage(0))
assert.deepEqual(passage(2),passage(1))
assert.equal(passage(1).berth,1)
assert.equal(passage(1).hullSpeed,0)

// Check the actual desktop framing. The generator separately tests the
// eye against the masonry, boat and terrain, including inside the vault.
const camera = new T.PerspectiveCamera(48,16/9,.13,30000)
camera.setViewOffset(1440,810,-.08*1440,.007*810,1440,810)
const position = ([x,y,z])=>new T.Vector3(x,z,-y)
const turn = new T.Matrix4().makeRotationY(T.MathUtils.degToRad(bearing))
const inverse = turn.clone().invert()
const levels = parts.filter(p=>p.material==='water').map(p=>p.at[2]+p.size[2])
assert.equal(new Set(levels).size,2)
const n = 1200, dt = passageDuration/(1000*n)
let previous
for (let i=0;i<=n;i++) {
  const t = i/n, {eye,look,berth,hullSpeed,fov} = passage(t)
  const portrait = passage(t,true)
  if (t>=.4) assert.deepEqual(portrait.eye,eye)
  camera.position.copy(position(eye))
  camera.lookAt(position(look))
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  if (previous) {
    const speed = camera.position.distanceTo(previous.eye)/dt
    const phoneSpeed = position(portrait.eye).distanceTo(previous.phone)/dt
    const turnRate = T.MathUtils.radToDeg(camera.quaternion.angleTo(previous.rotation))/dt
    assert(Math.max(speed,phoneSpeed)<8 && turnRate<55 && Math.abs(fov-previous.fov)<7*dt,'Camera jump at '+t)
    if (i===1 || i===n) assert(Math.max(speed,phoneSpeed)<.1 && turnRate<1,'Camera must start and stop at rest')
    assert(berth>=previous.berth && berth<=1)
    const velocity = (previous.berth-berth)*dockTravel/dt
    assert(Math.abs(velocity-(previous.hullSpeed+hullSpeed)/2)<.01,'Wake out of sync at '+t)
  }
  previous = {eye:camera.position.clone(),phone:position(portrait.eye),rotation:camera.quaternion.clone(),fov,berth,hullSpeed}
  const boat = approach-dockTravel*berth
  const riverEye = camera.position.clone().applyMatrix4(inverse)
  if (berth<1) assert(riverEye.x>boat+3.49,'Overtakes the stern before berthing')
  for (const level of levels) {
    const centre = position([boat,0,level]).applyMatrix4(turn).project(camera)
    if (t<=.45) assert(Math.abs(centre.x)<.25 && Math.abs(centre.y)<.75 && centre.z<1,'Lost skiff at '+t)
  }
}

// End in the open court, with the two west-facing hall lights in shot.
const lights = glazing.filter(({at})=>{
  const p = position(at).applyMatrix4(inverse)
  return Math.abs(p.x+10.15)<.01 && p.z< -10
})
assert.equal(lights.length,2)
for (const {at} of lights) {
  const p = position(at).project(camera)
  assert(Math.abs(p.x)<.5 && Math.abs(p.y)<.5 && p.z<1,'Hall lights outside the final frame')
}
console.log('PASS Newport dock to courtyard framing, both tides, wake and desktop/portrait camera continuity')
