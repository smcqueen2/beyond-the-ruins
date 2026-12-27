import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(import.meta.url)
const {outputFiles}=await build({
  stdin:{contents:"export {surfaces} from './src/surfaces.js'",resolveDir:fileURLToPath(new URL('../',import.meta.url))},
  write:false,format:'cjs',bundle:true,platform:'node',external:['three']
})
globalThis.ASSETS={land:require('node:fs').readFileSync(new URL('../assets/land.bin',import.meta.url)).toString('base64')}
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const {surfaces}=lib.exports
const T=require('three')
function sample(filter){
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial())
  const {geometry:g,material:m}=mesh
  m.surfaceId=2
  const scene=new T.Scene()
  scene.add(mesh)
  // One complete strip at a 3:4 slope, then an unrelated dark infill.
  const edge=(u,n)=>[[-2,.6*u+.8*n,-.8*u+.6*n],[2,.6*u+.8*n,-.8*u+.6*n]]
  const [a,b]=edge(0,.028),[c,d]=edge(.26,0),[e,f]=edge(0,-.014)
  const points=[a,b,d,c,e,f,b,a,...edge(1,0),...edge(1.26,0).reverse()]
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y])=>[x,y]),2))
  g.setIndex([0,4,8].flatMap(i=>[i,i+1,i+2,i,i+2,i+3]))
  const before=g.attributes.position.array.slice()
  surfaces(scene,{'leafy_grass-Diffuse':new T.Texture()},filter)
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'}
  m.onBeforeCompile(shader)
  assert.deepEqual(g.attributes.position.array,before)
  return {shader,lift:g.attributes.slateLift,uv:g.attributes.uv.array}
}
const shared=sample(),local=sample(true)
assert.deepEqual(shared.uv,local.uv)
assert.equal(shared.lift,undefined)
assert(!shared.shader.vertexShader.includes('slateLift'))
assert(!shared.shader.fragmentShader.includes('courseFade'))
assert(shared.shader.fragmentShader.includes('float edge=fract(vMapUv.y*30.);'))
assert(local.shader.vertexShader.includes('slateLift'))
assert(local.shader.fragmentShader.includes('fwidth(phase)'))
const lift=local.lift
for(const [i,w] of [1,1,0,0,-.5,-.5,1,1].entries()){
  assert(Math.abs(lift.getX(i))<.01&&Math.abs(lift.getY(i)-.8)<.01&&Math.abs(lift.getZ(i)-.6)<.01)
  assert(Math.abs(lift.getW(i)-w)<.01)
}
assert(lift.array.slice(32).every(v=>v===0))
console.log('Only the matched roof strip and lip use the Ogmore distance filter. Shared courses and infill unchanged.')
