// Exercise both ends of the blend from a buyer's conversation into
// Chepstow's stall gesture. Use the viewer's arm solver without loading
// any models. linen-pose-test covers the separate inspection by the server.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {cast} from './cast.mjs'
import {linenPeriod} from './errands.mjs'
import {linenVisit} from './linen-visit.mjs'
import {showSample,offerPears} from './linen-pose.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {Vector3,Euler,Quaternion}=require('three')
const {hinge}=require('./src/joints.js')
const {sin,cos,PI,abs,max,min,atan2}=Math
const v=(...p)=>new Vector3(...p)
const turn=(pitch,yaw,roll,order)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,roll,order))
const angle=(a,b)=>abs(atan2(sin(a-b),cos(a-b)))
const [,x,n,degrees]=cast.chepstow.slice(4).find(([line])=>line.startsWith('produce:'))
const yaw=degrees*PI/180
const vendor=v(x,0,-n).add(v(0,0,-.47).applyAxisAngle(v(0,1,0),yaw))
const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)

// Resting and presenting hand frames from the ordinary produce seller.
// Either can coincide with the visit as the bargain has its own clock.
function seller(present,near){
  return {turn:.38,dip:.034,lean:.084*present,roll:-.042*present,twist:.1+.065*present,
    right:[.149+.064*present,1.122+.19*present,.273+.192*present,.084*present-.041,
      -.54+.72*present,-1.51],
    left:[-.168,1.028,.229,.29,.56,.18],
    gaze:near?{yaw:.19,down:.03,focus:.09,lift:.085,smile:.05,blink:0,speak:0}:undefined}
}
function sample(time,present,near){
  const visit=linenVisit(time),pose=seller(present,near)
  showSample(pose,visit)
  if(!visit.far)assert.deepEqual(pose,seller(present,near))
  const porter={turn:.17,dip:.06,twist:.03,lean:0,t:time,
    left:[-.226,.99,.332,-.31,0],right:[.226,.99,.332,-.31,0]}
  offerPears(porter,visit,0)
  assert.deepEqual(porter.left,[-.226,.99,.332,-.31,0])
  assert.deepEqual(porter.right,[.226,.99,.332,-.31,0])
  return {pose,porter,visit}
}

let frames=0,reach=0,bend=0,palm=1,chestGap=1,spacing=1,speed=0,aim=0
// Chepstow's seller has a 0.951 scale and a 1.047 shoulder multiplier.
// Use the same tucked elbow pole and wrist offset as people.js.
function checkArms({lean,twist,roll,left,right}){
  const chest=turn(lean,twist,roll),origin=v(0,1,0)
  for(const sign of [-1,1]){
    const [x,y,z,pitch,yaw,bank]=sign<0?left:right
    const shoulder=v(.18*1.047*sign,.381,0).applyQuaternion(chest).add(origin)
    const hand=v(x,y,z),rotation=turn(pitch,yaw,bank,'YXZ')
    const wrist=v(.013*sign,0,-.064).applyQuaternion(rotation).add(hand)
    const elbow=hinge(shoulder,wrist,.303,.259,v(.43*sign,-1,-.61))
    const finger=v(0,0,.055).applyQuaternion(rotation).add(hand)
    reach=max(reach,shoulder.distanceTo(wrist))
    bend=max(bend,finger.sub(wrist).angleTo(wrist.sub(elbow)))
    if(sign<0)continue
    // The sample is rigid to the right palm in people-tailor.js.
    palm=min(palm,v(-1,0,0).applyQuaternion(rotation).y)
    const fruit=v(-.018-.83*(.047+.009*.215),-.012,.003).applyQuaternion(rotation).add(hand)
    const forward=fruit.clone().sub(origin).applyQuaternion(chest.invert()).z
    chestGap=min(chestGap,forward-.05)
    spacing=min(spacing,fruit.distanceTo(v(...left)))
    return fruit.multiplyScalar(.951)
  }
}

const half=linenPeriod/2
for(const near of [true,false])for(const present of [0,1]){
  const saved=[]
  let previous,word=0,nod=0,base=0
  for(let i=-116;i<=96;i++){
    const time=half+i/60,result=sample(time,present,near)
    const {pose,porter,visit}=result
    const fruit=checkArms(pose)
    if(previous)speed=max(speed,fruit.distanceTo(previous)*60)
    if(!i){
      assert.ok(fruit.y>1.31&&fruit.y>base+.018)
      const p=visit.porter,bearer=v(p.x,0,-p.n)
      const target=fruit.clone().applyAxisAngle(v(0,1,0),yaw).add(vendor)
      const eyes=pose.turn+.34*(pose.gaze?.yaw??0)
      aim=max(aim,angle(yaw+eyes,bearing(vendor,bearer)),
        angle(p.yaw+porter.turn+.34*porter.gaze.yaw,bearing(bearer,target)))
    }
    if(!previous)base=fruit.y
    if(near&&pose.gaze.speak>.08){assert.ok(i<0);word++}
    if(porter.dip>.2){assert.ok(i>0);nod++}
    if(!(i%9))saved.push([time,result])
    previous=fruit
    frames++
  }
  assert.ok((!near||word>12)&&nod>8)
  for(const [time,expected] of saved.reverse())assert.deepEqual(sample(time,present,near),expected)
}
assert.ok(reach<.555&&bend<1.1&&palm>.97&&spacing>.22&&chestGap>.16)
assert.ok(speed<1.1&&aim<.1)
const mm=x=>Math.round(x*1000),deg=x=>Math.round(x*180/PI)
console.log({frames,reachMm:mm(reach),wristDegrees:deg(bend),palmUp:+palm.toFixed(3),
  sampleToFreeHandMm:mm(spacing),speed:+speed.toFixed(3),aimDegrees:deg(aim)})
