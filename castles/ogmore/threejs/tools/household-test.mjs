import assert from 'node:assert/strict'
import {drape} from '../src/drape.mjs'
import motion from '../src/household-motion.json' with {type:'json'}
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'
import {checkBow} from '../../../../scripts/living/check-bow.mjs'

const brake=t=>drape(t,d=>({angle:0,spin:d>t?1:0,stride:0}),0)
assert.ok(brake(.1).hang>.02)
assert.equal(brake(.7).hang,0)
assert.deepEqual(brake(.1),brake(.1))
for(const [name,curve] of Object.entries(motion.gait)){
 assert.equal(curve[0],curve.at(-1),name+' seam')
 assert.ok(Math.max(...curve)>0&&Math.min(...curve)<0,name+' centred')
}

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {nextContact,openingHits,cuts,practicePath,practiceTime,practiceDuration,cycle} from './src/drill.js'
 export {contacts} from './src/contact.js'
 export {household} from './src/household.js'
 export {signal,armPose} from './src/gestures.js'
 export {flock} from './src/flock.js'
 export {sentry,ramparts} from './src/patrols.js'
 export {observers} from './src/onlookers.js'
 export {standIns} from './src/stand-ins.js'
 export {bow,provisions,spearhead,greatHelm,trainingSword,kneeCop,armGuard,buckler,heater} from './src/equipment.js'
 export {axis,plan} from './src/model.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {household,sentry,axis,plan,surfaceHeight}=mod.exports
