// The two rigs pose independently. Check the real skinned corner,
// the pad of each finger and the seated tray on both detail levels.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {errands,hash,linenPeriod} from './errands.mjs'
import {loadFor} from './duties.mjs'
import {station} from './linen-visit.mjs'
import {linenJoints} from './linen.mjs'
import {pinch} from './linen-pose.mjs'

const here=new URL('.',import.meta.url),og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const lib={},bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:`
    export {person} from './people.js'
    export {linenContact} from './linen-contact.mjs'
  `},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,linenContact}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=()=>new T.Vector3(),a=v(),b=v(),c=v(),tip=v(),corner=v()
const {sin,cos,max,min}=Math
const mm=n=>+(n*1000).toFixed(3)
let frames=0,held=0,miss=0,split=0,reach=0,bend=0,pads=0,reply=0,clearance=1

function actor(service,lite){
  const role=service?'villager':'porter'
  const seed=hash(service?'chepstow/service':'chepstow/route/2')
  const duty=service?undefined:loadFor('chepstow',2,errands.chepstow)
  const item=person(T,{role,seed,service,duty,walking:!service,urls,lite,coat:1,trim:1})
  const group=item.group
  function pose(t,height){
    const visit=linenContact(t,height)
    const route=service?station:visit.porter
    const {x,n,yaw}=route,h=height(x,n),c=cos(yaw),s=sin(yaw)
    const ground=(u,w)=>height(x+c*u+s*w,n+s*u-c*w)-h
    group.position.set(x,h,-n)
    group.rotation.y=yaw
    item.update(t,!lite,{...route,visit,ground})
    group.updateMatrixWorld(true)
    return visit
  }
  function body(){return group.getObjectByName(role+' · '+(lite?'distance':'portrait'))}
  return {item,pose,body}
}

function arms(bones){
  for(const sign of [-1,1]){
    const j=sign<0?3:6,hand=bones[j+2],lower=bones[j+1]
    a.set(.013*sign,0,-.064).applyQuaternion(hand.quaternion).add(hand.position)
    reach=max(reach,a.distanceTo(bones[j].position))
    b.set(0,-.562,0).applyMatrix4(lower.matrixWorld)
    split=max(split,a.applyMatrix4(hand.parent.matrixWorld).distanceTo(b))
    a.set(0,-.303,0).applyMatrix4(lower.matrixWorld)
    c.set(0,0,.025).applyMatrix4(hand.matrixWorld)
    bend=max(bend,c.sub(b).angleTo(b.sub(a)))
  }
}

function pad(body,joint){
  const {index,attributes:{skinIndex}}=body.geometry
  const tri=new T.Triangle()
  let gap=1
  const p=j=>body.getVertexPosition(index.getX(j),v()).applyMatrix4(body.matrixWorld)
  for(let i=0;i<index.count;i+=3){
    if(skinIndex.getX(index.getX(i))!==joint)continue
    tri.set(p(i),p(i+1),p(i+2)).closestPointToPoint(tip,a)
    gap=min(gap,tip.distanceTo(a))
  }
  return gap
}
function speech(bones){
  const face=bones[2].getObjectByName('Face')
  return face.morphTargetInfluences[face.morphTargetDictionary.Speak]
}

// Closest sampled skin to the tray and fruit when the cloth is down.
function rim(server,carrier){
  const skin=server.geometry.attributes.skinIndex,load=carrier.geometry.attributes.skinIndex
  const hand=[]
  for(let i=0;i<skin.count;i++){
    if([8,10].includes(skin.getX(i)))hand.push(server.getVertexPosition(i,v()).applyMatrix4(server.matrixWorld))
  }
  const area=new T.Box3().setFromPoints(hand).expandByScalar(.04)
  for(let i=0;i<load.count;i++){
    if(load.getX(i)!==5)continue
    carrier.getVertexPosition(i,a).applyMatrix4(carrier.matrixWorld)
    if(area.containsPoint(a))for(const p of hand)clearance=min(clearance,a.distanceTo(p))
  }
}

for(const lite of [true,false]){
  const guest=actor(true,lite),host=actor(false,lite),flat=()=>0
  for(const actor of [guest,host]){
    actor.pose(0,flat)
    if(!lite)assert(await actor.item.ready)
    actor.pose(0,flat)
  }
  const server=guest.body(),carrier=host.body()
  const hands=server.skeleton.bones,basket=carrier.skeleton.bones
  assert.equal(hands.length,11)
  assert.equal(basket.length,16+linenJoints)
  const capture=()=>hands.concat(basket).flatMap(b=>b.matrixWorld.elements)
  const start=capture()
  const {skinIndex}=carrier.geometry.attributes
  let edge=-1,best=1
  tip.set(...pinch).applyMatrix4(hands[8].matrixWorld)
  for(let i=0;i<skinIndex.count;i++){
    if(skinIndex.getX(i)!==16)continue
    const gap=carrier.getVertexPosition(i,a).applyMatrix4(carrier.matrixWorld).distanceTo(tip)
    if(gap<best){edge=i;best=gap}
  }
  assert(edge>=0)
  for(const joint of [8,10])pads=max(pads,pad(server,joint))
  for(const slope of [-.04,.04]){
    const height=x=>slope*(x-station.x)
    for(let j=-80;j<=80;j++){
      const t=linenPeriod+j/40
      const visit=guest.pose(t,height)
      host.pose(t,height)
      frames++
      arms(hands)
      arms(basket)
      if(j===-27)rim(server,carrier)
      if(visit.reach===1){
        tip.set(...pinch).applyMatrix4(hands[8].matrixWorld)
        carrier.getVertexPosition(edge,corner).applyMatrix4(carrier.matrixWorld)
        miss=max(miss,corner.distanceTo(tip))
        held++
      }
      if(!lite){
        assert(speech(hands)*speech(basket)===0,'simultaneous replies')
        if(speech(hands)>0)reply++
      }
    }
  }
  for(let t=2;t<linenPeriod-2;t+=.5){
    guest.pose(t,flat)
    arms(hands)
  }
  host.pose(0,flat)
  guest.pose(0,flat)
  assert.deepEqual(capture(),start,'draw order changed inspection')
}
console.log({frames,held,reply,missMm:mm(miss),padsMm:mm(pads),rimMm:mm(clearance),wristGapMm:mm(split),
  reachMm:mm(reach),bendDegrees:Math.round(bend*180/Math.PI)})
assert(held>180&&reply>35)
assert(miss<1e-6&&pads<.003)
assert(clearance>.005&&clearance<.04)
assert(split<1e-6&&reach<.56&&bend<1.13)
