// Follow the single visible apple through the two independently posed
// costumes. Keep model-space skin tests separate from timing tests.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {cast} from './cast.mjs'
import {loadFor} from './duties.mjs'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const code=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
    export {person} from './people.js'
    export {errands,hash,journey,marketPeriod} from './errands.mjs'
    export {marketVisit} from './market-visit.mjs'`},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',code.outputFiles[0].text)(lib,require)
const {person,errands,hash,journey,marketPeriod,marketVisit}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['walker','shepherd']){
  const bytes=readFileSync(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...args)=>new T.Vector3(...args)
const {min,max}=Math
const socket=v(.226,.112,.005).applyAxisAngle(v(1,0,0),.31)
const mm=x=>+(x*1000).toFixed(2)
const check=(p,q,label)=>assert.ok(p.distanceTo(q)<1e-5,label+' '+mm(p.distanceTo(q))+' mm')

async function actor(index,lite){
  const route=errands.kenfig[index],role=route[0]
  const seed=hash('kenfig/route/'+index)
  const item=person(T,{role,seed,lite,urls,walking:true,coat:cast.kenfig[1],trim:cast.kenfig[2],
    duty:index?loadFor('kenfig',index,errands.kenfig):undefined})
  const {group}=item
  function pose(time,height,visit){
    const q=journey(route,time,seed),h=height(q.x,q.n)
    const s=Math.sin(q.yaw),c=Math.cos(q.yaw)
    q.ground=(u,w)=>height(q.x+c*u+s*w,q.n+s*u-c*w)-h
    q.visit=visit
    group.position.set(q.x,h,-q.n)
    group.rotation.y=q.yaw
    item.update(time,true,q)
    group.updateMatrixWorld(true)
  }
  pose(0,()=>0,marketVisit(0,()=>0))
  if(!lite)assert.ok(await item.ready)
  const body=group.getObjectByName(role+(lite?' · distance':' · portrait'))
  const bones=body.skeleton.bones
  return {body,bones,pose,group}
}

// These parts are rigid in their individual joint frames. The sleeves,
// which bend with the arm, are sampled through the actual skin below.
function part(body,joint,surface){
  const {index,attributes:{skinIndex,skinWeight,_surface,position}}=body.geometry
  const faces=[],points=new Map()
  function point(i){
    assert.equal(skinIndex.getX(i),joint)
    assert.equal(skinWeight.getX(i),1)
    if(!points.has(i))points.set(i,v().fromBufferAttribute(position,i))
    return points.get(i)
  }
  for(let k=0;k<index.count;k+=3){
    const i=index.getX(k)
    if(skinIndex.getX(i)===joint&&_surface.getX(i)===surface){
      const face=new T.Triangle(point(i),point(index.getX(k+1)),point(index.getX(k+2)))
      if(face.getArea()>1e-12)faces.push(face)
    }
  }
  assert.ok(faces.length>0)
  return {faces,points}
}
const scratch=v()
function closest(faces,point){
  let d=Infinity
  for(const face of faces){
    face.closestPointToPoint(point,scratch)
    const sq=scratch.distanceToSquared(point)
    d=min(d,sq)
  }
  return Math.sqrt(d)
}

function radius(points,centre){
  let r=0
  for(const p of points)r=max(r,p.distanceTo(centre))
  return r
}

// Positive upper bound on the smallest skin-to-peel gap. Take the
// closest approach in both directions, including the apple's dimple.
function touching(faces,apple,toHand,centre,scale){
  const inverse=toHand.clone().invert(),p=v()
  let gap=1
  for(const face of faces){
    face.closestPointToPoint(centre,p)
    if(p.distanceToSquared(centre)>.05**2)continue
    gap=min(gap,scale*closest(apple.faces,p.applyMatrix4(inverse)))
    for(const point of apple.points.values()){
      p.copy(point).applyMatrix4(toHand)
      face.closestPointToPoint(p,scratch)
      gap=min(gap,p.distanceTo(scratch))
    }
  }
  return gap
}

for(const lite of [true,false]){
  const visitor=await actor(0,lite),porter=await actor(1,lite)
  const grip=visitor.bones[8],left=porter.bones[5],apple=porter.bones[16]
  const hand=part(visitor.body,8,4),peel=part(porter.body,16,1)
  const neighbours=part(porter.body,5,1)
  const sleeve=[],attrs=visitor.body.geometry.attributes
  for(let j=0;j<attrs.position.count;j++)if(attrs.skinIndex.getX(j)===6)sleeve.push(j)
  assert.ok(sleeve.length)
  // Average the symmetric rings, excluding the two indented poles.
  const rings=[]
  for(const [i,p] of peel.points){
    const z=p.z*Math.cos(.31)-p.y*Math.sin(.31)
    if(Math.hypot(p.x-.226,z-.005)>1e-6)rings.push(i)
  }
  const scale=porter.body.parent.scale.x
  const staff=new T.Line3(),toTray=new T.Matrix4(),toHand=new T.Matrix4()
  const centre=v(),drawn=v(),basket=v(),local=v(),p=v(),q=v()
  const basketFrame=new T.Matrix4().makeRotationX(.31).setPosition(.226,0,0)
  // Conservative bounds around the lip and the other six apples in
  // the level tray. Sample fingers and the blended sleeve against them.
  const rim=new T.Box3(v(-.218,-.051,-.134),v(.218,.075,.134))
  const load=new T.Box3(),untilt=basketFrame.clone().invert()
  for(const fruit of neighbours.points.values())load.expandByPoint(p.copy(fruit).applyMatrix4(untilt))
  const radiusM=radius(peel.points.values(),socket)*scale
  let gripPoint,low=1,high=0,held=0,travel=0,span=0,reach=0
  let staffGap=1,sleeveGap=1,palmGap=1,otherGap=1,returned=0,fingerGap=1
  const times=Array.from({length:55},(_,i)=>(i-27)/18)
  times.push(0,.53,1,-.6,-1.4,marketPeriod,marketPeriod+.31,marketPeriod+.86)
  // Reverse the gradient for about 40 mm either way at the meeting.
  for(const grade of [0,.035,-.035]){
    const height=(x,n)=>grade*((30-x)*.68+(n-25.55)*.74)
    for(const t of times){
      const visit=marketVisit(t,height)
      visitor.pose(t,height,visit)
      porter.pose(t,height,visit)
      assert.ok(porter.body.visible&&visitor.body.visible)
      centre.copy(socket).applyMatrix4(apple.matrixWorld)
      drawn.setScalar(0)
      for(const i of rings)drawn.add(porter.body.getVertexPosition(i,p).applyMatrix4(porter.body.matrixWorld))
      drawn.divideScalar(rings.length)
      check(centre,drawn,'visible fruit')
      basket.copy(socket).applyMatrix4(left.matrixWorld)
      const d=drawn.distanceTo(basket)
      travel=max(travel,d)
      if(!visit.apple){
        check(drawn,basket,'return to basket')
        if(t>.75)returned++
      }
      if(visit.reach)check(drawn,p.fromArray(visit.aim).applyMatrix4(visitor.group.matrixWorld),'aim')
      // The second hand must neither leave the opposite handle nor
      // slip with a clamped wrist while the basket rises.
      check(p.set(.452,0,0).applyMatrix4(left.matrixWorld),
        q.setFromMatrixPosition(porter.bones[8].matrixWorld),'basket grip')
      assert.ok(left.quaternion.angleTo(porter.bones[8].quaternion)<1e-6)
      for(const who of [visitor,porter])for(const i of [3,6]){
        const b=who.bones
        p.set(i===3?-.013:.013,0,-.064).applyMatrix4(b[i+2].matrix)
        q.set(0,-.562,0).applyMatrix4(b[i+1].matrix)
        check(p,q,'wrist')
        reach=max(reach,p.distanceTo(b[i].position))
      }
      toHand.copy(grip.matrixWorld).invert().multiply(apple.matrixWorld)
      local.copy(socket).applyMatrix4(toHand)
      // Even a sphere enclosing every peel vertex cannot cut through
      // the fingers further than this, including approach and release.
      low=min(low,closest(hand.faces,local)-radiusM)
      if(visit.reach===1){
        gripPoint??=local.clone()
        span=max(span,gripPoint.distanceTo(local))
        high=max(high,touching(hand.faces,peel,toHand,local,scale))
        held++
      }
      toTray.multiplyMatrices(left.matrixWorld,basketFrame).invert()
      for(const point of hand.points.values()){
        p.copy(point).applyMatrix4(grip.matrixWorld).applyMatrix4(toTray)
        palmGap=min(palmGap,rim.distanceToPoint(p)*scale)
        fingerGap=min(fingerGap,load.distanceToPoint(p)*scale)
      }
      for(const i of sleeve){
        visitor.body.getVertexPosition(i,p).applyMatrix4(visitor.body.matrixWorld).applyMatrix4(toTray)
        sleeveGap=min(sleeveGap,rim.distanceToPoint(p)*scale)
      }
      // Pad the entire walking stick by the radius of its rounded knob.
      const pole=visitor.bones[5].matrixWorld
      staff.start.set(0,-1.13,0).applyMatrix4(pole)
      staff.end.set(0,.596,0).applyMatrix4(pole)
      p.set(.226,0,0).applyMatrix4(left.matrixWorld)
      staffGap=min(staffGap,staff.closestPointToPoint(p,true,q).distanceTo(p)-.25-.038)
      local.copy(drawn).applyMatrix4(toTray).applyMatrix4(basketFrame)
      otherGap=min(otherGap,closest(neighbours.faces,local)*scale)
    }
  }
  console.log({lite,held,returned,travelMm:mm(travel),gripDriftMm:mm(span),wristMm:mm(reach),
    touchBoundsMm:[mm(low),mm(high)],sleeveMm:mm(sleeveGap),palmMm:mm(palmGap),
    staffMm:mm(staffGap),fruitMm:mm(otherGap-radiusM),fingerMm:mm(fingerGap)})
  assert.ok(held>50&&returned>10&&travel>.3&&travel<.5,'missing lift or return')
  assert.ok(span<1e-5&&reach<.56,'grip moved or wrist clamped')
  assert.ok(low>-.004&&high<(lite?.01:.004),'finger contact')
  assert.ok(palmGap>.01&&sleeveGap>.02&&staffGap>.25,'basket clearance')
  assert.ok(otherGap>=radiusM&&fingerGap>.003,'neighbouring apples')
}
