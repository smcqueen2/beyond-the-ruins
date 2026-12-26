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

const fps=240,start=cycle*2,steps=Math.round((practiceDuration-start)*fps)
const pupil=new T.Object3D(),teacher=new T.Object3D()
const history=new Map(),peak={knee:0,elbow:0,wrist:0},jerkSquared=[0,0]
for(let n=0;n<=steps;n++){
 const t=practiceTime(start+n/fps)
 const first=exercise(t,pupil,hinge)
 const tip=first.sides[1].tip.clone().applyMatrix4(pupil.matrix)
 const boss=first.sides[0].boss.clone().applyMatrix4(pupil.matrix)
 const second=receive(t,teacher,hinge,tip,boss)
 for(const [i,pose] of [first,second].entries()){
  const matrix=(i?teacher:pupil).matrix
  for(const side of pose.sides)for(const part of ['knee','elbow','wrist','tip']){
   if(!side[part])continue
   const key=i+':'+side.s+':'+part
   const pos=side[part].clone().applyMatrix4(matrix),prev=history.get(key)
   const velocity=prev&&pos.clone().sub(prev.pos).multiplyScalar(fps)
   const accel=prev?.velocity&&velocity.clone().sub(prev.velocity).multiplyScalar(fps)
   history.set(key,{pos,velocity,accel})
   if(!accel)continue
   if(part==='tip'){
    if(prev.accel)jerkSquared[i]+=accel.distanceToSquared(prev.accel)*fps*fps
   }else peak[part]=Math.max(peak[part],accel.length())
   const sinceHit=n/fps-pressureHits[0].t
   if(i===1&&side.s>0&&part==='wrist'&&sinceHit>-.26&&sinceHit<.18)
    assert.ok(velocity.y<0,'High cut reversed at '+n/fps+' s')
  }
 }
}
const tipJerk=jerkSquared.map(sum=>Math.sqrt(sum/(steps-2)))
console.log('Advancing exchange at 240 Hz, m/s² and m/s³',{peak,tipJerk})
assert.ok(peak.knee<40,'Sudden knee lock')
assert.ok(peak.elbow<55&&peak.wrist<55,'Arm snapped near a target')
assert.ok(Math.max(...tipJerk)<450,'Excessive blade-tip jerk')
