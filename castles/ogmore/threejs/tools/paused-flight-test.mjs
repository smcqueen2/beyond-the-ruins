import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const source=new URL('../',import.meta.url)
const require=createRequire(new URL('package.json',source))
const {build}=require('esbuild')
const src=fileURLToPath(source)
const built=await build({absWorkingDir:src,stdin:{resolveDir:src,contents:`
import * as T from 'three'
import {detailedHousehold,fitGuard,dress} from './src/watchman.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export {T,detailedHousehold,GLTFLoader,fitGuard,dress}
export {sentry} from './src/patrols.js'
`},format:'cjs',platform:'node',bundle:true,write:false,plugins:[{name:'override',setup(b){
 b.onLoad({filter:/watchman\.js$/},async()=>({contents:await readFile(new URL('src/watchman.js',source),'utf8')+'\nexport {dress}'}))
}}]})
globalThis.ASSETS={land:(await readFile(new URL('assets/land.bin',source))).toString('base64')}
globalThis.location={search:'',protocol:'https:'}
const runtime={exports:{}}
new Function('module','exports','require',built.outputFiles[0].text)(runtime,runtime.exports,require)
const {T,detailedHousehold,GLTFLoader}=runtime.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
const {fitGuard,sentry,dress}=runtime.exports
const raw=await readFile(new URL('assets/watchman.glb',source))
const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
const parts=['Cowl','Mantle','Watchman'].map(n=>scene.getObjectByName(n))
console.log('original materials',parts.map(o=>o.material.id))
fitGuard(scene,sentry)
for(const o of parts)dress(o)
console.log('fitted materials',parts.map(o=>[o.name,o.material.id,o.material.customProgramCacheKey()]))
assert.equal(new Set(parts.map(o=>o.material.id)).size,3)
const uniforms=parts.map(o=>{
 const s={uniforms:{},vertexShader:'',fragmentShader:''}
 o.material.onBeforeCompile(s)
 return [s.uniforms.mailRows.value,s.uniforms.outfit.value]
})
assert.deepEqual(uniforms,[[66,0],[96,0],[0,1]])
console.log('mail rows and outfit',uniforms)
let checks=0
async function run({title='test',protocol='https:',search='',mode='flight',playing=false,hidden=false,memory=8,saveData=false,visible=true,era='castle',eye=[0,1.65,0],coords=[0,0,-4],fps=0,feature='',actor='guard',expected=true,modest=true,failure=false}={}){
 Object.defineProperty(globalThis,'navigator',{value:{deviceMemory:memory,connection:{saveData}},configurable:true})
 globalThis.location={search,protocol}
 const state={mode,era}
 globalThis.document={body:{dataset:state},hidden,getElementById:()=>({getAttribute:()=>String(playing)})}
 globalThis.window={RESIDENTS:{watchman:'watchman',carrier:'carrier',walker:'walker',shepherd:'shepherd'},addEventListener(){},performanceStats:()=>({fps})}
 const log=[]
 GLTFLoader.prototype.loadAsync=async function(url){log.push(url);if(failure)throw Error('expected');return new Promise(()=>{})}
 const rig=detailedHousehold(new T.Scene(),{modest},{visible},()=>{})
 const camera=new T.PerspectiveCamera(70,16/9,.1,200)
 camera.position.fromArray(eye)
 const figure=new T.Group()
 figure.position.fromArray(coords)
 const exercise=()=>{
  const soldier=rig.begin(camera,576,feature)
  if(['walker','carrier','shepherd'].includes(actor))rig.resident(actor,figure)
  else soldier&&soldier(actor,figure)
 }
 exercise();exercise()
 if(failure){await new Promise(r=>setImmediate(r));exercise();assert.equal(state[actor],'failed',title)}
 assert.equal(log.length,Number(expected),title+' '+JSON.stringify(log))
 checks++
}
await run()
for(let test of [{protocol:'file:'},{search:'?residents=lite'},{search:'?guard=lite'},{mode:'tour'},{playing:true},{hidden:true},{memory:2},{saveData:true},{visible:false},{era:'ruin'},{coords:[0,0,-12]},{coords:[0,0,4]},{coords:[20,0,-4]}])await run({title:JSON.stringify(test),expected:false,...test})
for(let test of [{mode:'tour',fps:41},{mode:'tour',modest:false},{feature:'watchman',mode:'view'},{search:'?residents=full',protocol:'file:'},{actor:'carrier'},{actor:'walker'},{actor:'shepherd'},{actor:'drill',eye:[7.47,9.82,5.2],coords:[7.8,9,-3.4]},{actor:'partner',eye:[7.47,9.82,5.2],coords:[7.2,9,-2.1]}])await run({title:JSON.stringify(test),...test})
const warn=console.warn;console.warn=()=>{}
await run({failure:true})
console.warn=warn
console.log(checks,'resident policy and failure checks passed')
