// Check the panes against the actual keep without loading a browser.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'
import * as T from 'three'

const base=new URL('../',import.meta.url)
const code=buildSync({stdin:{resolveDir:fileURLToPath(base),contents:`
 export {scene,axis,plan,sides,flush} from './src/model.js'
 export {castle} from './src/castle.js'
 export {strap} from './src/masonry.js'
 export {finishes} from './src/finishes.js'
`},define:{'ASSETS.land':JSON.stringify(readFileSync(new URL('assets/land.bin',base),'base64'))},
 platform:'node',bundle:true,write:false})
const mod={}
new Function('module',code.outputFiles[0].text)(mod)
const {scene,axis,plan,sides,flush,castle,finishes}=mod.exports
castle()
flush()
const dome=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial())
dome.name='Sky'
scene.add(dome)
finishes(scene)
scene.updateMatrixWorld()
const glass=scene.getObjectByName('Keep window heads')
assert.equal(glass.count,2)
assert.equal(glass.castShadow,false)
assert.equal(glass.material.transparent,true)
assert.equal(glass.material.depthWrite,false)
const [west]=sides(...axis(plan.keep))[3]
const ray=new T.Raycaster()
ray.far=1
for(const x of [0,3.5]){
 const shoot=(dx,z,targets=scene.children)=>{
  const start=west.pt(x+dx,-.3,z)
  ray.set(start,west.pt(x+dx,.31,z).sub(start).normalize())
  return ray.intersectObjects(targets,false)
 }
 for(const side of [-1,1]){
  // Ahead of the dark room, behind the bars, only above the shutter.
  const head=shoot(.11*side,15.74)
  assert.ok(head[0]?.object===glass)
  assert.ok(Math.abs(head[0].distance-.61)<.001)
  const bar=shoot(.192*side,15.74)
  assert.ok(bar[0]?.object.material===mod.exports.strap)
  assert.ok(bar.findIndex(hit=>hit.object===glass)>0)
  for(const [u,z] of [[.11,14.86],[.37,15.92],[.11,11.61],[.11,20.41]]){
   assert.equal(shoot(u*side,z,[glass]).length,0)
  }
 }
}
console.log('Verified both keep window heads, bars, clear shutters and opening limits.')
