import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import definition from '../../castles/swansea/scene.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {approach} from './approach.js';export {rainOnTracks} from './rain-on-tracks.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three']
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const entrance=entranceFor('swansea'),scene=new T.Scene()
const phase=lib.exports.approach({...definition,id:'swansea',entrance},scene)
phase(0)
scene.updateMatrixWorld()
const batch=scene.children[0].children.find(o=>o.isInstancedMesh)
assert.ok(batch.count>800)
const pt=([x,y,z])=>new T.Vector3(x,z,-y)
const views=[['entrance','',entrance.eye,entrance.look],...definition.views]
const unit=new T.Box3(pt([-.5,.5,-.5]),pt([.5,-.5,.5]))
const blocks=[],matrix=new T.Matrix4()
for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,matrix)
  const block=unit.clone().applyMatrix4(matrix.premultiply(batch.matrixWorld))
  if(block.max.y>1.5)blocks.push(block)
}
assert.ok(blocks.length>400)
for(const [key,,from,to] of views){
  const eye=pt(from),look=pt(to)
  const forward=look.clone().sub(eye).normalize()
  const right=new T.Vector3().crossVectors(forward,new T.Vector3(0,1,0)).normalize()
  const above=new T.Vector3().crossVectors(right,forward)
  // Keep the line to the building clear, with a margin around each
  // endpoint. No camera can start inside a hollow or back-facing block.
  for(const box of blocks){
    assert.ok(box.distanceToPoint(eye)>.8,key+' camera in a modern building')
    for(const x of [-1,0,1])for(const y of [-1,0,1]){
      const dest=look.clone().addScaledVector(right,x).addScaledVector(above,y)
      const ray=new T.Ray(eye,dest.clone().sub(eye).normalize())
      const hit=ray.intersectBox(box,new T.Vector3())
      assert.ok(!hit||eye.distanceTo(hit)>eye.distanceTo(dest),key+' hidden by city block')
    }
  }
}
console.log(views.length,'Swansea cameras clear of',blocks.length,'city parts')

// The entrance looks across the open end of the west approach. The
// ground under Castle Square can show wear when the city is hidden,
// but neither scattered stones nor stems should penetrate the paving.
for(const lite of [true,false]){
  const site={...definition,id:'swansea',entrance}
  const geometry=new T.PlaneGeometry(22,20,22,20).rotateX(-Math.PI/2).translate(-29,0,-4)
  const land=new T.Mesh(geometry,new T.MeshStandardMaterial())
  const original=geometry.attributes.position.array.slice(),count=scene.children.length
  scene.fog=new T.FogExp2(0xb9c6d0,.00365)
  const result=lib.exports.rainOnTracks(site,scene,land,[],{},{modest:lite,lite})
  assert.deepEqual(result,{chips:0,tufts:0,triangles:0})
  assert.equal(scene.children.length,count)
  assert.deepEqual(geometry.attributes.position.array,original)
  const s={...T.ShaderLib.standard,uniforms:{}}
  land.material.onBeforeCompile(s)
  assert.equal(s.uniforms.roadAir.value,scene.fog.color)
  scene.fog.color.setHex(0xd8d3cb)
  assert.equal(s.uniforms.roadAir.value.getHex(),0xd8d3cb)
  assert.match(s.fragmentShader,/earthWear=clamp\(max\(trodden,/)
  assert.deepEqual(s.uniforms.vergePath.value.slice(0,2),[-33,-4])
  assert.ok(s.fragmentShader.includes('landPos.xz-vergePath.xy'))
  assert.ok(s.fragmentShader.includes('float earthRut=clamp(track*endWear,'))
}
console.log('West approach wear preserves the surface and leaves the modern paving clear.')
