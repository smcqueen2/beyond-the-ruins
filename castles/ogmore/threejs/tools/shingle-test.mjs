// Exercise the landing pebbles and the separate river shingle in one scene.
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const base=join(import.meta.dirname,'..')
const require=createRequire(join(base,'package.json'))
const T=require('three'),{build}=require('esbuild')
globalThis.ASSETS={land:readFileSync(join(base,'assets/land.bin')).toString('base64')}
const noop=()=>{},stamps=[]
const ctx=new Proxy({
 createRadialGradient(x,y,r,u,v,t){
  stamps.push([x,y,r,u,v,t])
  return {addColorStop:noop}
 }
},{get:(o,k)=>o[k]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}

const setup=`
import {groundMesh,track,foliage,shingle,surfaceHeight} from './src/land.js'
import {shingle as shade} from './src/shingle.js'
import {tex,scene,flush,stream} from './src/model.js'
import {gravel,reseed} from './src/habitat.js'
import * as T from 'three'
tex['rock_pitted_mossy-Diffuse']=new T.Texture()
tex.contact={image:document.createElement('canvas')}
const g=groundMesh()
stream('vegetation')
foliage(g.attributes.color)
shingle()
flush()
const local=scene.children.find(o=>o.material?.scaleM===.48)
const stats={shingle:0}
reseed();gravel(surfaceHeight,track,stats,[])
const loose=scene.getObjectByName('Waterworn shingle')
module.exports={scene,tex,local,loose,shade}
`
const resolve=async()=>{
 const {outputFiles}=await build({absWorkingDir:base,stdin:{contents:setup,resolveDir:base},platform:'node',packages:'external',write:false,bundle:true,plugins:[{name:'land',setup(api){
  api.onLoad({filter:/land[.]js$/},async({path})=>({contents:readFileSync(path,'utf8')+'\nexport {foliage,shingle,track}'}))
  api.onLoad({filter:/habitat[.]js$/},async({path})=>({contents:readFileSync(path,'utf8')+'\nexport {gravel}; export function reseed(){seed=95512}'}))
 }}]})
 const mod={}
 new Function('module','require',outputFiles[0].text)(mod,require)
 return mod.exports
}
const {scene,tex,local,loose,shade}=await resolve()

const geometry=local.geometry,original=geometry.clone(),other=loose.geometry.clone()
function errors(g){
 const {position:p,normal:n,color:c,uv}=g.attributes,groups=new Map()
 assert.equal(p.count%49,0)
 const N=new T.Vector3(),M=new T.Vector3()
 const ang=[],stretch=[]
 let reverse=0,tone=0
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].join('/')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(i)
  assert.ok(Math.abs(N.fromBufferAttribute(n,i).length()-1)<.0001)
  for(const x of [c.getX(i),c.getY(i),c.getZ(i)])assert.ok(Number.isFinite(x)&&x>=0&&x<2)
  tone+=c.getX(i)+2*c.getY(i)+c.getZ(i)
  if(N.dot(M.fromBufferAttribute(original.attributes.normal,i))<0)reverse++
 }
 for(const slots of groups.values()){
  let seam=0,delta=0
  for(const i of slots)for(const j of slots){
   seam=Math.max(seam,N.fromBufferAttribute(n,i).angleTo(M.fromBufferAttribute(n,j)))
   delta=Math.max(delta,Math.hypot(uv.getX(i)-uv.getX(j),uv.getY(i)-uv.getY(j)))
  }
  ang.push(seam*180/Math.PI)
  stretch.push(delta)
 }
 const q=(a,k)=>a.slice().sort((x,y)=>x-y)[Math.floor(k*a.length)]
 return {verts:groups.size,reverse,tone:tone/p.count/4,angle:q(ang,.5),p95:q(ang,.95),worst:Math.max(...ang),uvseams:stretch.filter(s=>s>.0001).length}
}

const before=errors(original)
stamps.length=0
shade(scene,tex)
const after=errors(geometry)
assert.equal(geometry.attributes.position.count,246*49)
assert.deepEqual(geometry.attributes.position.array,original.attributes.position.array)
assert.deepEqual(geometry.index.array,original.index.array)
assert.deepEqual(loose.geometry.index.array,other.index.array)
for(const key of Object.keys(other.attributes))assert.deepEqual(loose.geometry.attributes[key].array,other.attributes[key].array)
assert.equal(after.uvseams,0)
assert.equal(after.reverse,0)
assert.ok(after.angle<before.angle*.3&&after.worst<15)
assert.ok(stamps.length>0&&stamps.length<=246)
for(const [x,y,r,u,v,t] of stamps){
 assert.ok(Number.isFinite(x+y+t)&&x===u&&y===v&&r===0&&t>.12&&t<.65)
}
console.log('246 landing pebbles,',after.verts,'shared points,',stamps.length,'contact shadows. Worst normal seam',after.worst.toFixed(2),'degrees.')