const scene=new T.Scene(),pose=household(scene,[])
const floorScene=new T.Scene()
const contact=mod.exports.contacts(floorScene,{register:()=>()=>{}})
const patch=floorScene.children[0]
const actor=new T.Object3D()
actor.position.set(3.8,surfaceHeight(3.8,2.2),-2.2)
actor.updateMatrix()
for(const rise of [0,.04,.18]){
 contact.start()
 contact.stamp(actor,new T.Vector3(0,.083+rise,0),.45)
 contact.finish()
 assert.equal(patch.visible,rise<.13)
 if(!patch.visible)continue
 const {position,contact:mask}=patch.geometry.attributes
 assert.equal(patch.geometry.drawRange.count,96)
 assert.equal(mask.getZ(0)===1,rise===0)
 for(let i=0;i<25;i++)assert.ok(Math.abs(position.getY(i)-surfaceHeight(position.getX(i),-position.getZ(i))-.007)<.0001)
}
contact.dispose()
assert.equal(floorScene.children.length,0)
const [bridge,length]=axis(plan.bridge)
const [round,cloth]=scene.children
const matrix=new T.Matrix4()
function centre(batch,i){
 batch.getMatrixAt(i,matrix)
 return new T.Vector3().setFromMatrixPosition(matrix)
}
function along(p){return (p.x-bridge.x)*bridge.c-(p.z+bridge.y)*bridge.s}
const maxLeaf=JSON.parse(readFileSync('reports/drawbridge-clearance.json')).maxX
const gate=axis(plan.gate)[0].sub(0,0,-Math.PI/2)
pose(0)
const colors=scene.children.map(m=>m.instanceColor.array.slice())
const counts=scene.children.map(m=>m.count)
let margin=Infinity
const ends=[]
for(let i=0;i<=972;i++){
 const t=i/60,angle=Math.sin(t)**2
 pose(t,angle)
 const shaft=centre(cloth,cloth.count-5)
 const shaftMatrix=matrix.clone()
 const grip=centre(round,round.count-7)
 const onShaft=new T.Vector3(0,.158/2.12,0).applyMatrix4(shaftMatrix)
 assert.ok(grip.distanceTo(onShaft)<.00001)
 assert.ok(new T.Vector3(0,-.5,0).applyMatrix4(shaftMatrix).y>=sentry.floor-.001)
 assert.ok(shaft.y>=sentry.floor+1.059)
 const matrices=scene.children.map(m=>m.instanceMatrix.array.slice())
 pose(t,angle,(_,root)=>{
  const p=root.position
  const across=(p.x-gate.x)*gate.c-(p.z+gate.y)*gate.s
  const station=-(p.x-gate.x)*gate.s-(p.z+gate.y)*gate.c
  assert.ok(Math.abs(across)+.55<1.175&&Math.abs(station)+.55<1.75)
  ends.push(station)
  margin=Math.min(margin,along(p)-maxLeaf-.55)
  const base=root.matrix.clone()
  return {
   body(lift,lean,turn,dip,seat,time,twist,nod,carry,sway,tilt){
    const x=.319-.157*T.MathUtils.smoothstep(angle,.38,.91)
    const tip=new T.Vector3(x,1.218+carry-.158*Math.cos(tilt),.313-.158*Math.sin(tilt)).applyMatrix4(base)
    assert.ok(tip.distanceTo(shaft)<.001)
    const socket=new T.Vector3(x,1.218+carry+.902*Math.cos(tilt),.313+.902*Math.sin(tilt)).applyMatrix4(base)
    assert.ok(socket.distanceTo(new T.Vector3(0,.5,0).applyMatrix4(shaftMatrix))<.00001)
   },
   side(s,hip,knee,ankle,shoulder,elbow,hand){
    if(s<0){
     assert.ok(Math.abs(shoulder.distanceTo(elbow)-Math.hypot(.071,.295,.025))<1e-6)
     assert.ok(Math.abs(hand.distanceTo(elbow)-Math.hypot(.018,.316,.098))<1e-6)
    }
    assert.ok(ankle.y>=.083&&Math.abs(hip.distanceTo(knee)-.4)<1e-6)
    assert.ok(Math.abs(ankle.distanceTo(knee)-.375)<1e-6)
   }
  }
 })
 for(const [j,m] of scene.children.entries()){
  assert.ok(m.count<counts[j]&&counts[j]<=m.instanceMatrix.count)
  assert.deepEqual(m.instanceColor.array,colors[j])
  assert.deepEqual(m.instanceMatrix.array.slice(0,m.count*16),matrices[j].slice(0,m.count*16))
 }
 if(t===5){
  const basket=centre(cloth,8)
  assert.ok(Math.abs(basket.y-.155*.97-surfaceHeight(basket.x,-basket.z))<.001)
 }
}
for(const t of [0,.94,3,6,8,11,13,15]){
 let prev
 for(let i=0;i<=100;i++){
  const progress=i/100
  let off
  pose(t,progress,()=>({
   body(){},side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,action){
    if(s<0){
     off=hand.clone()
     assert.ok(Math.abs(hand.distanceTo(elbow)-Math.hypot(.018,.316,.098))<1e-6)
     if(prev)assert.ok(hand.distanceTo(prev)<.116,'Gate signal jump')
     prev=off
    }else if(progress>=.91){
     const grip=new T.Vector3(0,.175,0).applyQuaternion(action.rotation).add(hand)
     assert.ok(grip.distanceTo(off)<1e-6)
    }
   }
  }))
 }
}
assert.ok(margin>1&&Math.max(...ends)-Math.min(...ends)>2)
console.log({counts,margin,poses:973,contact:'paving, shaft, grip, basket',stableColours:true})

