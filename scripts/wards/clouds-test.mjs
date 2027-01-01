import assert from 'node:assert/strict'
import {driftRay} from '../cloud-drift.mjs'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const dir=fileURLToPath(new URL('./',import.meta.url))
const og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json'))
const {build}=require('esbuild'),T=require('three')
const settings=require(join(og,'src/rig.json'))
const bundle=await build({stdin:{contents:`
  import * as T from 'three'
  import {daylight} from '@og/daylight.js'
  import {clouds,cloudProjection} from './clouds.js'
  import {horizon} from './aerial.js'
  export {cloudProjection}
  export {glazing} from './glazing.js'
  export function atmosphere(scene,sky){
    const set=daylight(scene,sky)
    clouds(scene)
    return set
  }
  export function sample(site){
    const chunks={fog_fragment:T.ShaderChunk.fog_fragment}
    horizon(chunks,site)
    horizon(chunks,site)
    return chunks.fog_fragment
  }
`,resolveDir:dir},alias:{'@og':join(og,'src')},nodePaths:[join(og,'node_modules')],write:false,bundle:true,platform:'node',format:'esm',minify:true})
const {atmosphere,cloudProjection,sample,glazing}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene(),pano=new T.DataTexture(new Uint8Array([48,86,142,255]),1,1)
const set=atmosphere(scene,pano)
// Exercise the live fog chunk with the same daylight hook as the viewer.
// The material and the mirror share its world coordinates.
const routes=JSON.parse(await readFile(join(dir,'routes.json'),'utf8'))
for(const id of Object.keys(routes)){
  const site=(await import(new URL('../../castles/'+id+'/scene.mjs',import.meta.url))).default
  const fog=sample(site)
  assert.equal(fog.match(/float wardDistance=/g)?.length,1,id)
  assert.ok(fog.includes('length(surfaceM.xz)-'+Math.max(...site.radius).toFixed(2)),id)
  assert.ok(fog.indexOf('float forward=')<fog.indexOf('float cool='),id)
  assert.ok(fog.indexOf('float farEdge=')<fog.indexOf('hazeColour*=mix(valleyTint,'),id)
  const edge=Number(fog.match(/float farEdge=smoothstep\([\d.]+,([\d.]+),wardDistance\)/)?.[1])
  assert.ok(edge>0&&edge<.53*40**2,id+' exposed terrain cut')
  assert.doesNotMatch(fog,/texture\w*\(/)
}
console.log('Height fog and horizon fade verified on',Object.keys(routes).length,'ward tours.')
const dome=scene.getObjectByName('Sky'),{material:m}=dome
assert.equal(scene.children.length,1)
assert.equal(m.side,T.BackSide)
assert.equal(m.depthTest,true)
assert.equal(m.depthWrite,false)
assert.equal(m.depthFunc,T.LessEqualDepth)
assert.ok(dome.renderOrder>0)
assert.ok(m.vertexShader.includes('.xyww'))
assert.ok(m.fragmentShader.includes(cloudProjection))
assert.ok(cloudProjection.includes(driftRay))
const wind=m.uniforms.cloudDrift
assert.deepEqual(Array.from(wind.value),[0,0])
const key=new T.Vector3(1,.49,-.81).normalize()
const horizon=new T.Vector3(.8,0,-.6)
const zenith=new T.Vector3(0,1,0)
const advect=ray=>{
  const shift=Math.max(0,ray.y)*T.MathUtils.smoothstep(1-ray.dot(key),.002,.18)
  const [x,z]=wind.value
  return ray.clone().addScaledVector(new T.Vector3(x,0,z),-shift).normalize()
}
let prior=zenith
for(let tick=0;tick<=240*2;tick++){
  wind.at(tick/2)
  assert.ok(advect(key).distanceTo(key)<1e-7)
  assert.ok(advect(horizon).distanceTo(horizon)<1e-7)
  const next=advect(zenith)
  assert.ok(next.distanceTo(prior)<.002)
  assert.ok(next.y>.98)
  prior=next
}
assert.ok(prior.distanceTo(zenith)<1e-7)
wind.at(12)
const offset=wind.value.slice()
assert.ok(advect(zenith).distanceTo(zenith)>.03)
for(const t of [12,300,0,12])wind.at(t)
assert.deepEqual(wind.value,offset)
wind.at(0)
assert.ok(m.fragmentShader.includes('#include <tonemapping_fragment>'))
assert.ok(m.fragmentShader.includes('#include <colorspace_fragment>'))
assert.equal(m.fragmentShader.match(/textureGrad\(/g).length,1)
const pane=new T.MeshStandardMaterial()
pane.surfaceId=5
glazing({lights:[{}]},scene,[{material:pane}])
const shader={...T.ShaderLib.standard,uniforms:{}}
pane.onBeforeCompile(shader)
assert.equal(shader.uniforms.cloudDrift,wind)
assert.equal(shader.uniforms.hallKey,m.uniforms.keyDir)
assert.match(shader.fragmentShader,/ray\.xz\+=[^;]+;[^{}]*ray=normalize\(ray\);[^{}]*cloudUV\(ray,hallKey\)/)
for(const file of ['water.js','swansea.js']){
  const source=await readFile(join(dir,file),'utf8')
  assert.ok(source.includes('cloudUV(ray,skyKey)'))
  assert.ok(source.includes('cloudDrift:sky.cloudDrift'))
}
const {hypot,sin,cos,PI,atan2,atan,max,asin}=Math
const {lerp,smoothstep}=T.MathUtils
const s=(a,b,t)=>smoothstep(t,a,b)
const rad=x=>x*PI/180,deg=x=>x*180/PI
function optical(alt,key,base=false){
  const tilt=1.59*hypot(key.x,key.z)/max(.15,key.y)
  const u=base?tilt:lerp(1,tilt,s(.03,key.y,sin(alt)))
  return atan2(max(.001,sin(alt))*u,cos(alt))
}
for(const [index,[name,[x,y,z]]] of settings.lights.entries()){
  const key=new T.Vector3(x,z,-y).normalize()
  set(index,key)
  assert.equal(m.uniforms.panorama.value,pano)
  assert.equal(m.uniforms.soft.value,+(index===3))
  assert.ok(scene.fog.color.equals(m.uniforms.air.value))
  assert.ok(m.uniforms.keyDir.value.equals(key))
  assert.ok(Math.abs(optical(asin(key.y),key)-atan(1.59))<1e-9)
  let last=-1,reachOld,reachNew,slope=0
  for(let i=0;i<=9000;i++){
    const h=rad(i/100),angle=optical(h,key)
    assert.ok(Number.isFinite(angle)&&angle>=last&&angle<=PI*.5+1e-6)
    if(last>=0)slope=max(slope,(angle-last)/rad(.01))
    last=angle
    if(!reachOld&&optical(h,key,true)>rad(4))reachOld=i/100
    if(!reachNew&&angle>rad(4))reachNew=i/100
  }
  const visibleOld=s(.012,.195,sin(rad(reachOld))),visibleNew=s(.005,.116,sin(rad(reachNew)))
  assert.ok(visibleNew>visibleOld)
  console.log(name,'source latitude of key',deg(atan(1.59)).toFixed(2),'max angular scale',slope.toFixed(2),
    'four degree cloud visibility',visibleOld.toFixed(3),visibleNew.toFixed(3),'pos',reachOld,reachNew,'deg')
}
console.log('Uniforms, depth order, solar alignment and monotonic projection passed.')
