// Compare all seam points in the belt frame and watch for shoulder
// mail popping as either upper arm crosses the chest.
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
 export {mantleFit} from './src/mantle.js'
 export {exercise,practiceTime,practiceDuration} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {mantleFit,exercise,practiceTime,practiceDuration,receive,hinge}=mod.exports
const bytes=readFileSync('assets/watchman.glb')
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const sourceMesh=scene.getObjectByName('Mantle')
const root=new T.Object3D(),belt=new T.Object3D()
for(const role of ['drill','partner']){
 const mantle=sourceMesh.clone(),fit=mantleFit(mantle,belt)
 const {position,cutPattern,normal,_surface}=mantle.geometry.attributes
 const seam=[]
 for(let i=0;i<position.count;i++)if(cutPattern.getY(i)<-.019)seam.push(i)
 assert.equal(seam.length,64)
 const original=position.array.slice()
 const previous=position.array.slice()
 const p=new T.Vector3(),q=new T.Vector3(),beltSpace=new T.Matrix4()
 let first,reference,slip=0,jump=0,wrinkle=0,duration=0,at
 for(let i=0;i<=practiceDuration*60;i++){
  const t=practiceTime((i/60)%practiceDuration)
  let pose=exercise(t,root,hinge)
  if(role==='partner')pose=receive(t,root,hinge,
   pose.sides[1].tip.clone().applyMatrix4(root.matrix),pose.sides[0].boss.clone().applyMatrix4(root.matrix))
  const {lift,lean,twist,roll,sides}=pose
  belt.position.y=lift
  mantle.position.set(0,1.04+lift,0)
  mantle.rotation.set(lean-.025,twist,roll)
  mantle.scale.y=1+.014*Math.sin(t*1.77)
  const begin=performance.now()
  for(const {s,shoulder,upper} of sides)fit(s,shoulder,upper)
  duration+=performance.now()-begin
  if(!i)first=position.array.slice()
  beltSpace.copy(belt.matrix).invert().multiply(mantle.matrix)
  const held=seam.map(j=>new T.Vector3().fromBufferAttribute(position,j).applyMatrix4(beltSpace))
  reference??=held
  for(let j=0;j<seam.length;j++)slip=Math.max(slip,held[j].distanceTo(reference[j]))
  for(let j=0;j<position.count;j++){
   p.fromBufferAttribute(position,j)
   if(i){
    const step=p.distanceTo(q.fromArray(previous,j*3))
    if(step>jump){jump=step;at=[i/60,j]}
   }
   if(_surface.getX(j)===0&&cutPattern.getY(j)>.12)
    wrinkle=Math.max(wrinkle,p.distanceTo(q.fromArray(original,j*3)))
  }
  previous.set(position.array)
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
 }
 console.log(role,{jump,slip,wrinkle,at,ms:duration/(practiceDuration*60+1)})
 assert.ok(position.array.every((x,j)=>x===first[j]))
 assert.ok(slip<1e-6&&jump<.05&&wrinkle>.012)
}