// Swapping a resident in the middle of a batch must not move or recolour a
// later person, the shared props or the flock. Compare all eight combinations.
const ids=['walker','carrier','shepherd']
const batchParts=[
 [14,18,4,14,18,19],
 [4,4,7,4,12,5]
]
const owners=[1,2,0,4,0,0]
function slots(mesh){
 return Array.from({length:mesh.count},(_,i)=>[
  ...mesh.instanceMatrix.array.slice(16*i,16*i+16),
  ...mesh.instanceColor.array.slice(3*i,3*i+3)
 ])
}
for(const t of [0,2,3,5,9,11,13,18,23]){
 pose(t)
 const base=[slots(round),slots(cloth)]
 for(let mask=1;mask<8;mask++){
  const seen=new Set()
  pose(t,0,false,(id,root)=>{
   const bit=1<<ids.indexOf(id)
   assert.ok(bit>0)
   if(!(mask&bit))return
   const origin=root.matrix.clone()
   assert.ok(origin.elements.every(Number.isFinite))
   return {
    body(...args){assert.ok(args.every(Number.isFinite))},
    side(sign,hip,knee,ankle,shoulder,elbow,hand){
     seen.add(id+sign)
     for(const p of [hip,knee,ankle,shoulder,elbow,hand])assert.ok(p.toArray().every(Number.isFinite))
     const point=ankle.clone().applyMatrix4(origin)
     assert.ok(point.y>=surfaceHeight(point.x,-point.z)+.075)
     if(id==='carrier'&&(sign<0||t%14<=4.56||t%14>=7.79)){
      const rim=new T.Vector3(...base[1][8].slice(12,15))
      const grip=hand.clone().applyMatrix4(origin)
      assert.ok(Math.abs(grip.y-rim.y-.165*.97)<.001)
      assert.ok(Math.abs(Math.hypot(grip.x-rim.x,grip.z-rim.z)-.208*.97)<.001)
     }
    }
   }
  })
  for(const [j,mesh] of [round,cloth].entries()){
   let first=0
   const expected=[]
   for(const [index,count] of batchParts[j].entries()){
    if(!(mask&owners[index]))expected.push(...base[j].slice(first,first+count))
    first+=count
   }
   assert.equal(first,base[j].length)
   assert.deepEqual(slots(mesh),expected)
  }
  assert.equal(seen.size,ids.filter((id,i)=>mask&(1<<i)).length*2)
 }
}
console.log('Resident swaps, hand targets, ground clearance, props and sheep passed')

const load=mod.exports.provisions(),tip=mod.exports.spearhead()
const apple=load.getObjectByName('Apple')
for(const {geometry:g} of [load,tip,apple]){
 for(const a of Object.values(g.attributes)){
  assert.equal(a.count,g.attributes.position.count)
  assert.ok(a.array.every(Number.isFinite))
 }
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
 g.computeBoundingBox()
}
assert.equal(load.geometry.boundingBox.min.y,0)
assert.ok(Math.abs(tip.geometry.boundingBox.max.y-.222)<1e-6)
const frame=new T.Matrix4(),rightHand=new T.Vector3()
let highest=0
for(let i=0;i<840;i++){
 const t=i/60
 pose(t)
 const basket=centre(cloth,8)
 let checks=0
 pose(t,0,false,(id,root)=>id!=='carrier'?null:{
  basket:load,
  body(){frame.copy(root.matrix)},
  side(s,hip,knee,ankle,shoulder,elbow,hand){
   for(const [a,b,length] of [[shoulder,elbow,.252676],[elbow,hand,.298157],
      [hip,knee,.40],[knee,ankle,.368]]){
    assert.ok(Math.abs(a.distanceTo(b)-length)<1e-6,'Unreachable joint at '+t)
   }
   const grip=hand.clone().applyMatrix4(root.matrix)
   if(s>0)rightHand.copy(hand)
   if(s<0||t<=4.56||t>=7.79){
    assert.ok(Math.abs(grip.y-basket.y-.165*.97)<.001)
    assert.ok(Math.abs(Math.hypot(grip.x-basket.x,grip.z-basket.z)-.208*.97)<.001)
   }else assert.ok(Math.abs(basket.y-.155*.97-surfaceHeight(basket.x,-basket.z))<.001)
   checks++
  }
 })
 highest=Math.max(highest,apple.position.y)
 if(t>=5.32&&t<=6.98){
  const delta=rightHand.clone().sub(load.position).sub(apple.position)
  assert.ok(delta.distanceTo(new T.Vector3(.029,.016,-.014))<1e-6)
 }else assert.ok(apple.position.distanceTo(new T.Vector3(.002,.358,-.005))<1e-6)
 assert.equal(checks,2)
 assert.ok(load.position.clone().applyMatrix4(frame).distanceTo(basket.setY(basket.y-.155*.97))<.001)
}
assert.ok(highest>.68)
console.log('840 carrier poses, loaded grips, apple contact and limb lengths passed')

