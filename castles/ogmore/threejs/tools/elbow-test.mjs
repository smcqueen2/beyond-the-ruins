// Check the posed equipment axes on both fighters. A sleeve can reach
// both joints and still spin the elbow cup into the inside of the arm.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {fitSleeves} from './src/watchman.js'
 export {upperSleeve,armGuard} from './src/equipment.js'
 export {exercise,practiceTime,practiceDuration} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitSleeves,upperSleeve,armGuard,exercise,practiceTime,practiceDuration,receive,hinge}=mod.exports
const axis=piece=>new T.Vector3(0,1,0).applyQuaternion(piece.quaternion)
const front=piece=>new T.Vector3(0,0,1).applyQuaternion(piece.quaternion)
const fps=240,root=new T.Object3D()
let closeFrames=0
function checkFighter(id){
 const sleeves=[upperSleeve(),upperSleeve()],guards=[armGuard(false),armGuard(true)]
 const fit=fitSleeves(guards,sleeves)
 const pommel=new T.Vector3(),nearest=new T.Vector3(),line=new T.Line3()
 let samples=0,alignment=1,turn=0,minimum=Infinity,close=0
 function check(action){
  const {s,shoulder,elbow}=action
  const i=s>0?1:0,arm=sleeves[i],guard=guards[i]
  const before=[arm.quaternion.clone(),guard.quaternion.clone()]
  fit(s,shoulder,elbow,action)
  const u=elbow.clone().sub(shoulder).normalize()
  const f=action.wrist.clone().sub(elbow).normalize()
  assert.ok(axis(arm).distanceTo(u)<1e-6&&axis(guard).distanceTo(f)<1e-6)
  const outside=u.clone().addScaledVector(f,-u.dot(f))
  if(outside.lengthSq()>1e-8){
   const lateral=f.clone().cross(u).normalize().multiplyScalar(s)
   assert.ok(front(arm).dot(lateral)>.95,'Buckle turned into the upper arm')
   alignment=Math.min(alignment,front(guard).dot(outside.normalize()))
  }
  if(samples>=2)turn=Math.max(turn,arm.quaternion.angleTo(before[0]),guard.quaternion.angleTo(before[1]))
  // The pommel centre is 129 mm below the handle in trainingSword().
  // Check its distance to the forearm axis. This is a clearance proxy,
  // not a triangle collision test. Do not count the loop seam twice.
  if(s>0&&samples<2*practiceDuration*fps){
   pommel.set(0,-.129,0).applyQuaternion(action.rotation).add(action.hand)
   line.set(elbow,action.wrist).closestPointToPoint(pommel,true,nearest)
   const gap=nearest.distanceTo(pommel)
   minimum=Math.min(minimum,gap)
   if(gap<.075)close++
  }
  samples++
 }
 return {check,finish(){
  assert.equal(samples,2*(practiceDuration*fps+1))
  assert.ok(alignment>.8,'The elbow cup has turned away from the outside of the elbow')
  assert.ok(turn*fps<30,'Sudden roll of the arm defences')
  assert.ok(minimum>.045,id+' pommel passed too close to the forearm')
  closeFrames+=close
  console.log(id,{samples,alignment,turn,minimum,closeSeconds:close/fps})
  for(const s of [-1,1])for(const line of [new T.Vector3(1,0,0),new T.Vector3(0,0,1)]){
   fit(s,new T.Vector3(),line,{upper:line,forearm:line})
   assert.ok(axis(guards[s>0?1:0]).distanceTo(line)<1e-6,'Straight elbow lost its axis')
  }
 }}
}
const blue=checkFighter('drill'),red=checkFighter('partner')
for(let frame=0;frame<=practiceDuration*fps;frame++){
 const t=practiceTime(frame/fps),pupil=exercise(t,root,hinge)
 const teacher=receive(t,root,hinge)
 pupil.sides.forEach(blue.check)
 teacher.sides.forEach(red.check)
}
blue.finish()
red.finish()
assert.ok(closeFrames/fps<=.55,'Excessive time near the sword forearms')
console.log('Combined seconds below 75 mm',closeFrames/fps)
