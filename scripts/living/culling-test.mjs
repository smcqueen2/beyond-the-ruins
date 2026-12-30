// The welcome camera admits the kitchen's bounding sphere just behind
// the lens. Check actual posed vertices before accepting a skipped draw.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const source=readFileSync(new URL('company.js',import.meta.url),'utf8')
const code=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:source+'\nexport {company}'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',code.outputFiles[0].text)(lib,require)
const {company,scenes,viewpoints}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const walker='data:model/gltf-binary;base64,'+readFileSync(new URL('assets/walker.glb',og)).toString('base64')
const plans=scenes('kidwelly',()=>0),plan=plans.find(p=>p.kind==='kitchen')
const welcome=viewpoints(plans).find(p=>p.key==='daily-welcome')
const v=([x,n,h])=>new T.Vector3(x,h,-n)
const group=new T.Group()
group.position.copy(v(plan.origin))
group.rotation.y=plan.angle
const {promise,resolve}=Promise.withResolvers()
const update=company(T,group,plan,{urls:{walker},register:resolve})
update(0,true)
const body=await promise
const g=body.geometry,count=g.drawRange.count
const camera=new T.PerspectiveCamera(48,1.6,.08,2000),point=new T.Vector3()
const shadow=new T.OrthographicCamera()
let skipped=0
function draw(cam){
  body.onBeforeRender(null,group,cam,g)
  const hidden=g.drawRange.count===0
  body.onAfterRender(null,group,cam,g)
  assert.equal(g.drawRange.count,count)
  assert.ok(body.castShadow&&body.visible)
  return hidden
}
for(const t of [0,.1,2,4,6,11,16,7,0]){
  update(t,true)
  group.updateMatrixWorld(true)
  camera.position.copy(v(welcome.eye))
  camera.lookAt(v(welcome.look))
  camera.updateMatrixWorld()
  if(draw(camera)){
    skipped++
    for(let i=0;i<g.attributes.position.count;i++){
      body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      assert.ok(point.z>0,'visible clothing clipped')
    }
  }
  assert.ok(!draw(shadow))
  camera.lookAt(body.getWorldPosition(point))
  camera.updateMatrixWorld()
  assert.ok(!draw(camera))
}
assert.ok(skipped>0)
console.log({skipped,trianglesPerDraw:g.index.count/3})
