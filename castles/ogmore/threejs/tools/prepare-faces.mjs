// Run after prepare-guard.mjs (with and without --residents).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import sharp from 'sharp'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const roster={head:'male',walker:'Male_Adult_02',carrier:'Female_Adult_03',shepherd:'Male_Adult_04'}
const expressions={
 Blink:['EyeBlinkLeft','EyeBlinkRight'],
 Down:['EyeLookDownLeft','EyeLookDownRight'],
 Up:['EyeLookUpLeft','EyeLookUpRight'],
 Left:['EyeLookOutLeft','EyeLookInRight'],
 Right:['EyeLookInLeft','EyeLookOutRight'],
 Focus:['BrowDownLeft','BrowDownRight','EyeSquintLeft','EyeSquintRight'],
 Lift:['BrowInnerUp','BrowOuterUpLeft','BrowOuterUpRight'],
 Smile:['MouthSmileLeft','MouthSmileRight','CheekSquintLeft','CheekSquintRight']
}
for(const [name,file] of Object.entries(roster)){
 const bytes=fs.readFileSync('work/'+file+'.glb')
 const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 scene.updateMatrixWorld(true)
 let face
 scene.traverse(o=>{if(o.isMesh&&o.material.name.endsWith('_head'))face=o})
 const {pos}=JSON.parse(fs.readFileSync('work/'+name+'.json'))
 const point=i=>face.localToWorld(face.getVertexPosition(i,new T.Vector3()))
 assert.equal(pos.length,face.geometry.attributes.position.count)
 const rest=pos.map((p,i)=>{const v=point(i);assert.ok(v.distanceTo(new T.Vector3(...p))<.00001);return v})
 const keys={}
 for(const [key,channels] of Object.entries(expressions)){
  const change={}
  for(const channel of channels){
   const found=Object.keys(face.morphTargetDictionary).find(k=>k.endsWith('_'+channel))
   assert.ok(found,channel)
   face.morphTargetInfluences[face.morphTargetDictionary[found]]=1
  }
  for(let i=0;i<pos.length;i++){
   const offset=point(i).sub(rest[i])
   if(offset.length()>.00008)change[i]=offset.toArray()
  }
  face.morphTargetInfluences.fill(0)
  keys[key]=change
 }
 console.log(name,Object.keys(keys).map(k=>[k,Object.keys(keys[k]).length,Math.max(...Object.values(keys[k]).map(v=>Math.hypot(...v))).toFixed(4)]))
 fs.writeFileSync('work/'+name+'-motion.json',JSON.stringify(keys))
 const n=bytes.readUInt32LE(12),source=JSON.parse(bytes.toString('utf8',20,20+n))
 const image=source.images.find(item=>item.name.endsWith('_head_normal'))
 const view=source.bufferViews[image.bufferView],start=28+n+view.byteOffset
 await sharp(bytes.subarray(start,start+view.byteLength)).resize(384).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toFile('work/'+name+'-normal.jpg')
 const rough=source.images.find(item=>item.name.endsWith('_head_roughness'))
 const rv=source.bufferViews[rough.bufferView],offset=28+n+rv.byteOffset
 await sharp(bytes.subarray(offset,offset+rv.byteLength)).resize(256).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile('work/'+name+'-rough.jpg')
}
