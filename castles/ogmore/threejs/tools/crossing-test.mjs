// Run from castles/ogmore/threejs. No browser or bake output required.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const require=createRequire(resolve('package.json'))
const {buildSync}=require('esbuild')
const source=buildSync({stdin:{resolveDir:process.cwd(),contents:`
 import {V,tex,flush,scene} from './src/model.js'
 import {river,profiles} from './src/river.js'
 import {riverRange} from './src/river-range.js'
 import {ShaderLib,Texture} from 'three'
 tex['rock_pitted_mossy-Diffuse']=new Texture()
 const water=river(V(0,0,1))
 flush()
 const mesh=scene.children.find(o=>o.material?.name==='Ewenny stones')
 const old=water.material.fragmentShader, count=scene.children.length
 const shader={...ShaderLib.standard,uniforms:{}}
 riverRange(water)
 mesh.material.onBeforeCompile(shader)
 module.exports={water,shader,old,count,scene,profiles}
`},bundle:true,platform:'node',packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,require)
const {water,shader,old,count,scene,profiles}=mod.exports
assert.equal(scene.children.length,count)
assert.equal(shader.uniforms.riverSurface.value,water.position)
assert.equal(shader.uniforms.riverTime,water.material.uniforms.time)
assert.match(shader.fragmentShader,/float wetEdge=/)
const next=water.material.fragmentShader
assert.match(next,/float scud=/)
assert.match(next,/float distanceMix=/)
assert.equal(next.match(/texture2D\s*\(/g).length,old.match(/texture2D\s*\(/g).length+2) // existing range samples
// Intersect the same 20 edges per stone as the rendered mesh and
// check that the wet band reaches the true waterline around each one.
const stones=profiles(),span=stones[40].x-stones[0].x,rise=stones[40].y-stones[0].y
const n=Math.hypot(span,rise),errors=[]
for(const {points,frame:f,width,half} of stones){
 for(const column of points){
  const k=column.findIndex(p=>p[2]>=water.position.y)
  const a=column[k-1],b=column[k],t=(water.position.y-a[2])/(b[2]-a[2])
  const [u,v]=a.map((p,i)=>p+t*(b[i]-p))
  const x=f.c*u-f.s*v,y=f.s*u+f.c*v
  const nx=(span*y-rise*x)/(n*width),ny=(span*x+rise*y)/(n*half)
  errors.push(Math.abs(.185*(Math.hypot(nx*nx,ny*ny)-1)))
 }
}
assert.equal(errors.length,820)
assert.ok(errors.sort((a,b)=>a-b)[779]<.060)
assert.ok(errors.at(-1)<.092)
console.log('Verified the rock finish, uniforms and',errors.length,'waterline contacts.')
