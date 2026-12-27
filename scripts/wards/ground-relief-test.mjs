import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../',import.meta.url)),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const result=await require('esbuild').build({
  entryPoints:[join(root,'scripts/wards/ground.js')],platform:'node',format:'cjs',
  alias:{'@og':join(og,'src')},external:['three'],write:false,bundle:true
})
const mod={}
new Function('module','require',result.outputFiles[0].text)(mod,require)
const {ground}=mod.exports
let previous
for(const id of ['swansea','cilgerran','carreg-cennen','kenfig']){
  const site=(await import(new URL('../../castles/'+id+'/scene.mjs',import.meta.url))).default
  const material=new T.MeshStandardMaterial(),land=new T.Mesh(new T.PlaneGeometry(),material)
  const p=land.geometry.attributes.position.array.slice()
  ground(site,land)
  const s={...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(s)
  assert.deepEqual(land.geometry.attributes.position.array,p)
  const {image:{data,width,height},magFilter,minFilter,wrapS,wrapT,generateMipmaps}=s.uniforms.sward.value
  assert.equal(width,128)
  assert.equal(height,128)
  assert.equal(data.byteLength,width*height*4)
  assert.equal(wrapS,T.RepeatWrapping)
  assert.equal(wrapT,T.RepeatWrapping)
  assert.equal(magFilter,T.LinearFilter)
  assert.equal(minFilter,T.LinearMipmapLinearFilter)
  assert.ok(generateMipmaps)
  if(previous)assert.deepEqual(data,previous)
  previous=data
  assert.doesNotMatch(s.fragmentShader,/dFd[xy]\(shoulder\)/)
  assert.match(s.fragmentShader,/bend-=normal\*dot\(normal,bend\)/)
  assert.equal(s.fragmentShader.includes('rippleTilt'),site.terrain==='dunes')
}
// Preserve every sample used for turf, sand and faults. Check the two
// slope channels stay centred as they converge to the last mip level.
let seed=37127
for(let i=0;i<previous.length;i+=4){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  assert.equal(previous[i],seed>>>24)
}
for(const channel of [2,3]){
  let sum=0,ss=0
  for(let i=channel;i<previous.length;i+=4){
    const slope=previous[i]/255-.5
    assert.ok(Math.abs(slope)<.47)
    sum+=slope
    ss+=slope*slope
  }
  assert.ok(Math.abs(sum/16384)<.01)
  assert.ok(ss/16384>.002&&ss/16384<.09)
}
console.log('Ground relief shares 64 KiB with the unchanged 16,384 pasture samples.')
