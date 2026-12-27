import {createRequire} from 'node:module'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const dir=fileURLToPath(new URL('./',import.meta.url))
const og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {ground} from './ground.js';export {tussocks} from './heath.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',external:['three'],bundle:true,write:false
})
const mod={}
new Function('module','require',outputFiles[0].text)(mod,require)
const {ground,tussocks}=mod.exports
const map=tussocks(),{data,width:n,height}=map.image
assert.equal(n,height)
assert.equal(n,256)
assert.equal(map.wrapS,T.RepeatWrapping)
assert.equal(map.wrapT,T.RepeatWrapping)
assert.ok(map.generateMipmaps)
assert.equal(map.magFilter,T.LinearFilter)
assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
assert.equal(data.byteLength,4*n*n)
// Differentiate across the seam as well as within the tile. The opposite
// edges must be adjacent texels, with no cliff normal at a tile boundary.
const read=(x,y)=>data[4*((x+n)%n+n*((y+n)%n))]
let covered=0
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(x+y*n)
  covered+=Number(data[k+1]>0)
  assert.ok(!data[k]||data[k+1])
  assert.equal(data[k+2],Math.round((255+read(x-1,y)-read(x+1,y))/2))
  assert.equal(data[k+3],Math.round((255+read(x,y-1)-read(x,y+1))/2))
}
assert.ok(covered>.2*n*n&&covered<.57*n*n)
for(const id of ['raglan','tenby','kenfig']){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id}
  const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
  const position=mesh.geometry.attributes.position.array.slice()
  ground(site,mesh)
  const shader={...T.ShaderLib.standard,uniforms:{}}
  mesh.material.onBeforeCompile(shader)
  assert.deepEqual(position,mesh.geometry.attributes.position.array)
  const enabled=site.terrain!=='dunes'
  assert.equal(!!shader.uniforms.heath,enabled)
  assert.equal(shader.fragmentShader.includes('texture2D(heath,'),enabled)
  if(enabled)assert.deepEqual(shader.uniforms.heath.value.image.data,data)
}
console.log('Rough grass repeats seamlessly with deterministic normals. Dune treatment unchanged.')
