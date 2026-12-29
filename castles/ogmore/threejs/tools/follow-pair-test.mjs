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
 export {followPair} from './src/follow-pair.js'
 export {surfaceHeight} from './src/land.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exercise,practiceDuration,receive,followPair,surfaceHeight,hinge}=mod.exports
const rate=60,root=new T.Object3D(),aim=new T.Vector3()
const samples=[]
for(let i=0;i<=rate*practiceDuration;i++){
 const points=[]
 for(const act of [exercise,receive]){
  const {lift,lean,roll,twist,sides}=act(i/rate,root,hinge)
  const collar=new T.Vector3(0,.47,0).applyEuler(new T.Euler(lean-.025,twist,roll))
  collar.y+=1.383+lift
  points.push(collar.applyMatrix4(root.matrix))
  for(const s of sides){
   const sole=s.ankle.clone().applyMatrix4(root.matrix)
   sole.y-=.083
   points.push(sole,s.wrist.clone().applyMatrix4(root.matrix))
  }
 }
 samples.push(points)
}
for(const [w,h] of [[1280,720],[390,844],[844,390],[320,568],[768,1024]]){
 const aspect=w/h,ease=T.MathUtils.smoothstep
 const safe=1+.14*(1-ease(h,390,595))*ease(aspect,1,1.55)
 const room=safe+.18*(1-ease(aspect,.4,.72))
 const lens=Math.min(86,48*Math.max(1,Math.pow(1.46/aspect,.62)))
 const camera=new T.PerspectiveCamera(lens,aspect,.1,100)
 const before=camera.position.clone(),look=aim.clone()
 let x=0,y=0,turn=0,speed=0,clearance=Infinity
 for(const [i,points] of samples.entries()){
  const t=i/rate
  followPair(t,camera.position,aim,room)
  const eye=camera.position
  clearance=Math.min(clearance,eye.y-surfaceHeight(eye.x,-eye.z))
  camera.lookAt(aim)
  camera.updateMatrixWorld()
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
  followPair(t+practiceDuration,eye,aim,room)
  assert.ok(eye.distanceTo(before)<1e-9)
 }
 console.log(w,h,{x,y,turn,speed,clearance})
 assert.ok(x<.96&&y<.96&&turn<.55&&speed<2&&clearance>.75)
}
