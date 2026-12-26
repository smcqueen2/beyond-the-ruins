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
 export {practice,practiceDuration} from './src/drill.js'
 export {partner} from './src/partner.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitGuard,household,practice,partner,practiceDuration,surfaceHeight}=mod.exports
const bytes=readFileSync('assets/watchman.glb')
const pose=household(new T.Scene())
for(const actor of [practice,partner]){
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const body=scene.getObjectByName('Watchman')
 const rig=fitGuard(scene,actor)
 const {position,normal,_surface}=body.geometry.attributes
 const shoes=[[],[]],tops=[[],[]]
 const p=new T.Vector3(),q=new T.Vector3(),world=new T.Matrix4()
 const plates=scene.children.filter(o=>o.name==='KneeCop')
 for(let i=0;i<position.count;i++)if(_surface.getX(i)===2){
  const side=position.getX(i)<0?0:1
  if(position.getY(i)<.013)shoes[side].push(i)
  if(Math.abs(position.getY(i)-.24)<1e-6)tops[side].push(i)
 }
 let ground=0,depth=0,contacts=0,join=0,at
 const planted=[false,false]
 const proxy={...rig,side(...args){
  const [s,,,ankle]=args
  q.copy(ankle).applyMatrix4(world)
  planted[s<0?0:1]=q.y-.083-surfaceHeight(q.x,-q.z)<.0001
  rig.side(...args)
 }}
 for(let frame=0;frame<=practiceDuration*60;frame++){
  pose(frame/60,0,(id,root)=>{
   if(id!==actor.id)return null
   world.copy(root.matrix)
   return proxy
  })
  scene.updateMatrixWorld(true)
  body.skeleton.update()
  for(const [j,shoe] of shoes.entries()){
   let gap=Infinity
   for(const i of shoe){
    body.getVertexPosition(i,p).applyMatrix4(world)
    gap=Math.min(gap,p.y-surfaceHeight(p.x,-p.z))
   }
   if(gap<depth){depth=gap;at=frame/60}
   if(planted[j]){contacts++;ground=Math.max(ground,Math.abs(gap))}
   // The turned top sits at 240 mm, exactly 200 mm below the knee.
   const inv=plates[j].matrixWorld.clone().invert()
   for(const i of tops[j]){
    body.getVertexPosition(i,p).applyMatrix4(inv)
    join=Math.max(join,Math.abs(p.y+.20))
   }
  }
 }
 console.log(actor.id,{depth,ground,join,at,contacts,counts:shoes.map(s=>s.length),tops:tops.map(s=>s.length)})
 assert.ok(shoes.every(ids=>ids.length>=64)&&tops.every(ids=>ids.length===64))
 assert.ok(contacts>practiceDuration*60&&ground<.003&&depth>-.003)
 assert.ok(join<1e-6)
 assert.ok(normal.array.every(Number.isFinite))
}
