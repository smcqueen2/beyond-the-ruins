// Guard direction and leg loading in the retargeted solo take. Check both
// tempos, plus the return through the instructor's rolled sword grip.
import * as T from 'three'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {exercise,practiceTime,cycle} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {hinge} from './src/joints.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exercise,receive,practiceTime,cycle,hinge,surfaceHeight}=mod.exports
const pupil=new T.Object3D(),teacher=new T.Object3D()
const at=v=>v.clone().applyMatrix4(pupil.matrix)
const stands=new Map()
const V=(...p)=>new T.Vector3(...p)
let braced=0,counters=0,width=1,angle=0,palm=0,clearance=1
for(let i=0;i<2*cycle*240;i++){
 const beat=practiceTime(i/240),t=beat%cycle
 const pose=exercise(beat,pupil,hinge)
 const [shield,blade]=pose.sides
 const answer=receive(beat,teacher,hinge,at(blade.tip),at(shield.boss))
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
