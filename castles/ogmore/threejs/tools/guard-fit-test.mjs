// Guard direction and leg loading in the retargeted solo take. Check both
// tempos, plus the return through the instructor's rolled sword grip.
import * as T from 'three'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {exercise,practiceTime,practiceDuration,cycle,cuts} from './src/drill.js'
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
 const beat=practiceTime(i/240),t=beat%cycle
 const pose=exercise(beat,pupil,hinge)
 const [shield,blade]=pose.sides
 const answer=receive(beat,teacher,hinge,at(blade.tip),at(shield.boss))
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
 // The instructor leans into each block before yielding at the waist.
 // Check relative to the hit, so this holds through the tempo change.
 for(const [hit] of mod.exports.cuts){
  const age=t-hit
  if(Math.abs(age)<.012)assert.ok(pose.lean>.24&&answer.lean>.21,'Missing brace')
  if(Math.abs(age-.26)<.012)assert.ok(answer.lean<.073,'Missing recoil')
 }
 // The pupil ducks the second feint with a change of line and a
 // higher guard. Merely playing the original stroke faster fails.
 if(Math.abs(t-2.92)<.015){
  const lifted=at(blade.hand).y-pupil.position.y
  assert.ok(beat<cycle?lifted<1.15:lifted>1.26)
 }
 // Continue across the buckler instead of stopping on contact.
 // The second pass should clear the opposite side.
 const age=t-7.51
 if(Math.abs(age)>.021&&Math.abs(age)<.04){
  const point=right.tip.clone().applyMatrix4(teacher.matrix).sub(at(shield.boss))
  assert.ok(point.x*Math.sign(age)*(beat<cycle?1:-1)>.012)
  assert.ok(point.y*Math.sign(age)<-.006)
 }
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
  // Sample the thigh and knee line during the low backswing.
  for(let n=0;n<=8;n++){
   const p=at(knee.clone().lerp(hip,n/8))
   clearance=Math.min(clearance,edge.closestPointToPoint(p,true,V()).distanceTo(p))
  }
 }
 assert.ok(stands.size>=1)
 if([1.54,3.59,5.78,6.35].some(hit=>Math.abs(hit-t)<.03)){
  const forward=teacher.position.clone().sub(pupil.position).setY(0).normalize()
  const normal=shield.normal.clone().transformDirection(pupil.matrix)
  width=Math.min(width,feet[0].distanceTo(feet[1]))
  angle=Math.max(angle,forward.angleTo(normal))
  assert.ok(pose.lift<-.094&&pose.lift>-.21)
  assert.ok(Math.abs(pupil.rotation.y+pose.twist)<.84)
  assert.ok(Math.abs(feet[0].z-feet[1].z)>.55)
  braced++
 }
 if(Math.abs(t-7.51)<.16){
  const arm=answer.sides[1]
  palm=Math.max(palm,arm.forearm.angleTo(V(0,0,1).applyQuaternion(arm.rotation)))
  assert.ok(arm.elbow.x>.18)
  counters++
 }
}
console.log({braced,counters,width,angle,palm,clearance})
assert.ok(braced>100&&width>.67&&angle<.32&&clearance>.19)
assert.ok(counters>120&&palm<1.65)
const limits={hip:25,knee:50,sword:50,board:185,belt:40,front:55,back:60,elbow:110,buckler:80,point:220}
for(const [name,limit] of Object.entries(limits)){
 const {peak,longest}=tracks[name]
 console.log(name,{peakAcceleration:peak,longestHold:longest/240})
 assert.ok(peak<limit&&longest/240<(name==='front'?.5:.35),name)
}
