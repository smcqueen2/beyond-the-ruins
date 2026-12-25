import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Inspect the geometry via the same attribute mapping used in the viewer.
// Substitute a texture stub in Node where no image decoder is available.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
for(const actor of ['watchman','carrier','walker','shepherd']){
 const bytes=readFileSync('assets/'+actor+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const kinds=new Set()
 let garments=0,blends=0
 assert.ok(scene.getObjectByName('Face').isMesh)
 scene.traverse(o=>{
  if(!o.isMesh||o.name==='Face')return
  garments++
  const {position,_surface:surface,skinWeight}=o.geometry.attributes
  assert.equal(surface.count,position.count)
  for(let i=0;i<position.count;i++){
   const kind=surface.getX(i)
   assert.ok(Number.isInteger(kind)&&kind>=0&&kind<=4)
   kinds.add(kind)
   if(skinWeight?.getY(i)>.001)blends++
  }
 })
 assert.equal(garments,actor==='watchman'?3:1)
 for(const kind of [0,2,3,4])assert.ok(kinds.has(kind))
 assert.equal(kinds.has(1),actor==='carrier')
 if(actor!=='watchman')assert.ok(blends>100)
 console.log(actor,bytes.length,'bytes',garments,'garment draws',blends,'blended vertices')
}
