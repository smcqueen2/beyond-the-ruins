// Check the actual fitted practice meshes, including both articulated
// arm pieces, the gloved sword and the back of the moving shield.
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
 export * from './src/drill.js'
 export {partner} from './src/partner.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitGuard,household,practice,partner,cycle,practiceDuration=2*cycle}=mod.exports
const bytes=readFileSync('assets/watchman.glb')
const pose=household(new T.Scene())
for(const actor of [practice,partner]){
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const body=scene.getObjectByName('Watchman')
 const patrol=body.geometry
 const rig=fitGuard(scene,actor)
 const g=body.geometry
 assert.ok(g!==patrol&&g.index.count<patrol.index.count&&g.index.count%3===0)
 assert.ok(g.index.array.every(i=>!/^(Arm|Hand|Forearm)/.test(body.skeleton.bones[g.attributes.skinIndex.getX(i)].name)))
 const pieces=name=>scene.children.filter(o=>o.name===name)
 const arms=pieces('UpperSleeve'),guards=pieces('ArmGuard')
 const shield=scene.getObjectByName(actor===practice?'Buckler':'Heater')
 const sword=scene.getObjectByName('PracticeBlade')
 assert.equal(arms.length,2)
 assert.equal(guards.length,2)
 const z=new T.Vector3(0,0,1),p=new T.Vector3(),q=new T.Vector3()
 const inverse=new T.Quaternion()
 const gap=[Infinity,Infinity]
 let maxTurn=0,visits=0
 const proxy={...rig,side(...args){
  const [s,,,,shoulder,elbow,hand]=args
  // The hand target precedes the independently sampled boot slope.
  const action=args[11],slope=args[12],i=s>0?1:0
  assert.ok(Number.isFinite(slope.pitch)&&Number.isFinite(slope.bank))
  assert.ok(s>0?action.rotation?.isQuaternion:action.normal?.isVector3)
  const arm=arms[i],guard=guards[i],prop=s>0?sword:shield
  const prior=guard.quaternion.clone()
  rig.side(...args)
  visits++
  if(t>0)maxTurn=Math.max(maxTurn,guard.quaternion.angleTo(prior))
  assert.ok(arm.position.distanceTo(shoulder)<1e-6)
  assert.ok(guard.position.distanceTo(elbow)<1e-6)
  assert.ok(prop.position.distanceTo(hand)<1e-6)
  if(s>0)assert.ok(prop.quaternion.angleTo(action.rotation)<1e-6)
  else{
   q.copy(z).applyQuaternion(prop.quaternion)
   assert.ok(q.distanceTo(action.normal)<1e-6)
   for(const [j,piece] of [arm,guard].entries()){
    // Transform the plane instead of transforming thousands of vertices.
    const xyz=piece.geometry.attributes.position.array
    const offset=.04-p.subVectors(piece.position,hand).dot(q)
    const {x,y,z}=p.copy(q).applyQuaternion(inverse.copy(piece.quaternion).invert())
    let extent=-Infinity
    for(let k=0;k<xyz.length;k+=3)
     extent=Math.max(extent,x*xyz[k]+y*xyz[k+1]+z*xyz[k+2])
    gap[j]=Math.min(gap[j],offset-extent)
   }
  }
 }}
 let t
 for(let frame=0;frame<=practiceDuration*120;frame++){
  t=frame/120
  pose(t,0,id=>id===actor.id?proxy:null)
 }
 console.log(actor.id,{visits,gap,maxTurn})
 assert.equal(visits,2*(practiceDuration*120+1))
 assert.ok(Math.min(...gap)>.001,'Sleeve entered the shield')
 assert.ok(maxTurn<.25,'Forearm guard flipped')
}
