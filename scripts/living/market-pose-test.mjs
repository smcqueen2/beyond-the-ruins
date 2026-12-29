// The porter and the pilgrim must agree on the basket and apple even
// when either enters a close view late. Exercise the real walking rigs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {cast} from './cast.mjs'
import {hash,errands,marketPeriod} from './errands.mjs'
import {loadFor} from './duties.mjs'

const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:`
    export {person,porterLoad} from './people.js'
    export {marketVisit} from './market-visit.mjs'
  `},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,porterLoad,marketVisit}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const role of ['walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+role+'.glb',og))
  urls[role]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const visitorSeed=hash('kenfig/route/0'),porterSeed=hash('kenfig/route/1')
const load=porterLoad(porterSeed)
const {abs,max,sin,cos,round}=Math
const v=()=>new T.Vector3(),p=v(),q=v(),r=v(),s=v()
const degrees=angle=>round(angle*1800/Math.PI)/10
let frames=0,held=0,bend=0,reach=0,gaze=0,travel=0,largestGap=0

function actor(role,seed,lite){
  const duty=role==='porter'?loadFor('kenfig',1,errands.kenfig):undefined
  const item=person(T,{role,seed,duty,walking:true,urls,lite,coat:cast.kenfig[1],trim:cast.kenfig[2]})
  function pose(t,height,near){
    // Deliberately obtain a separate copy of the visit in each actor.
    const visit=marketVisit(t,height)
    const route=duty?visit.porter:visit.partner
    const {x,n,yaw}=route,c=cos(yaw),d=sin(yaw),h=height(x,n)
    const ground=(u,w)=>height(x+c*u+d*w,n+d*u-c*w)-h
    item.group.position.set(x,h,-n)
    item.group.rotation.y=yaw
    item.update(t,near,{...route,visit,ground})
    item.group.updateMatrixWorld(true)
    return visit
  }
  const body=()=>item.group.getObjectByName(role+' · '+(lite?'distance':'portrait'))
  return {item,pose,body}
}

function arms(bones){
  for(const i of [3,6]){
    const palm=bones[i+2]
    const wrist=p.set(0,-.562,0).applyMatrix4(bones[i+1].matrixWorld)
    const elbow=q.set(0,-.303,0).applyMatrix4(bones[i].matrixWorld)
    const joint=r.set(i===3?-.013:.013,0,-.064).applyMatrix4(palm.matrixWorld)
    assert(joint.distanceTo(wrist)<1e-6,'wrist seam')
    const tip=s.set(0,0,.025).applyMatrix4(palm.matrixWorld)
    bend=max(bend,tip.sub(wrist).angleTo(wrist.sub(elbow)))
    p.set(i===3?-.013:.013,0,-.064).applyQuaternion(palm.quaternion).add(palm.position)
    reach=max(reach,p.distanceTo(bones[i].position))
  }
}

for(const lite of [true,false])for(const slope of [-.04,.04]){
  const height=x=>slope*(30-x)/.76
  const visitor=actor('pilgrim',visitorSeed,lite),porter=actor('porter',porterSeed,lite)
  for(const a of [visitor,porter]){
    a.pose(0,height,!lite)
    if(!lite)assert(await a.item.ready)
    a.pose(0,height,!lite)
  }
  const guest=visitor.body().skeleton.bones,host=porter.body().skeleton.bones
  assert.equal(guest.length,16)
  assert.equal(host.length,17)
  const snapshot=()=>guest.concat(host).flatMap(b=>b.matrixWorld.elements)
  const paused=snapshot(),previous=v(),fruit=v()
  const mouth=actor=>{
    const face=actor.body().getObjectByName('Face')
    return face.morphTargetInfluences[face.morphTargetDictionary.Speak]
  }
  let raised=0,inspected=0,answer=0,welcome=0
  for(let j=-78;j<=78;j++){
    const t=marketPeriod+(j/50)
    const e=visitor.pose(t,height,!lite)
    porter.pose(t,height,!lite)
    frames++
    arms(guest)
    arms(host)
    if(!lite){
      const a=mouth(visitor),b=mouth(porter)
      assert(a*b===0,'simultaneous speaking')
      if(a>0)answer++
      if(b>0)welcome++
    }
    const hand=guest[8].getWorldPosition(p)
    if(j!==-78)travel=max(travel,hand.distanceTo(previous))
    previous.copy(hand)
    if(!e.reach)continue
    assert(!e.porter.speed&&!e.partner.speed,'taking a step during inspection')
    assert(guest[5].position.distanceTo(p.set(-.341,1.13,.327))<1e-6,'staff moved')
    assert(host[5].quaternion.equals(host[16].quaternion),'loose fruit')
    const y=load.y(t)+e.shift[1],z=.332+e.shift[2]
    for(const side of [-1,1]){
      const palm=host[side===1?8:5].position
      assert(palm.distanceTo(p.set(.226*side+e.shift[0],y,z))<1e-6,'basket slipped')
    }
    // The apple's centre starts on the basket top. Convert from its
    // level position to the tilted left hand, then into world space.
    fruit.set(.226,.112*cos(.31)-.005*sin(.31),.112*sin(.31)+.005*cos(.31))
      .applyMatrix4(host[16].matrixWorld)
    const aim=p.set(...e.aim).applyMatrix4(visitor.item.group.matrixWorld)
    largestGap=max(largestGap,fruit.distanceTo(aim))
    if(e.apple>0)assert.equal(e.reach,1)
    if(e.reach!==1)continue
    held++
    const grip=q.set(-.055,.001,.049).applyMatrix4(guest[8].matrixWorld)
    largestGap=max(largestGap,grip.distanceTo(fruit))
    if(e.apple>.8){
      for(const b of [guest,host]){
        const eye=p.set(0,.148,.095).applyMatrix4(b[2].matrixWorld)
        const dir=q.set(0,0,1).transformDirection(b[2].matrixWorld)
        gaze=max(gaze,dir.angleTo(r.copy(fruit).sub(eye)))
      }
      if(e.apple===1)raised++
      inspected++
    }
  }
  assert(raised>16&&inspected>25)
  if(!lite)assert(answer>10&&welcome>10)
  // Without the event the apple simply rides on the left hand.
  porter.item.update(0,!lite)
  assert(host[16].position.equals(host[5].position))
  assert(host[16].quaternion.equals(host[5].quaternion))
  // Enter the far view, then seek straight back to the examination.
  for(const a of [porter,visitor]){
    a.pose(.5*marketPeriod,height,false)
    a.pose(0,height,!lite)
  }
  assert.deepEqual(snapshot(),paused)
}
assert(bend<1.14&&reach<.55&&travel<.06&&gaze<.22&&largestGap<1e-6,
  'fit '+[degrees(bend),reach,travel,degrees(gaze),largestGap])
console.log({frames,held,wristDegrees:degrees(bend),maxReachMm:round(reach*1000),
  stepMm:round(travel*1000),gazeDegrees:degrees(gaze),gapMm:round(largestGap*1e5)/100})
