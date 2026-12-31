// Compare cached PCF shadows against a fresh Three.js pass at each pose.
// No viewer build, external assets or network required.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const root=fileURLToPath(new URL('../',import.meta.url))
const bundle=await build({
 stdin:{resolveDir:root,contents:`
   export * as T from 'three'
   export {liveShadows} from './src/live-shadows.js'
   export {finish} from './src/finish.js'
   export {passageLight} from '../../../scripts/wards/passage-light.js'`},
 define:{'ASSETS.land':'""'},nodePaths:[root+'node_modules'],bundle:true,write:false,globalName:'probe'
})
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_ERROR/.test(m.text()))errors.push(m.text())})
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 assert.deepEqual(errors,[])
 for(const compact of [false,true]){
  const result=await page.evaluate(compact=>{
   const {T,liveShadows,finish,passageLight}=probe
   const renderer=new T.WebGLRenderer(),scene=new T.Scene()
   renderer.setSize(96,96)
   Object.assign(renderer.shadowMap,{enabled:true,autoUpdate:false,type:T.PCFShadowMap})
   const eye=new T.PerspectiveCamera(53,1,.1,30)
   eye.position.set(0,9,3);eye.lookAt(0,0,0)
   const sun=new T.DirectionalLight(0xffffff,3)
   sun.position.set(3,9,2);sun.castShadow=true
   Object.assign(sun.shadow.camera,{near:.1,far:25})
   const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshLambertMaterial())
   floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
   // Only the two silhouettes should affect the pixels being compared.
   const wall=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}))
   wall.castShadow=true;wall.position.y=1
   const door=wall.clone()
   door.geometry=wall.geometry.clone()
   door.geometry.userData={panels:true}
   scene.add(floor,sun,wall,door)
   const target=new T.WebGLRenderTarget(96,96)
   function frame(){
    renderer.setRenderTarget(target)
    renderer.render(scene,eye)
    const pixels=new Uint8Array(96*96*4)
    renderer.readRenderTargetPixels(target,0,0,96,96,pixels)
    return pixels
   }
   const poses=[[-3,0],[3,0],[3,-2]]
   const shadow=sun.shadow
   shadow.mapSize.setScalar(compact?128:256)
   shadow.radius=compact?.6:1
   const expected=poses.map(([x,z])=>{
    door.position.x=x;wall.position.z=z
    renderer.shadowMap.needsUpdate=true
    return frame()
   })
   shadow.mapSize.setScalar(256);shadow.radius=1
   renderer.shadowMap.needsUpdate=true
   frame()
   const full=shadow.map
   const cache=liveShadows(renderer,sun,scene,compact)
   let walls=0,doors=0
   const counts=[]
   wall.onBeforeShadow=()=>walls++
   door.onBeforeShadow=()=>doors++
   const differences=poses.map(([x,z],i)=>{
    door.position.x=x;wall.position.z=z
    cache.begin(new Set([wall,door]),i===2,100*i)
    // As in a cached backdrop pass, hide moving geometry from the eye.
    door.visible=false
    cache.remember()
    const pixels=frame()
    counts.push([walls,doors])
    if(door.visible||shadow.map.width!==cache.size||shadow.map.depthTexture.compareFunction!==T.LessEqualCompare)throw Error('Invalid live map or layer')
    cache.end()
    if(shadow.map!==full||shadow.mapSize.x!==256||shadow.radius!==1)throw Error('Still map lost')
    return pixels.reduce((n,v,k)=>n+(v!==expected[i][k]),0)
   })
   // Exercise both comparison samplers in the still and travel programs.
   const interior=passageLight(compact)
   interior.set(1)
   const post=finish(renderer,scene,eye,sun,interior)
   for(const moving of [false,true])post(null,moving,{moving})
   // An unshadowed scene must also bind a valid comparison sampler.
   renderer.shadowMap.enabled=false
   sun.castShadow=false
   shadow.map=null
   post(null)
   const error=renderer.getContext().getError()
   renderer.dispose()
   return {differences,counts,error,changes:expected.slice(1).map((p,i)=>p.some((v,k)=>v!==expected[i][k]))}
  },compact)
  assert.deepEqual(errors,[])
  assert.deepEqual(result,{differences:[0,0,0],counts:[[1,1],[1,2],[2,3]],error:0,changes:[true,true]})
  console.log(compact?'Compact':'Full',result)
 }
}finally{await browser.close()}
