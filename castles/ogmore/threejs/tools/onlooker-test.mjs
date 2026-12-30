import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {household} from './src/household.js'
 export {fitGuard} from './src/watchman.js'
 export {observers,attend} from './src/onlookers.js'
 export {surfaceHeight} from './src/land.js'
 export {practiceDuration,openingHits} from './src/drill.js'
 export {supply} from './src/lodging.js'
 export {rangeFrame} from './src/offices.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {household,fitGuard,observers,attend,surfaceHeight,practiceDuration,openingHits,supply,rangeFrame}=mod.exports
const scene=new T.Scene(),pose=household(scene),range=rangeFrame()
const crates=Array.from({length:10},(_,i)=>supply(i,0)[0])
const bytes=readFileSync('assets/watchman.glb')
const model=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const actors={}
const facing=new T.Object3D()
facing.position.set(7.47,0,-6)
for(const route of observers){
 const delay=route.bow?.19:.09
 for(const {t} of openingHits){
  assert.ok(attend(route,facing,t+delay+.115).nod>.1,`${route.id} missed hit at ${t}`)
 }
 // No contact on the feint or the cut the pupil avoided.
 for(const t of [14.1,16.1])assert.equal(attend(route,facing,t+delay+.115).nod,0)
 const group=clone(model.scene),rig=fitGuard(group,route)
 const mesh=group.getObjectByName('Watchman')
 const {position,skinIndex}=mesh.geometry.attributes,soles=[]
 for(let i=0;i<position.count;i++)
  if(position.getY(i)<.01&&mesh.skeleton.bones[skinIndex.getX(i)].name.startsWith('Boot'))soles.push(i)
 actors[route.id]={group,rig,mesh,soles}
}
const p=new T.Vector3(),previous=new Map()
let blade,other,time,ground=0,speed=0,clearance=Infinity
const calls={},positions={},gaze={}
function detail(id,root){
 const world=v=>v.clone().applyMatrix4(root.matrix)
 if(id==='partner'||id==='drill')return {drape(){},body(){},side(...args){
  const [s,,,,,,hand]=args
  if(s>0)blade.push(new T.Line3(world(hand),world(args[11].tip)))
 }}
 if(!actors[id])return
 const {group,rig,mesh,soles}=actors[id]
 const pos=positions[id]=root.position.clone()
 if(other)assert.ok(pos.distanceTo(other)>3)
 other=pos
 for(const c of crates)assert.ok(Math.hypot(c.x-pos.x,c.y+pos.z)>1.2)
 assert.ok((pos.x-range.x)*-range.s+(-pos.z-range.y)*range.c>4.5)
 for(const edge of blade){
  pos.y=edge.start.y
  clearance=Math.min(clearance,edge.closestPointToPoint(pos,true,p).distanceTo(pos))
  assert.ok(clearance>2.35,`${id} within ${clearance} m of a blade at ${time} s`)
 }
 return {
  drape:rig.drape,
  body(...args){
   if(args[11]>.9)calls[id]??=time
   gaze[id]=args[2]+root.rotation.y
   rig.body(...args)
  },
  side(...args){
   const [s,hip,knee,ankle,shoulder,elbow,hand]=args
   for(const [a,b,len] of [[hip,knee,.4],[knee,ankle,.375],[shoulder,elbow,Math.hypot(.071,.295,.025)],
    [elbow,s>0?args[11].wrist:hand,s>0?Math.hypot(.06,.098,.233):Math.hypot(.018,.316,.098)]])
    assert.ok(Math.abs(a.distanceTo(b)-len)<1e-6)
   const key=id+s,grip=world(hand)
   if(previous.has(key))speed=Math.max(speed,60*previous.get(key).distanceTo(grip))
   previous.set(key,grip)
   rig.side(...args)
   if(s<0)return
   group.updateMatrixWorld(true)
   mesh.skeleton.update()
   let gap=Infinity
   for(const i of soles){
    mesh.getVertexPosition(i,p).applyMatrix4(root.matrix)
    gap=Math.min(gap,p.y-surfaceHeight(p.x,-p.z))
   }
   ground=Math.max(ground,Math.abs(gap))
  }
 }
}
// The usual lite and wall routes do not opt into the background actors.
pose(0)
const original=scene.children.map(o=>o.count)
detail.observers=observers
for(let i=0;i<=practiceDuration*60;i++){
 time=i/60
 blade=[]
 other=null
 pose(time,0,detail)
 if(time===9)for(const [a,b] of [['usher','yeoman'],['yeoman','usher']]){
  const d=positions[b].clone().sub(positions[a])
  assert.ok(Math.cos(gaze[a]-Math.atan2(d.x,d.z))>.95)
 }
 for(const mesh of scene.children)assert.ok(mesh.count<=mesh.instanceMatrix.count)
}
pose(0)
assert.deepEqual(scene.children.map(o=>o.count),original)
console.log({calls,ground,speed,clearance})
assert.ok(calls.usher>calls.yeoman+.7&&speed<4&&ground<.009)