// The longer round trip lasts 25.4 seconds, including both turns.
let legs=0,previousArm,raisedFrames=0
const planted=new Map()
let holds=0
let contacts=0,roll=0,shift=0
const standing=new Map()
for(let i=0;i<1524;i++){
 const t=i/60
 pose(t,0,false,(id,root)=>id==='carrier'?null:{
  body(){},
  side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch){
   for(const [a,b,length] of [[shoulder,elbow,.3],[elbow,hand,.338],
      [hip,knee,.40],[knee,ankle,.375]]){
    assert.ok(Math.abs(a.distanceTo(b)-length)<1e-6,id+' unreachable at '+t)
   }
   if(id==='walker'&&s>0){
    if(previousArm){
     assert.ok(previousArm.hand.distanceTo(hand)<.075,'Hand jump at '+t)
     assert.ok(previousArm.elbow.distanceTo(elbow)<.075,'Elbow jump at '+t)
    }
    if(hand.y>1.6)raisedFrames++
    previousArm={hand,elbow}
   }
   const foot=ankle.clone().applyMatrix4(root.matrix)
   assert.ok(foot.y-surfaceHeight(foot.x,-foot.z)>=.08*root.scale.y)
   const key=id+s,prev=planted.get(key)
   // Consecutive grounded frames must retain the same world position
   // during the start, cruise and braking portions of the walk.
   const fixed=standing.get(key)
   const atRest=Math.abs(foot.y-surfaceHeight(foot.x,-foot.z)-(id==='walker'?.082:.083)*root.scale.y)<1e-7
   if(atRest){
    if(fixed){
     assert.ok(fixed.distanceTo(foot)<.0001,'Stance drift at '+id+' '+t)
     contacts++
    }
    standing.set(key,foot)
   }else standing.delete(key)
   roll=Math.max(roll,Math.abs(pitch))
   shift=Math.max(shift,Math.abs(hip.x-.097*s))
   if(Math.abs(pivot)>1e-6&&atRest){
    if(prev){
     assert.ok(prev.distanceTo(foot)<1e-6,'Sliding foot during turn')
     holds++
    }
    planted.set(key,foot)
   }else planted.delete(key)
   legs++
  }
 })
}
assert.equal(legs,1524*4)
assert.ok(raisedFrames>29&&raisedFrames<80)
assert.ok(holds>250)
assert.ok(contacts>2500&&roll>.18&&shift>.025)
console.log({contacts,roll,shift})
console.log('Both walking routes, terrain and arm and leg lengths passed')

