// Test the optional moving shot independently of render speed and aspect.
// The static side view and the instructor's over-shoulder view are separate.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {exercise,practiceDuration} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {followPair,practiceFraming} from './src/follow-pair.js'
 export {surfaceHeight} from './src/land.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exercise,practiceDuration,receive,followPair,practiceFraming,surfaceHeight,hinge}=mod.exports
const rate=60,root=new T.Object3D(),aim=new T.Vector3()
// Left, right and top edges in CSS pixels. Protect the entire pill
// including its rounded corners. The 844 px layout is measured in Edge.
// At 568 px the two remaining controls are centred without Resume.
const footer={
 '844x390':[[14,298,320],[411,621,332],[735,830,342]],
 '667x375':[[14,298,305],[322,533,317],[558,653,327]],
 '568x320':[[32,316,250],[326,536,262]]
}
// Sample the same boot outline, ground tilt and ankle roll as the rig.
// An ankle centre alone misses a heel swinging over the switch.
const outline=Array.from({length:16},(_,i)=>new T.Vector3(
 .066*Math.cos(i*Math.PI/8),-.083,.06+.143*Math.sin(i*Math.PI/8)))
function boot({ankle,pivot,pitch=0}){
 const p=ankle.clone().applyMatrix4(root.matrix)
 const angle=pivot+root.rotation.y,c=Math.cos(angle),s=Math.sin(angle)
 const at=(x,z)=>surfaceHeight(p.x+x*c+z*s,-p.z+x*s-z*c)
 const slope=Math.atan2(at(0,-.08)-at(0,.18),.26)
 const bank=Math.atan2(at(.06,0)-at(-.06,0),.12)
 const axis=new T.Euler(pitch+slope,pivot,bank,'YXZ')
 return outline.map(v=>v.clone().applyEuler(axis).add(ankle).applyMatrix4(root.matrix))
}
const samples=[]
for(let i=0;i<=rate*practiceDuration;i++){
 const points=[],boots=[]
 for(const act of [exercise,receive]){
  const {lift,lean,roll,twist,sides}=act(i/rate,root,hinge)
  const collar=new T.Vector3(0,.47,0).applyEuler(new T.Euler(lean-.025,twist,roll))
  collar.y+=1.383+lift
  points.push(collar.applyMatrix4(root.matrix))
  for(const s of sides){
   const sole=s.ankle.clone().applyMatrix4(root.matrix)
   sole.y-=.083
   points.push(sole,s.wrist.clone().applyMatrix4(root.matrix))
   boots.push(...boot(s))
  }
 }
 samples.push({points,boots})
}
for(const [w,h] of [[1280,720],[390,844],[844,390],[667,375],[568,320],[320,568],[768,1024]]){
 const aspect=w/h,controls=footer[w+'x'+h]
 const {room,drop}=practiceFraming(h,aspect,true)
 const lens=Math.min(86,48*Math.max(1,Math.pow(1.46/aspect,.62)))
 const camera=new T.PerspectiveCamera(lens,aspect,.1,100)
 const before=camera.position.clone(),look=aim.clone()
 let x=0,y=0,turn=0,speed=0,clearance=Infinity
 let gap=Infinity
 const screen=new T.Vector3()
 for(const [i,{points,boots}] of samples.entries()){
  const t=i/rate
  followPair(t,camera.position,aim,room,drop)
  const eye=camera.position
  clearance=Math.min(clearance,eye.y-surfaceHeight(eye.x,-eye.z))
  camera.lookAt(aim)
  camera.updateMatrixWorld()
  if(controls)for(const v of boots){
   screen.copy(v).project(camera)
   const px=(1+screen.x)*w/2,py=(1-screen.y)*h/2
   for(const [left,right,top] of controls)
    if(px>=left&&px<=right)gap=Math.min(gap,top-py)
  }
  for(const p of points){
   const q=p.clone().project(camera)
   x=Math.max(x,Math.abs(q.x))
   y=Math.max(y,Math.abs(q.y))
   assert.ok(q.z>0&&q.z<1)
  }
  if(i){
   speed=Math.max(speed,eye.distanceTo(before)*rate)
   turn=Math.max(turn,look.angleTo(aim.clone().sub(eye))*rate)
  }
  look.subVectors(aim,eye)
  before.copy(eye)
  followPair(t+practiceDuration,eye,aim,room,drop)
  assert.ok(eye.distanceTo(before)<1e-9)
 }
 console.log(w,h,{x,y,turn,speed,clearance,footerGap:controls?gap:undefined})
 if(controls)assert.ok(Number.isFinite(gap)&&gap>=2,'Boot near controls at '+w+'x'+h+': '+gap+' px')
 assert.ok(x<.96&&y<.96&&turn<.55&&speed<2&&clearance>.75)
}
