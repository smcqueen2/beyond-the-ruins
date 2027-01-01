// Cross-check the catalogue and project both endpoints of the virtual ruler
// with a fresh camera. These are regression checks on the audit instruments,
// not targets for the number of guided chapters or desired shot composition.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {legacy,records} from '../community/content.mjs'
import {entranceFor} from '../wards/entrances.mjs'
import {inventory} from './inventory.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {Vector3,PerspectiveCamera}=require('three')
const entries=[...legacy,...records().map(r=>r.entry)]
const tours=await inventory()
assert.deepEqual(tours.map(t=>t.id).sort(),entries.map(e=>e.id).sort())
const point=([x,y,z])=>new Vector3(x,z,-y)
let chapters=0
for (const {id,name,path,family,keys,stops,levels,framing,approach,threshold} of tours) {
  const entry=entries.find(e=>e.id===id)
  assert.equal(name,entry.name)
  assert.equal(path,entry.destination)
  assert.equal(stops.length,keys.length,id+' bookmarks')
  assert.equal(Object.values(levels).reduce((a,b)=>a+b,0),entry.confidence.length)
  chapters+=stops.length
  for (const [mode,w,h] of [['desktop',1280,800],['phone',412,763]]) {
    const {distance,span3m,verticalFov}=framing[mode]
    const pose=mode==='phone' && approach.portrait || approach
    const eye=point(pose.eye), target=point(pose.look)
    const camera=new PerspectiveCamera(verticalFov,w/h,.05,2000)
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const right=new Vector3().setFromMatrixColumn(camera.matrixWorld,0)
    const x=delta=>target.clone().addScaledVector(right,delta).project(camera).x*w/2
    assert(Math.abs(eye.distanceTo(target)-distance)<.001,id+' eye to aim distance')
    // The public table rounds the equivalent angle to 0.01 degrees.
    assert(Math.abs(x(1.5)-x(-1.5)-span3m)<.06,id+' '+mode+' projected span')
    if (family==='ward') {
      const p=point(threshold).project(camera)
      const projected=framing[mode].threshold
      assert(p.z<1 && p.z>-1 && projected.x>0 && projected.x<w,id+' threshold in view')
      // Account for the reading panel offset in the actual entrance lens.
      // Three portrait exceptions deliberately lift the gate farther.
      const scale=Math.tan(24*Math.PI/180)/Math.tan(verticalFov*Math.PI/360)
      const top=189, bottom=h*.75-175
      const shift=mode==='desktop' ? .045 :
        id==='kenfig' ? (h-bottom-top)/(2*h)-.087*scale :
        id==='criccieth'||id==='rhuddlan' ? .5+(id==='criccieth' ? .39 : .335)*scale-(bottom-24)/h : .134
      assert(Math.abs(projected.y-((1-p.y)/2-shift)*h)<.08,id+' '+mode+' threshold height, shift '+((1-p.y)/2-projected.y/h))
    }
    if (family==='ward' && mode==='desktop') {
      const zoom=entranceFor(id).zoom ?? .84
      assert(Math.abs(Math.tan(verticalFov*Math.PI/360)*zoom-Math.tan(24*Math.PI/180))<.0001,id+' entry zoom')
    }
  }
}

// Distinct edge cases in the six camera adapters. Review these fixtures
// alongside any intentional change to these particular openings.
const byId=Object.fromEntries(tours.map(t=>[t.id,t]))
assert.deepEqual(byId.ogmore.stops.slice(0,2),['entrance','tour-entrance'])
assert.deepEqual(byId.coity.stops.slice(0,2),['entrance','tour-west'])
assert.deepEqual(byId.newcastle.stops.slice(0,2),['entrance','tour-overview'])
assert.deepEqual(byId.kenfig.stops.slice(0,2),['ruins','restored'])
assert(byId.ogmore.framing.phone.verticalFov>86,'Include Ogmore’s additional portrait expansion')
assert(byId.coity.framing.phone.distance>byId.coity.framing.desktop.distance,'Coity portrait pull-back')
assert(byId.newcastle.approach.portrait.terrainGap>1.7,'Newcastle orbit limit')
assert(byId.abergavenny.approach.surfaceGap<byId.abergavenny.approach.terrainGap,'Path above terrain')
assert.equal(byId.newport.approach.portrait.overWater,true,'Newport outer terrain rings')
console.log(tours.length+' tours, '+chapters+' guide positions, '+2*tours.length+' projected spans checked')