const watchScene=new T.Scene(),guardPose=household(watchScene)
const tracks=new Map(mod.exports.ramparts.map(route=>[route.id,route]))
const distances=new Map(),checks=new Set(),previousCheck={}
const cord=checkBow(mod.exports.bow().geometry,1)
let stringHand
for(let i=0;i<2100;i++){
 const time=i/60
 guardPose(time,0,(id,root)=>{
  const route=tracks.get(id)
  if(!route)return
  const {frame:a,end:b,floor,scale}=route
  const p=root.position
  const along=(p.x-a.x)*a.c-(p.z+a.y)*a.s
  const across=-(p.x-a.x)*a.s-(p.z+a.y)*a.c
  assert.ok(Math.abs(across)<.00001&&along>=-.00001&&along<=Math.hypot(a.x-b.x,a.y-b.y)+.00001)
  assert.equal(p.y,floor)
  distances.set(id,Math.max(distances.get(id)||0,along))
  if((i+id.length)%3===0)return
  return {
   body(...values){assert.ok(values.every(Number.isFinite))},
   side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,action){
    const boot=ankle.clone().applyMatrix4(root.matrix)
    assert.ok(boot.y>=floor+.082*scale)
    assert.ok(Math.abs(-(boot.x-a.x)*a.s-(boot.z+a.y)*a.c)<.17)
    if(route.bow&&s<0){
     stringHand=hand.clone()
     assert.ok(Math.abs(elbow.distanceTo(shoulder)-Math.hypot(.071,.295,.025))<1e-6)
     assert.ok(Math.abs(elbow.distanceTo(hand)-Math.hypot(.018,.316,.098))<1e-6)
     if(previousCheck[id])assert.ok(previousCheck[id].distanceTo(elbow)<.105,'elbow jumped '+id+' '+time)
     previousCheck[id]=elbow.clone()
    }
    if(s>0){
     if(!route.bow)assert.ok(hand.x===.319&&hand.z===.313)
     else{
      const age=(time+route.offset)%(2*(route.seconds+route.rest))-route.seconds
      if(age>.97&&age<route.rest*.55-.92){
       const p=stringHand.sub(hand).applyQuaternion(action.rotation.clone().invert())
       assert.ok(Math.hypot(p.x-cord.x,p.z-cord.z)<1e-6&&p.y>.08&&p.y<.23)
       checks.add(id)
      }
     }
     assert.ok(Math.abs(elbow.distanceTo(shoulder)-Math.hypot(.071,.295,.025))<1e-6)
     assert.ok(Math.abs(elbow.distanceTo(action.wrist)-Math.hypot(.06,.098,.233))<1e-6)
     const grip=new T.Vector3(.011,.018,.055).applyQuaternion(action.rotation).add(action.wrist)
     assert.ok(grip.distanceTo(hand)<1e-6)
    }
   }
  }
 })
 for(const mesh of watchScene.children)assert.ok(mesh.count<=mesh.instanceMatrix.count)
}
guardPose(0)
assert.equal(checks.size,2)
assert.equal(distances.size,4)
assert.ok([...distances.values()].every(d=>d>2))
assert.deepEqual(watchScene.children.map(o=>o.count),[223,62])
console.log('Wall patrols and partial swaps passed',Object.fromEntries(distances))

// The compact coat follows the rising knee farther than the detailed one.
// Check the bottom half of the string against the animated hem triangles.
for(const route of [...tracks.values(),...mod.exports.observers].filter(r=>r.bow)){
 const cast=mod.exports.standIns(new T.Scene(),[route]),resolve=cast.replace()
 const {geometry,skeleton}=cast.mesh
 const {skinIndex}=geometry.attributes,indices=geometry.index.array
 const {x,z}=checkBow(geometry,1,16)
 const ray=new T.Ray(new T.Vector3(x,0,z),new T.Vector3(0,-1,0))
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3()
 const inverse=new T.Matrix4()
 const vertex=(i,p)=>cast.mesh.getVertexPosition(indices[i],p).applyMatrix4(inverse)
 for(let i=0;i<=390;i++){
  guardPose.perform(i/12,{posts:[route]},resolve)
  inverse.copy(skeleton.bones[16].matrixWorld).invert()
  for(let j=0;j<indices.length;j+=3){
   if(skinIndex.getX(indices[j])!==0)continue
   if(ray.intersectTriangle(vertex(j,a),vertex(j+1,b),vertex(j+2,c),false,hit))
    assert(hit.y<-.84,route.id+' string crossed coat at '+i/12)
  }
 }
}

