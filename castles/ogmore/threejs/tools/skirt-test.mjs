// Exercise the same GLB, morphs, weights and bone poses as the viewer.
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
 export {practice} from './src/drill.js'
 export {sentry,ramparts} from './src/patrols.js'
 export {partner} from './src/partner.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitGuard,household,practice,partner,sentry,ramparts}=mod.exports
const bytes=readFileSync('assets/watchman.glb')
const pose=household(new T.Scene())
for(const actor of [practice,partner,sentry,...ramparts]){
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const body=scene.getObjectByName('Watchman')
 const rig=fitGuard(scene,actor)
 const {position,cutPattern,_surface:surface}=body.geometry.attributes
 const plates=scene.children.filter(o=>o.name==='KneeCop')
 const points=[],legs=[]
 for(let i=0;i<position.count;i++){
  const y=cutPattern.getY(i)
  if(y<1.01&&(surface.getX(i)===5&&y<.60||body.geometry.morphAttributes.position.some(a=>a.getX(i)||a.getY(i)||a.getZ(i))))points.push(i)
 }
 assert.ok(points.length>1500)
 const proxy={...rig,side(...args){
  const [s,hip,knee]=args
  legs[s<0?0:1]=new T.Line3(knee,hip)
  rig.side(...args)
 }}
 const draw=t=>{
  pose(t,0,id=>id===actor.id?proxy:null)
  scene.updateMatrixWorld(true)
  body.skeleton.update()
 }
 draw(0)
 const original=position.array.slice()
 const p=new T.Vector3(),q=new T.Vector3(),cap=new T.Vector3()
 const before=new Float32Array(position.array.length)
 let jump=0,layer=1
 const mailEdge=points.filter(i=>surface.getX(i)===5).map(i=>({i,point:new T.Vector3()}))
 let wool=1,min=1,max=0,worst
 const frames=actor.seconds?Math.ceil((actor.seconds+actor.rest)*120):plates.length?1860:1380
 for(let frame=0;frame<frames;frame++){
  draw(frame/60)
  if(frame%30===0)for(const {i,point} of mailEdge)body.getVertexPosition(i,point)
  const caps=plates.map(o=>cap.set(0,0,.024).applyMatrix4(o.matrixWorld).clone())
  for(const i of points){
   body.getVertexPosition(i,p)
   if(frame)jump=Math.max(jump,p.distanceTo(q.fromArray(before,3*i)))
   p.toArray(before,3*i)
   const mail=surface.getX(i)===5
   if(frame%30===0&&!mail&&p.y<.73)for(const {point} of mailEdge)layer=Math.min(layer,point.distanceTo(p))
   const drift=q.fromBufferAttribute(position,i).distanceTo(cap.fromBufferAttribute(cutPattern,i))
   max=Math.max(max,drift)
   for(const [j,line] of legs.entries()){
    const u=line.closestPointToPointParameter(p,true)
    const gap=Math.min(line.at(u,q).distanceTo(p)-(.08+.029*u),caps[j]?caps[j].distanceTo(p)-.099:Infinity)
    if(!mail)wool=Math.min(wool,gap)
    if(gap<min){min=gap;worst={frame,i,mail}}
   }
  }
 }
 console.log(actor.id,{points:points.length,min,wool,max,jump,layer,worst})
 draw(0)
 assert.deepEqual(position.array,original)
 assert.ok(min>.0038&&wool>.0148&&max<.23&&jump<.07&&layer>.008)
}
