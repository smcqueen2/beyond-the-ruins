import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {fitGuard} from './src/watchman.js'
 export {household} from './src/household.js'
 export {practice,cycle,practiceDuration,openingHits,instructorTrack} from './src/drill.js'
 export {helmView} from './src/helm.js'
 export {partner} from './src/partner.js'
 export {attention} from './src/attention.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitGuard,household,practice,partner,cycle,practiceDuration,attention,openingHits,instructorTrack,helmView}=mod.exports
const bytes=readFileSync('assets/watchman.glb')
const pose=household(new T.Scene())
// The instructor moves off line. Check the helmet follows through
// both passes, including between hits and immediately after a seek.
const eye=new T.Vector3(),target=new T.Vector3()
for(let i=0;i<2*cycle*60;i++){
 const t=i/60,{x,n}=instructorTrack(t)
 const bank=helmView(t,eye,target)
 assert.ok(Number.isFinite(bank)&&eye.distanceTo(target)>.9)
 assert.ok(Math.hypot(target.x-x,target.z+n)<.1,`helm lost instructor at ${t}`)
}
const helm=t=>[helmView(t,eye,target),...eye,...target]
const reply=helm(7.55)
helm(16.1)
assert.deepEqual(helm(7.55),reply)
// Exercise a single loaded actor with the other on its fallback.
for(const actor of [practice,partner]){
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const rig=fitGuard(scene,actor),face=scene.getObjectByName('Face')
 const key=k=>face.morphTargetInfluences[face.morphTargetDictionary[k]]
 const at=t=>{
  pose(t,0,(id,root)=>{
   if(id!==actor.id)return
   scene.position.copy(root.position)
   scene.quaternion.copy(root.quaternion)
   scene.scale.copy(root.scale)
   return rig
  })
  return ['Blink','Left','Right','Down','Up','Focus','Lift','Smile'].map(key)
 }
 const peak=at(0)
 for(let i=0;i<=practiceDuration*60;i++){
  at(i/60).forEach((v,k)=>{
   assert.ok(v>=0&&v<=1)
   peak[k]=Math.max(v,peak[k])
  })
  assert.equal(key('Left')*key('Right')+key('Up')*key('Down')+key('Smile'),0)
 }
 assert.ok(peak[0]>.99&&peak.slice(1,5).every(v=>v>.05))
 const start=at(0),end=at(practiceDuration)
 assert.ok(start.every((v,i)=>Math.abs(v-end[i])<1e-6))
 const guard=at(2*cycle+1.76)
 assert.ok(guard[5]>.19)
 assert.equal(guard[0]>.6,actor===practice)
 assert.equal(at(2*cycle+5.26)[0]>.6,actor===partner)
 assert.deepEqual(at(2*cycle+1.76),guard)
 for(const {t,kind} of openingHits){
  const defending=kind==='bind'||kind===(actor===practice?'buckler':'heater')
  assert.equal(at(t+.025)[0]>.3,defending,`${actor.id} blink after ${kind} at ${t}`)
 }
 for(const t of [14.1,16.1])assert.ok(at(t)[0]<.1)
 const aim=(x,y)=>face.localToWorld(new T.Vector3(x,y+.176,2.1))
 for(const t of [14.1,16.1]){
  const marks={brow:aim(0,0),hand:aim(.5,-.3)}
  assert.ok(attention(face,false,t,marks).yaw>.25)
 }
 const read=(brow,hand)=>attention(face,true,1.25,{brow,hand})
 assert.ok(read(aim(0,0),aim(.5,-.3)).yaw>.25)
 assert.ok(read(aim(0,0),aim(-.5,.3)).down<-.2)
 console.log(actor.id,'peak eye controls',peak.map(v=>v.toFixed(2)).join(' '))
}