// Follow the entire performance, including the return to the starting pose.
const drillStance=new Map()
let shieldCentre,prevShield,minGap=Infinity,shieldSpeed=0
let groundGap=Infinity,clothRange=0
let firstTip,prevTip,peakSpeed=0,lowest=Infinity,reach=0
for(let i=0;i<=mod.exports.practiceDuration*60;i++){
 guardPose(i/60,0,(id,root)=>id!=='drill'?null:{
  drape(){},
  body(lift){lowest=Math.min(lowest,lift)},
  side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,action){
   const world=p=>p.clone().applyMatrix4(root.matrix)
   const p=world(ankle)
   const gap=p.y-surfaceHeight(p.x,-p.z)-.083
   assert.ok(gap>=-.00001)
   if(gap<.00001){
    if(drillStance.has(s))assert.ok(p.distanceTo(drillStance.get(s))<.0001)
    drillStance.set(s,p)
   }else drillStance.delete(s)
   for(const [a,b,d] of [[hip,knee,.4],[ankle,knee,.375],[shoulder,elbow,Math.hypot(.071,.295,.025)]])
    assert.ok(Math.abs(a.distanceTo(b)-d)<1e-6)
   if(s<0){
    assert.ok(Math.abs(elbow.distanceTo(hand)-Math.hypot(.018,.316,.098))<1e-6)
    shieldCentre=world(action.boss)
    if(prevShield)shieldSpeed=Math.max(shieldSpeed,shieldCentre.distanceTo(prevShield)*60)
    prevShield=shieldCentre
    return
   }
   const tip=world(action.tip)
   groundGap=Math.min(groundGap,tip.y-surfaceHeight(tip.x,-tip.z))
   const edge=new T.Line3(world(hand),tip)
   const closest=edge.closestPointToPoint(shieldCentre,true,new T.Vector3())
   minGap=Math.min(minGap,shieldCentre.distanceTo(closest))
   assert.ok(Math.abs(tip.distanceTo(world(hand))-.855)<1e-6)
   firstTip??=tip
   if(prevTip)peakSpeed=Math.max(peakSpeed,prevTip.distanceTo(tip)*60)
   reach=Math.max(reach,firstTip.distanceTo(tip))
   prevTip=tip
  }
 })
}
for(const make of [mod.exports.greatHelm,mod.exports.trainingSword,mod.exports.kneeCop,mod.exports.armGuard,()=>mod.exports.armGuard(true),mod.exports.buckler,mod.exports.heater]){
 const g=make().geometry
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
}
for(let i=0;i<mod.exports.practiceDuration*60;i++){
 const {practicePath,practiceDuration}=mod.exports
 const t=i/60
 const a=drape(t,d=>practicePath(t-d),0)
 const b=drape(t+practiceDuration,d=>practicePath(t+practiceDuration-d),0)
 assert.ok(Math.abs(a.hang-b.hang)<1e-9)
 clothRange=Math.max(clothRange,Math.abs(a.hang))
}
console.log({peakSpeed,lowest,reach,minGap,shieldSpeed,groundGap,clothRange})
assert.ok(groundGap>.13&&clothRange>.08)
assert.ok(minGap>.222&&shieldSpeed<6)
assert.ok(prevTip.distanceTo(firstTip)<1e-5&&lowest<-.16&&reach>1&&peakSpeed<16)

