// Check actual cuff and cloth movement with the same skeleton, morphs
// and pose clock as the viewer. No image decoder is required in Node.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {fitResident} from './src/residents.js'
 export {household} from './src/household.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitResident,household,surfaceHeight}=mod.exports
const pose=household(new T.Scene(),[])
for(const [id,seconds] of [['walker',25.4],['shepherd',25],['carrier',14]]){
 const bytes=readFileSync('assets/'+id+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const body=scene.getObjectByName('Garment'),face=scene.getObjectByName('Face')
 const pattern=body.geometry.attributes.position.array.slice()
 const rig=fitResident(scene,id),legs=[],world=new T.Matrix4()
 const proxy={...rig,side(...args){
  const [s,hip,knee]=args
  legs[s>0?1:0]=new T.Line3(knee,hip)
  rig.side(...args)
 }}
 const draw=t=>{
  pose(t,0,false,(key,actor)=>{
   if(id!==key)return
   world.copy(actor.matrix)
   // At 0.9 s the old path passed straight through the landscape
   // camera. Protect the close and wider shots on both passes.
   if(id==='walker'){
    const {x,z}=actor.position
    for(const [east,north] of [[4.23,2.58],[3.7694,2.5744],[3.6378,2.5728]])
     assert.ok(Math.hypot(x-east,z+north)>.83,'Walker entered the practice camera')
   }
   return proxy
  })
  scene.updateMatrixWorld(true)
  body.skeleton.update()
 }
 draw(0)
 const {position,normal,skinIndex,cutPattern}=body.geometry.attributes
 const first=position.array.slice(),initial=normal.array.slice()
 const previous=new Float32Array(first.length)
 const palm=body.skeleton.getBoneByName('HandR'),old=new T.Quaternion()
 const points=[],fingers=[],soles=[],sleeves=[],deflection=[0,0]
 for(let i=0;i<position.count;i++){
  const bone=body.skeleton.bones[skinIndex.getX(i)]
  if(bone===palm)fingers.push(i)
  if(/^(Upper|Lower)[LR]$/.test(bone.name)){
   const y=pattern[i*3+1]
   sleeves.push({i,side:bone.name.endsWith('R')?1:0,sewn:y<.875||y>1.37})
  }
  if(bone.name.startsWith('Boot')&&position.getY(i)<.01)soles.push(i)
  if(cutPattern&&['Hem','Skirt'].includes(bone.name))points.push(i)
 }
 const p=new T.Vector3(),q=new T.Vector3()
 let min=1,jump=0,speed=0,travel=0,touches=0
 let acceleration=0,ground=0
 const track=legs.map(()=>({knee:new T.Vector3(),velocity:new T.Vector3()}))
 const left=new T.Vector3(),right=new T.Vector3()
 for(let frame=0;frame<=seconds*60;frame++){
  const t=frame/60
  draw(t)
  if(frame)speed=Math.max(speed,old.angleTo(palm.quaternion)*60)
  old.copy(palm.quaternion)
  // Sample the mesh itself to catch boots cutting through the hillside.
  let gap=Infinity
  for(const i of soles){
   body.getVertexPosition(i,p).applyMatrix4(world)
   gap=Math.min(gap,p.y-surfaceHeight(p.x,-p.z))
  }
  ground=Math.max(ground,Math.abs(gap))
  for(const [i,leg] of legs.entries()){
   const {knee,velocity}=track[i]
   p.copy(leg.start).applyMatrix4(world)
   q.subVectors(p,knee).multiplyScalar(60)
   if(frame>1)acceleration=Math.max(acceleration,60*q.distanceTo(velocity))
   knee.copy(p)
   velocity.copy(q)
  }
  if(id==='walker'&&t>=19.34&&t<=19.88){
   // The rolled brim is an ellipse in the moving head frame.
   const inv=face.quaternion.clone().invert()
   let radius=Infinity
   for(const i of fingers){
    body.getVertexPosition(i,p).sub(face.position).applyQuaternion(inv)
    if(p.y>.21&&p.y<.26)radius=Math.min(radius,Math.hypot(p.x/.126,p.z/.165))
   }
   assert.ok(radius>.97&&radius<1.05,'Fingers clear of brim at '+t+' radius '+radius)
   touches++
  }
  if(id==='shepherd'&&t>=4&&t<=5){
   assert.ok(p.set(0,0,1).applyQuaternion(palm.quaternion).y<-.75)
   touches++
  }
  if(id==='carrier'){
   if(t===0){
    right.copy(rig.basket.position)
    assert.ok(face.morphTargetInfluences[face.morphTargetDictionary.Smile]>.43)
   }
   if(t===11.5)left.copy(rig.basket.position)
  }
  for(const i of points){
   body.getVertexPosition(i,p)
   if(frame)jump=Math.max(jump,p.distanceTo(q.fromArray(previous,3*i)))
   p.toArray(previous,3*i)
   for(const leg of legs){
    const u=leg.closestPointToPointParameter(p,true)
    min=Math.min(min,leg.at(u,q).distanceTo(p)-(.08+.029*u))
   }
   travel=Math.max(travel,p.fromBufferAttribute(position,i).distanceTo(q.fromBufferAttribute(cutPattern,i)))
  }
  if(frame%30===0){
   assert.ok(normal.array.every(Number.isFinite))
   for(const {i,side,sewn} of sleeves){
    const d=p.fromBufferAttribute(position,i).distanceTo(q.fromArray(pattern,i*3))
    assert.ok(d<.02201&&!Number.isNaN(d),'sleeve beyond its fitted lining')
    if(sewn)assert.equal(d,0,'detached shoulder or cuff')
    deflection[side]=Math.max(deflection[side],d)
   }
  }
 }
 // Compare the same skeleton with a running cloth history and a seek
 // straight to that pose. A plain rerender must preserve the settled cut.
 if(points.length){
  const settled=position.array.slice()
  draw(seconds)
  assert.deepEqual(position.array,settled)
  draw(0)
  draw(seconds)
  let movement=0
  for(const i of points){
   const difference=p.fromBufferAttribute(position,i).distanceTo(q.fromArray(settled,3*i))
   if(cutPattern.getY(i)>=.955)assert.ok(difference<1e-6,'loose waistband')
   movement=Math.max(movement,difference)
  }
  assert.ok(movement>.005&&movement<.06,'unbounded or inactive simulated hem at '+movement+' m')
 }
 draw(0)
 assert.deepEqual(position.array,first)
 assert.deepEqual(normal.array,initial)
 console.log(id,{speed,acceleration,ground,deflection})
 assert.ok(deflection.every(d=>d>.002),'inactive resident sleeve')
 assert.ok(speed<8&&acceleration<55&&ground<.005)
 if(id==='carrier'){
  assert.ok(right.x-left.x>.12&&right.z-left.z>.10)
  assert.ok(right.distanceTo(rig.basket.position)<1e-6)
 }else{
  console.log({touches,points:points.length,min,jump,travel})
  assert.ok(touches>=30&&points.length>500)
  assert.ok(min>.0148&&jump<.035&&travel>.08&&travel<.25)
 }
}
