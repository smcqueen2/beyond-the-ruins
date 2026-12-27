// Both gravel landings should remain clear of projecting, unrooted
// strips of bank turf. Exercise the actual contour and geometry batches.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const require=createRequire(resolve('package.json'))
const {build}=require('esbuild')
globalThis.ASSETS={land:(await readFile('assets/land.bin')).toString('base64')}
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
 import * as T from 'three'
 import {tex,scene,plan} from './src/model.js'
 import {surfaceHeight,groundMesh} from './src/land.js'
 import {Batch} from './src/habitat.js'
 import {cutBank} from './src/shore.js'
 for(const key of ['leafy_grass','stony_dirt_path'])for(const kind of ['Diffuse','nor_gl'])tex[key+'-'+kind]=new T.Texture()
 scene.add(new T.Mesh(groundMesh(),new T.MeshBasicMaterial({map:tex['leafy_grass-Diffuse']})))
 cutBank(surfaceHeight,Batch)
 module.exports={surfaceHeight,scene,plan}`},platform:'node',bundle:true,packages:'external',write:false,
 plugins:[{name:'bank',setup(api){
  api.onLoad({filter:/habitat[.]js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {Batch}'}))
 }}]})
const mod={}
new Function('module','require',outputFiles[0].text)(mod,require)
const {surfaceHeight,scene,plan}=mod.exports
const positions=name=>scene.getObjectByName(name).geometry.attributes.position
const sod=positions('Rolled turf'),face=positions('Damp cut bank'),grass=positions('Bank tufts')
assert.equal(sod.count,face.count)
for(let i=0;i<sod.count;i+=5){
 for(const k of ['getX','getY','getZ'])assert.equal(sod[k](i),face[k](i+4),'Open bank seam')
}
for(const [sx,sy] of [plan.stones[0],plan.stones.at(-1)]){
 const tufts=[]
 for(let i=0;i<grass.count;i+=5){
  const x=grass.getX(i),y=-grass.getZ(i)
  if(Math.hypot(x-sx,y-sy)<4)tufts.push([x,y])
 }
 let visible=0
 for(let i=0;i<sod.count;i++){
  const x=sod.getX(i),y=-sod.getZ(i),z=sod.getY(i)
  if(Math.hypot(x-sx,y-sy)>3.24||z<=Math.max(4.395,surfaceHeight(x,y)+.002))continue
  assert.ok(tufts.some(([u,v])=>Math.hypot(u-x,v-y)<.45),'Exposed bank turf at '+[x,y])
  visible++
 }
 assert.ok(visible>0)
 console.log('Landing',sx,sy,visible,'visible edge vertices with neighbouring grass')
}
