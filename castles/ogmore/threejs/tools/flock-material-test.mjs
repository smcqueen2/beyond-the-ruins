// Check actual buffers in the four batches. Pausing, re-entering and
// rebuilding the flock must produce the same relief and silhouette.
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {ShaderLib} from 'three'
const bundle=buildSync({stdin:{contents:`
 export {flock} from './src/flock.js'
 export {river} from './src/river.js'
 export {V,scene,flush} from './src/model.js'
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',packages:'external'})
const mod={}
new Function('module','require','ASSETS',bundle.outputFiles[0].text)(mod,createRequire(import.meta.url),{land:readFileSync('assets/land.bin').toString('base64')})
const {flock,river,scene,flush,V}=mod.exports
const first=flock().group,second=flock().group
assert.equal(first.children.length,4)
const material=first.children[0].material
const tile=material.normalMap.image
assert.equal(tile.width,256)
assert.equal(tile.height,256)
assert.deepEqual(tile.data,second.children[0].material.normalMap.image.data)
let triangles=0
for(const mesh of first.children){
 assert.equal(mesh.material,material)
 const {index,attributes:a}=mesh.geometry
 const next=second.getObjectByName(mesh.name)
 assert.deepEqual(a.position.array,next.geometry.attributes.position.array)
 assert.ok(index.array.every(i=>i<a.position.count))
 triangles+=mesh.count*index.count/3
 let seams=0
 for(const b of Object.values(a)){
  assert.equal(b.count,a.position.count)
  assert.ok(b.array.every(Number.isFinite))
 }
 for(let i=0;i<a.uv.count;i++){
  if(a.uv.getX(i)!==0)continue
  let end=i
  while(end+1<a.uv.count&&a.uv.getX(end+1)>0)end++
  assert.ok(end>i&&Number.isInteger(a.uv.getX(end)))
  for(const attr of [a.position,a.normal,a.color,a.pile]){
   for(let k=0;k<attr.itemSize;k++)assert.ok(Math.abs(attr.getComponent(i,k)-attr.getComponent(end,k))<.00001,mesh.name+' seam')
  }
  seams++
 }
 assert.ok(seams>0)
}
const shader={...ShaderLib.standard}
material.onBeforeCompile(shader)
assert.match(shader.fragmentShader,/vec4 curl=texture2D/)
assert.match(shader.fragmentShader,/float rim=/)
const water=river(V(0,0,1))
flush()
const stones=scene.children.find(o=>o.material?.name==='Ewenny stones')
const wet={...ShaderLib.standard}
stones.material.onBeforeCompile(wet)
assert.match(wet.fragmentShader,/float wetEdge=/)
assert.match(wet.fragmentShader,/roughnessFactor=mix\(.+wetEdge/)
const {width:n,data:pixels}=water.material.uniforms.normalSampler.value.image
const at=(x,y)=>4*((x+n)%n+n*((y+n)%n))
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const dx=pixels[at(x+2,y)]-pixels[at(x-2,y)]
 const dy=pixels[at(x,y+2)+1]-pixels[at(x,y-2)+1]
 const a=pixels[at(x,y)+3]
 assert.ok(Math.abs(a-Math.min(255,Math.max(0,128+.75*(dx+dy))))<1)
}
console.log({triangles,coatBytes:tile.data.byteLength,waveSamples:n*n})