{
// Exercise the production callbacks. Check every landing, reach and both
// faces of the drill, including frames *between* the marked contacts.
const {openingHits,cuts,practiceDuration,practiceTime,nextContact,cycle}=mod.exports
const grounded=new Map(),firstMark=new Map(),stops=new Map(),prior=new Map()
const salutes={},travel=new Map(),landings=new Map()
const crossings=new Map()
let bindSamples=0,rocks=0,worst=0,closest=1,minimumDepth=1,fastest=0
let pupil,frame
for(let i=0;i<=2*cycle*120;i++){
 const t=i/120
 assert.ok(Math.abs(practiceTime(t)-t)<1e-8)
 const beat=openingHits.find(h=>t>=h.t&&t<=h.end)
 guardPose(t,0,(id,root)=>{
  if(id!=='partner'&&id!=='drill')return
  const blue=id==='drill'
  const world=p=>p.clone().applyMatrix4(root.matrix)
  frame={origin:root.position.clone(),planted:0}
  return {
   drape(){},body(){},
   side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,action){
    const key=id+s,shoe=world(ankle),air=shoe.y-surfaceHeight(shoe.x,-shoe.z)-.083
    assert.ok(air>=-1e-7)
    if(air<1e-9){
     const plant=grounded.get(key),yaw=pivot+root.rotation.y
     if(plant){
      assert.ok(plant.shoe.distanceTo(shoe)<1e-6)
      assert.ok(Math.abs(plant.yaw-yaw)<1e-6)
      assert.ok(t-plant.t<3.1,'Foot planted too long at '+t)
     }else{
      grounded.set(key,{shoe,yaw,t})
      if(i)landings.set(key,(landings.get(key)||0)+1)
     }
     frame.planted++
    }else grounded.delete(key)
    firstMark.set(key,firstMark.get(key)||shoe)
    travel.set(key,Math.max(travel.get(key)||0,shoe.distanceTo(firstMark.get(key))))
    for(const [a,b,length] of [[hip,knee,.4],[ankle,knee,.375],[shoulder,elbow,Math.hypot(.071,.295,.025)],
      [elbow,action.wrist,s<0?Math.hypot(.018,.316,.098):Math.hypot(.06,.098,.233)]]){
     worst=Math.max(worst,Math.abs(a.distanceTo(b)-length))
    }
    if(s<0){
     frame.boss=world(action.boss)
     frame.normal=action.normal.clone().transformDirection(root.matrix)
     if(Math.abs(frame.normal.x)>.06)rocks++
     if(i)fastest=Math.max(fastest,prior.get(key).distanceTo(frame.boss)*120)
     prior.set(key,frame.boss)
     return
    }
    assert.ok(frame.planted>=1,'Both feet airborne at '+t)
    frame.tip=world(action.tip)
    frame.grip=world(hand)
    const sword=new T.Line3(frame.grip,frame.tip)
    assert.ok(sword.closestPointToPoint(frame.boss,true,new T.Vector3()).distanceTo(frame.boss)>(blue?.22:.41))
    if(t>8.5&&t<10.5&&action.tip.y-hand.y>.849&&hand.y>1.3)salutes[id]??=t
    if(blue){pupil=frame;return}
    if(beat){
     const plane=(frame.origin.z+pupil.origin.z)/2
     function edge({grip,tip},sign){
      const f=(plane-grip.z)/(tip.z-grip.z),r=.855*f
      assert.ok(r>.45&&r<.5)
      const at=grip.clone().lerp(tip,f)
      at.x-=sign*(.032-.014*(r-.075)/.78)
      return at
     }
     const left=edge(pupil,1),right=edge(frame,-1)
     assert.ok(Math.abs(left.distanceTo(right)-.0012)<1e-6)
     // Measure the slide relative to the fighters, independent of footwork.
     const at=left.lerp(right,.5).sub(pupil.origin.clone().lerp(frame.origin,.5))
     const path=crossings.get(beat.t)??{start:at}
     path.end=at
     crossings.set(beat.t,path)
     bindSamples++
    }
    for(const [source,target,kind] of [[pupil,frame,'heater'],[frame,pupil,'buckler']]){
     const offset=source.tip.clone().sub(target.boss)
     const depth=offset.dot(target.normal)
     const radial=offset.addScaledVector(target.normal,-depth).length()
     if(kind==='heater'&&radial<.394)minimumDepth=Math.min(minimumDepth,depth)
     if(kind==='buckler'&&radial<.195)closest=Math.min(closest,depth)
     if(radial>(kind==='heater'?.227:.18)||depth>(kind==='heater'?.0032:.0532))continue
     const hit=openingHits.find(h=>h.kind===kind&&Math.abs(h.t-t)<.014)
     assert.ok(hit,'Unplanned contact at '+t)
     stops.set(hit.t,true)
     if(kind==='heater'){
      const [,x,y]=cuts.find(([sec])=>sec===hit.t)
      assert.ok(Math.hypot(offset.x-x,offset.y-y)<.056)
     }else assert.ok(radial<.06)
    }
   }
  }
 })
}
assert.ok(rocks>250&&fastest<2.5&&worst<1e-6)
assert.ok(minimumDepth>.0029&&minimumDepth<.0032&&closest>.0529&&closest<.0532)
assert.deepEqual([...stops.keys()],[1.54,2.68,5.78,6.35,7.51,12.59,14.86,17.03,19.13])
assert.ok(landings.size===4&&Math.min(...landings.values())>=12&&Math.min(...travel.values())>.36)
assert.ok(bindSamples>=115)
const slides=[...crossings.values()].map(({start,end})=>end.clone().sub(start))
assert.equal(slides.length,3)
assert.ok(slides[0].y<-.1&&slides[1].y>.1,'First slide should fall and second rise')
assert.ok(slides[2].x<-.1&&slides[2].y<-.28,'Final parry must carry the blades down and aside')
assert.ok(salutes.drill>salutes.partner+.35)
const expected=[1.54,2.68,3.67,5.78,6.35,7.51,12.59,14.86,17.03,18.14,19.13,21.1,24.74,26.3,28.24]
let seek=0
for(let i=0;i<expected.length*3;i++){
 const next=nextContact(seek)
 assert.ok(next>seek)
 assert.ok(Math.abs(practiceTime(next)-expected[i%expected.length])<1e-6)
 seek=next
}
console.log('Opening pair at 120 Hz',{travel,landings,minimumDepth,closest,bindSamples,salutes,worst})

}

