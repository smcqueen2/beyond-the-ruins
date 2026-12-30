// Follow the wood at the foot of the staff while the pilgrim turns at
// both ends of Kenfig's errand. A wrist height alone can hide a scrape.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {hash,marketPeriod} from './errands.mjs'

const here=new URL('.',import.meta.url),og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const lib={},bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:`
    export {person} from './people.js'
    export {marketVisit} from './market-visit.mjs'
  `},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,marketVisit}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const bytes=await readFile(new URL('assets/shepherd.glb',og))
const urls={shepherd:'data:model/gltf-binary;base64,'+bytes.toString('base64')}
const actor=person(T,{role:'pilgrim',walking:true,seed:hash('kenfig/route/0'),
  coat:cast.kenfig[1],trim:cast.kenfig[2],urls})
const flat=()=>0
actor.update(0,true)
assert(await actor.ready)

function staff(near){
  const body=actor.group.getObjectByName('pilgrim · '+(near?'portrait':'distance'))
  const {skinIndex,position,_surface}=body.geometry.attributes
  const rim=[],tip=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)===5&&_surface.getX(i)===7&&position.getY(i)<-1.129)rim.push(i)
  }
  assert(rim.length>=5,'missing staff foot')
  return (t,route)=>{
    actor.update(t,near,route)
    actor.group.updateMatrixWorld(true)
    assert(body.visible)
    tip.set(0,0,0)
    for(const i of rim)tip.add(body.getVertexPosition(i,v).applyMatrix4(body.matrixWorld))
    return tip.divideScalar(rim.length)
  }
}
const close=staff(true),far=staff(false)
let planted,slide=0,peak=0,turning=false,replants=0,frames=0
for(let j=0;j<marketPeriod*60;j++){
  const t=j/60,visit=marketVisit(t,flat)
  const {x,n,yaw,pivot,speed}=visit.partner
  if(speed){planted=null;continue}
  const route={...visit.partner,visit,ground:flat}
  actor.group.position.set(x,0,-n)
  actor.group.rotation.y=yaw
  const tip=close(t,route)
  assert(tip.distanceTo(far(t,route))<1e-6,'detail switch moved staff')
  assert(tip.y>=-.005&&tip.y<.07,'staff outside normal lift range')
  if(visit.reach)assert(Math.abs(tip.y)<1e-6,'staff lifted during exchange')
  if(pivot>0&&pivot<Math.PI){
    turning=true
    peak=Math.max(peak,tip.y)
    if(Math.sin(pivot)>.7)assert(tip.y>.055,'staff dragged across turn')
  }else{
    assert(tip.y<1e-6,'staff did not settle')
    if(turning)replants++
    turning=false
  }
  // Measure from first contact through the last part of the turn.
  if(tip.y>1e-6)planted=null
  else{
    planted??=tip.clone()
    slide=Math.max(slide,Math.hypot(tip.x-planted.x,tip.z-planted.z))
  }
  frames++
}
assert.equal(replants,2)
assert(slide<.012,'staff slipped over 12 mm while planted')
console.log({frames,replants,peakMm:+(1000*peak).toFixed(2),slideMm:+(1000*slide).toFixed(2)})
