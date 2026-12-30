// World-space derivatives include the arm solve, torso twist and footwork.
// Keep the sampling rate fixed so short reversals can't hide between frames.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {exercise,practiceTime,practiceDuration,pressureHits,cycle} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exercise,practiceTime,practiceDuration,pressureHits,cycle,receive,hinge}=mod.exports

const fps=240,steps=practiceDuration*fps
const pupil=new T.Object3D(),teacher=new T.Object3D()
const history=new Map()
const rounds=[cycle,cycle,practiceDuration-2*cycle].map(duration=>({
 duration,peak:{knee:0,elbow:0,wrist:0},jerkSquared:[0,0],turns:[[Infinity,-Infinity],[Infinity,-Infinity]]
}))
// Prime from the previous lap so the joins count in the same
// derivative budget as the strikes, including the return to guard.
for(let n=-3;n<steps;n++){
 const t=practiceTime(n/fps)
 const {peak,jerkSquared,turns}=rounds[Math.floor(t/cycle)]
 const first=exercise(t,pupil,hinge)
 const second=receive(t,teacher,hinge)
 for(const [i,pose] of [first,second].entries()){
  const root=i?teacher:pupil,matrix=root.matrix
  turns[i][0]=Math.min(turns[i][0],root.rotation.y)
  turns[i][1]=Math.max(turns[i][1],root.rotation.y)
  for(const side of pose.sides)for(const part of ['knee','elbow','wrist','tip']){
   if(!side[part])continue
   const key=i+':'+side.s+':'+part
   const pos=side[part].clone().applyMatrix4(matrix),prev=history.get(key)
   const velocity=prev&&pos.clone().sub(prev.pos).multiplyScalar(fps)
   const accel=prev?.velocity&&velocity.clone().sub(prev.velocity).multiplyScalar(fps)
   history.set(key,{pos,velocity,accel})
   if(!accel||n<0)continue
   if(part==='tip'){
    if(prev.accel)jerkSquared[i]+=accel.distanceToSquared(prev.accel)*fps*fps
   }else peak[part]=Math.max(peak[part],accel.length())
   const sinceHit=t-2*cycle-pressureHits[0].t
   if(i===1&&side.s>0&&part==='wrist'&&sinceHit>-.26&&sinceHit<.18)
    assert.ok(velocity.y<0,'High cut reversed at '+n/fps+' s')
  }
 }
}
for(const [i,{duration,peak,jerkSquared,turns}] of rounds.entries()){
 const tipJerk=jerkSquared.map(sum=>Math.sqrt(sum/(duration*fps)))
 const arc=turns.map(([a,b])=>(b-a)*180/Math.PI)
 console.log('Round',i+1,'at 240 Hz, m/s², m/s³ and degrees',{peak,tipJerk,arc})
 assert.ok(peak.knee<40,'Sudden knee lock')
 assert.ok(peak.elbow<55&&peak.wrist<55,'Arm snapped near a target')
 assert.ok(Math.max(...tipJerk)<450,'Excessive blade-tip jerk')
 assert.ok(Math.min(...arc)>(i===2?18:30),'Hips remained square')
}