const {signal,armPose}=mod.exports
for(const [id,start,peak,end] of [['guard',.08,.93,1.98],['lookout',1.12,2.2,3.26],
 ['archer',15.76,16.72,17.76],['sentry',17.08,18,19.23]]){
 const arm=armPose()
 const handAt=t=>{
  arm.solve(0,0,0,signal(id,t),t)
  return arm.hand.clone()
 }
 const high=handAt(peak)
 assert.ok(high.y>1.5&&handAt(start).y<.87&&handAt(end).y<.87)
 assert.deepEqual(handAt(peak),high)
 let prev=handAt(start)
 for(let t=start;t<end;t+=1/60){
  const p=handAt(t)
  assert.ok(p.distanceTo(prev)<.059,'Hand discontinuity '+id)
  prev=p
 }
}
console.log('Signal timing, reach, continuity and replay passed')

const sheep=mod.exports.flock(),feet=sheep.group.getObjectByName('Hooves')
const heads=sheep.group.getObjectByName('Muzzles')
assert.equal(feet.count,12)
assert.equal(heads.count,3)
function flockFrame(t){
 pose(t,0,false,null,sheep.pose)
 const positions=[]
 for(const mesh of sheep.group.children){
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  positions.push(...mesh.instanceMatrix.array)
 }
 return positions
}
const startFrame=flockFrame(0)
let height=0
for(let i=0;i<1500;i++){
 flockFrame(i/60)
 for(let j=0;j<12;j++){
  const p=centre(feet,j)
  assert.ok(Math.abs(surfaceHeight(p.x,-p.z)-p.y)<.0001)
 }
 if(i===110)height=centre(heads,0).y
 if(i===235)assert.ok(centre(heads,0).y>height+.32)
}
assert.deepEqual(flockFrame(0),startFrame)
let strokes=0
for(const lap of [0,25]){
 let lastPalm
 for(let frame=180;frame<=354;frame++){
  const time=lap+frame/60
  let palm
  pose(time,0,false,(id,root)=>id==='shepherd'?{
   body(){},side(s,hip,knee,ankle,shoulder,elbow,hand){
    if(s>0)palm=hand.clone().applyMatrix4(root.matrix)
   }
  }:null,sheep.pose)
  if(lastPalm)assert.ok(palm.distanceTo(lastPalm)<.06,'Hand jump by the sheep')
  lastPalm=palm
  if(frame<237||frame>306)continue
  const skull=new T.Matrix4()
  heads.getMatrixAt(0,skull)
  const q=palm.clone().applyMatrix4(skull.invert())
  const clearance=q.y-(.075+.104*Math.sqrt(1-(q.x/.142)**2))
  assert.ok(Math.abs(q.z+.034)<.001&&Math.abs(clearance-.017)<.001)
  strokes++
 }
}
assert.equal(strokes,140)
console.log('Shepherd hand follows the moving crown',strokes)
console.log('All twelve hoof contacts, response and replay passed')
