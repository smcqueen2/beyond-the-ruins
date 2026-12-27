import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import definition from '../../castles/swansea/scene.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {approach} from './approach.js'"},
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
