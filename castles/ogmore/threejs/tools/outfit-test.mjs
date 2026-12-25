import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {expression} from '../src/expression.mjs'

// Inspect the geometry via the same attribute mapping used in the viewer.
// Substitute a texture stub in Node where no image decoder is available.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
for(const actor of ['watchman','carrier','walker','shepherd']){
 const bytes=readFileSync('assets/'+actor+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const kinds=new Set()
 let garments=0,blends=0
 const face=scene.getObjectByName('Face')
 assert.ok(face.isMesh&&face.material.roughnessMap&&face.material.normalMap)
 const animate=expression(face,actor==='watchman'?'guard':actor)
 const get=()=>face.morphTargetInfluences.slice()
 animate(0)
 const before=get(),peaks=before.slice()
 assert.equal(before.length,actor==='watchman'?12:8)
 if(actor==='watchman'){
  for(const name of ['lookout','archer','bowman','sentry']){
   const pos=face.geometry.morphAttributes.position[face.morphTargetDictionary[name]]
   assert.ok(pos.array.some(x=>Math.abs(x)>.002))
  }
 }
 for(let i=0;i<840;i++){
  animate(i/60)
  get().forEach((x,k)=>{
   assert.ok(Number.isFinite(x)&&x>=0&&x<=1)
   peaks[k]=Math.max(peaks[k],x)
  })
 }
 for(const key of ['Blink','Left','Right','Focus','Smile']){
  const i=face.morphTargetDictionary[key]
  assert.ok(peaks[i]>(key==='Blink'?.98:.03))
  assert.ok(face.geometry.morphAttributes.position[i].array.some(v=>Math.abs(v)>.0001))
 }
 animate(0)
 assert.deepEqual(get(),before)
 scene.traverse(o=>{
  if(!o.isMesh||o.name==='Face')return
  garments++
  const {position,_surface:surface,skinWeight}=o.geometry.attributes
  assert.equal(surface.count,position.count)
  for(let i=0;i<position.count;i++){
   const kind=surface.getX(i)
   assert.ok(Number.isInteger(kind)&&kind>=0&&kind<=6)
   kinds.add(kind)
   if(skinWeight?.getY(i)>.001)blends++
  }
 })
 assert.equal(garments,actor==='watchman'?3:1)
 for(const kind of [0,2,3,4])assert.ok(kinds.has(kind))
 assert.equal(kinds.has(1),actor==='carrier'||actor==='walker')
 assert.equal(kinds.has(5)&&kinds.has(6),actor==='watchman')
 assert.ok(blends>100)
 if(actor==='watchman'){
  const rig=scene.getObjectByName('Watchman')
  for(const name of ['ArmR','ArmL','ForearmL','ForearmR','HandR'])assert.ok(rig.skeleton.getBoneByName(name))
  assert.deepEqual(Object.keys(rig.morphTargetDictionary),['LeftStep','RightStep','LeftFold','RightFold'])
 }
 if(actor==='carrier'){
  const panel=scene.getObjectByName('Garment')
  assert.deepEqual(Object.keys(panel.morphTargetDictionary),['Gather','Settle'])
 }
 console.log(actor,bytes.length,'bytes',garments,'garment draws',blends,'blended vertices')
}
