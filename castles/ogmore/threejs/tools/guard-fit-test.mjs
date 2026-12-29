// World-space loading, intent and equipment clearance at both ends of a cut.
import * as T from 'three'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {exercise,practiceTime,practiceDuration,cycle,openingHits} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {hinge} from './src/joints.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exercise,receive,practiceTime,practiceDuration,cycle,hinge,surfaceHeight}=mod.exports
const pupil=new T.Object3D(),teacher=new T.Object3D()
const at=v=>v.clone().applyMatrix4(pupil.matrix)
const stands=new Map()
const V=(...p)=>new T.Vector3(...p)
// A take can hit every mark and still hold the same pose for seconds
// or reverse in one frame. Measure world-space movement at playback
// speed, including the second pass through the exercise.
const tracks={}
function track(name,root,local){
 const state=tracks[name]??={hold:0,longest:0,peak:0}
 const point=local.clone().applyMatrix4(root.matrix)
 if(state.point){
  const velocity=point.clone().sub(state.point).multiplyScalar(240)
  state.hold=velocity.length()<.03?state.hold+1:0
  state.longest=Math.max(state.longest,state.hold)
  if(state.velocity)state.peak=Math.max(state.peak,velocity.distanceTo(state.velocity)*240)
  state.velocity=velocity
 }
 state.point=point
}
let braced=0,counters=0,width=1,angle=0,palm=0,clearance=1
// Sample the closing exchange and the first two frames of the next
// loop too. A new guard must join both ends of the advancing sequence.
for(let i=0;i<=practiceDuration*240+2;i++){
 const beat=practiceTime(i/240),t=beat
 const pose=exercise(beat,pupil,hinge)
 const [shield,blade]=pose.sides
 const answer=receive(beat,teacher,hinge)
 const [left,right]=answer.sides
 track('hip',teacher,right.hip)
 track('knee',teacher,right.knee)
 track('sword',teacher,right.elbow)
 track('board',teacher,left.elbow)
 track('belt',pupil,blade.hip.clone().lerp(shield.hip,.5))
 track('front',pupil,blade.knee)
 track('back',pupil,shield.knee)
 track('elbow',pupil,blade.elbow)
 track('buckler',pupil,shield.boss)
 track('point',pupil,blade.tip)
if(beat>=2*cycle)continue
 const edge=new T.Line3(at(blade.hand),at(blade.tip))
 const feet=[]
 for(const {s,hip,knee,ankle,pivot} of pose.sides){
  const boot=at(ankle)
  feet.push(boot)
  const mark=stands.get(s),yaw=pivot+pupil.rotation.y
  if(boot.y-.083-surfaceHeight(boot.x,-boot.z)<1e-9){
   if(mark)assert.ok(mark.boot.distanceTo(boot)<1e-6&&Math.abs(yaw-mark.yaw)<1e-6)
   stands.set(s,{boot,yaw})
  }else stands.delete(s)
  for(let n=0;n<=8;n++){
   const p=at(knee.clone().lerp(hip,n/8))
   clearance=Math.min(clearance,edge.closestPointToPoint(p,true,V()).distanceTo(p))
  }
 }
 assert.ok(stands.size>=1)
 for(const {t:hit,kind} of mod.exports.openingHits){
  if(kind==='bind')continue
  const age=t-hit,blue=kind==='heater'
  const [attacker,defender]=blue?[pose,answer]:[answer,pose]
  if(Math.abs(age)<.014){
   const defendingRoot=blue?teacher:pupil
   const forward=(blue?teacher:pupil).position.clone().sub((blue?pupil:teacher).position).setY(0).normalize()
   const normal=defender.sides[0].normal.clone().transformDirection(defendingRoot.matrix)
   angle=Math.max(angle,forward.negate().angleTo(normal))
   assert.ok(attacker.lean>.2&&defender.lean>.1,'Missing brace '+t)
   assert.ok(attacker.lift<-.1&&attacker.lift>-.22)
   if(blue){
    width=Math.min(width,feet[0].distanceTo(feet[1]))
    assert.ok(Math.abs(pupil.rotation.y+pose.twist)<.9)
    braced++
   }
  }
  if(Math.abs(age-.26)<.012)assert.ok(defender.lean<.1,'Missing recoil '+t)
  if(!blue&&Math.abs(age)<.14){
   const arm=answer.sides[1]
   palm=Math.max(palm,arm.forearm.angleTo(V(0,0,1).applyQuaternion(arm.rotation)))
   counters++
  }
 }
 // The pupil reads the feint, then withdraws outside the following cut.
 if(t>=13.99&&t<=14.16)assert.ok(shield.boss.y>1.47)
 if(t>=16.06&&t<=16.17){
  assert.ok(pose.lean<-.075&&pose.lift<-.155)
  assert.ok(at(shield.boss).distanceTo(right.tip.clone().applyMatrix4(teacher.matrix))>.28)
 }
}
console.log({braced,counters,width,angle,palm,clearance})
assert.ok(braced>35&&width>.49&&angle<.24&&clearance>.19)
assert.ok(counters>180&&palm<1.8)
// Judge the silhouette at the instant of each shield strike. A tip can
// reach its target with the sword hand hidden behind the attacker's own
// guard, or with both knees bent side by side. Measure along the yard's
// fight line so a wide lateral stance cannot hide a missing forward step.
let rising=0,falling=0,clear=0
for(const {t,kind} of mod.exports.openingHits){
 if(kind==='bind')continue
 const blue=kind==='heater',root=blue?pupil:teacher
 const {sides:[off,arm]}=(blue?exercise:receive)(t,root,hinge)
 const z=v=>v.clone().applyMatrix4(root.matrix).z
 const lead=Math.abs(z(arm.ankle)-z(off.ankle))
 const ahead=(blue?1:-1)*(z(arm.hand)-z(off.boss))
 const slope=arm.tip.y-arm.hand.y
 assert.ok(lead>.32,'Square stance at '+t)
 assert.ok(arm.wrist.distanceTo(arm.shoulder)>.38,'Folded sword arm at '+t)
 assert.ok(ahead>.045,'Sword hand buried in the guard at '+t)
 if(ahead>.1)clear++
 if(slope>.29)rising++
 if(slope<-.32)falling++
}
assert.ok(clear>=7&&rising&&falling,'Insufficient variety in the shield attacks')
// Track the tip in the moving shield's frame. A descending cut should
// carry on past the mark, without skidding down the board or speeding
// up a second time on the way out. Distances are in the face plane.
for(const t of [1.54,2.68,17.03]){
 const blue=mod.exports.openingHits.find(hit=>hit.t===t).kind==='heater'
 const attacker=blue?pupil:teacher,defender=blue?teacher:pupil
 const points=[]
 for(let i=0;i<=42;i++){
  const when=t+i/240
  const attack=(blue?exercise:receive)(when,attacker,hinge).sides[1]
  const guard=(blue?receive:exercise)(when,defender,hinge).sides[0]
  const point=attack.tip.clone().applyMatrix4(attacker.matrix)
  point.applyMatrix4(defender.matrix.clone().invert()).sub(guard.hand)
  const face=new T.Quaternion().setFromUnitVectors(V(0,0,1),guard.normal)
  points.push(point.applyQuaternion(face.invert()).setZ(0))
 }
 const travel=points[0].distanceTo(points[16])
 let minimum=Infinity,recovery=0
 for(let i=1;i<points.length;i++){
  const speed=240*points[i].distanceTo(points[i-1])
  minimum=Math.min(minimum,speed)
  recovery=Math.max(recovery,speed-minimum)
 }
 console.log('Shield at',t,{travel,recovery})
 assert.ok(travel>.11&&travel<.21,'Lost the check on the cut at '+t)
 assert.ok(recovery<.5,'Blade raced away after the check at '+t)
}
const limits={hip:22,knee:40,sword:55,board:55,belt:20,front:40,back:40,elbow:55,buckler:55,point:110}
for(const [name,limit] of Object.entries(limits)){
 const {peak,longest}=tracks[name]
 console.log(name,{peakAcceleration:peak,longestHold:longest/240})
 assert.ok(peak<limit&&longest/240<(name==='front'?.5:.35),name)
}
