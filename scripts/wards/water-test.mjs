import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{contents:"export {water} from './water.js';export {lightField} from './daylight.js'",resolveDir:fileURLToPath(new URL('./',import.meta.url))},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const {water,lightField}=lib.exports
const V=T.Vector3,P=T.Vector4
const level=-1.8
function channel(modest,post,terrain='valley',id='',cut=false,skyAccess){
  const scene=new T.Scene()
  const mesh=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial())
  if(cut)mesh.geometry.type='ShapeGeometry'
  mesh.rotation.x=-Math.PI/2
  mesh.material.userData.clock={value:0}
  mesh.position.y=level
  const sky=new T.Mesh(new T.SphereGeometry(),new T.ShaderMaterial())
  sky.name='Sky'
  scene.add(mesh,sky)
  scene.updateMatrixWorld()
  const land=new T.Mesh(new T.PlaneGeometry(2,2,100,100).rotateX(-Math.PI/2))
  const step=water({terrain,id,water:[0,0,0,level,14]},scene,land,{},modest,post,skyAccess)
  const pass={...T.ShaderLib.standard,uniforms:{}}
  mesh.material.onBeforeCompile(pass)
  return {scene,mesh,step,pass}
}
for(const flags of [[true,true],[false,false],[true,false]]){
  const {pass}=channel(...flags)
  assert.equal(pass.uniforms.bedHeight.value.format,T.RedFormat)
  assert(!pass.fragmentShader.includes('float spume='))
  assert(!pass.fragmentShader.includes('float unresolved='))
  assert(!pass.fragmentShader.includes('vec3 eddy='))
  assert(!pass.fragmentShader.includes('float bedWeight='))
  assert.equal(pass.uniforms.lakeDepth,undefined)
  assert(!pass.fragmentShader.includes('lakeDepth'))
}
// The wet sand is local to Kenfig and uses the existing depth and grit.
for(const modest of [true,false]){
  const sandy=channel(modest,true,'dunes','kenfig')
  const control=channel(modest,true,'dunes','pennard')
  assert.notEqual(sandy.mesh.material.customProgramCacheKey(),control.mesh.material.customProgramCacheKey())
  assert.deepEqual(Object.keys(sandy.pass.uniforms),Object.keys(control.pass.uniforms))
  assert.equal(sandy.pass.uniforms.bedHeight.value.format,T.RedFormat)
  assert.deepEqual(sandy.pass.uniforms.bedHeight.value.image.data,control.pass.uniforms.bedHeight.value.image.data)
  const {fragmentShader:shader}=sandy.pass
  assert.ok(!control.pass.fragmentShader.includes('wetSand'))
  assert.match(shader,/float wetSand=.*depthM/)
  assert.match(shader,/sandBed=mix\(grit/)
  assert.equal(shader.match(/texture2D\(/g).length,control.pass.fragmentShader.match(/texture2D\(/g).length)
}
for(const id of ['tenby','criccieth','harlech','flint','laugharne']){
  for(const modest of [true,false]){
    const {pass}=channel(modest,true,'coast',id)
    const bed=pass.uniforms.bedHeight.value
    assert.equal(bed.format,T.RGFormat)
    assert.equal(pass.uniforms.coastForce.value,['flint','laugharne'].includes(id) ? .32:1)
    assert(pass.fragmentShader.includes('float spume='))
    assert(pass.fragmentShader.includes('float footprint=max(length(dFdx(plan)),length(dFdy(plan)))'))
    assert(pass.fragmentShader.includes('float unresolved=smoothstep(.13,1.64,footprint)*(1.-washing)'))
    const rough=pass.fragmentShader.indexOf('#include <roughnessmap_fragment>')
    assert.ok(rough>=0&&pass.fragmentShader.indexOf('roughnessFactor=sqrt(')>rough)
    assert.ok(pass.fragmentShader.includes('textureLod(skyMap,skyUV,3.5+1.65*unresolved)'))
    assert(pass.fragmentShader.includes('vec3 eddy='))
    assert.match(pass.fragmentShader,/vec3 eddy=[^;]+\*plan\+[^;]+drift/)
    assert.equal(pass.uniforms.waveField.value.generateMipmaps,true)
    assert.equal(pass.uniforms.waveField.value.minFilter,T.LinearMipmapLinearFilter)
    assert(pass.fragmentShader.includes('mix(bottomProfile.g,64.,offshore)'))
    assert.equal(bed.image.data.length,101*101*2)
  }
}
// The shared datum allows one reflection across both bodies of water,
// but only the Dee should break against the open coast.
const ditch=channel(false,true,'coast','flint',true)
assert(ditch.pass.uniforms.lakeDepth.value.isDepthTexture)
assert(!ditch.pass.fragmentShader.includes('float spume='))
assert(!ditch.pass.fragmentShader.includes('unresolved'))
assert(!ditch.pass.fragmentShader.includes('vec3 eddy='))
assert(ditch.pass.fragmentShader.includes('float breakWater='))
// Reuse a single sky field at the foot of the walls. The restored
// castle and the cutaway share a program but change the light weight.
const tower=new T.Mesh(new T.BoxGeometry(6,12,6),new T.MeshStandardMaterial())
const sky=lightField([tower],true)
const masonry={...T.ShaderLib.standard,uniforms:{}}
tower.material.onBeforeCompile(masonry)
for(const [coast,cut] of [[false,false],[true,true],[true,false]]){
  for(const modest of [true,false]){
    const {pass}=channel(modest,true,coast?'coast':'valley',coast?'flint':'',cut,sky)
    const sheltered=!coast||cut
    assert.equal(pass.fragmentShader.includes('float bedWeight='),sheltered)
    assert.equal(pass.fragmentShader.includes('float occluded='),sheltered)
    if(!sheltered)continue
    assert.equal(pass.uniforms.access.value,masonry.uniforms.access.value)
    assert.equal(pass.uniforms.skyFill,sky.strength)
    assert.ok(pass.fragmentShader.indexOf('float occluded=')<pass.fragmentShader.indexOf('float skyOnly='))
  }
}
const {scene,mesh,step,pass}=channel(false,true)
assert(pass.uniforms.lakeDepth.value.isDepthTexture)
assert(pass.fragmentShader.includes('lakeDepth'))
let lens,calls=0
const previous={},renderer={
  shadowMap:{autoUpdate:true},getRenderTarget(){return previous},
  setRenderTarget(value){this.target=value},
  state:{buffers:{depth:{setMask(){}}}},
  render(view,camera){
    assert.equal(view,scene)
    assert(!mesh.visible)
    assert(!this.shadowMap.autoUpdate)
    assert.equal(this.target.depthTexture,pass.uniforms.lakeDepth.value)
    lens=camera;calls++
  }
}
const point=new V(0,level,0)
let checked=0
for(const h of [1,4,20,38])for(const turn of [.16,1.07,2.3,4.89])for(const shift of [0,-.19]){
  const camera=new T.PerspectiveCamera(48,1.6,.08,2000)
  camera.position.set(12*Math.cos(turn),level+h,12*Math.sin(turn))
  camera.lookAt(point)
  camera.setViewOffset(1120,700,1120*shift,35,1120,700)
  camera.updateMatrixWorld()
  step(1,false)
  const n=calls
  mesh.onBeforeRender(renderer,scene,camera)
  assert.equal(calls,n+1)
  assert.equal(renderer.target,previous)
  assert(mesh.visible&&renderer.shadowMap.autoUpdate)
  const actual=new T.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
  const projection=pass.uniforms.lakeProjection.value
  const row=pass.uniforms.lakeRow.value
  const flatRay=point.clone().sub(lens.position).normalize()
  const toWater=point.distanceTo(camera.position)
  const clip=p=>new P(p.x,p.y,p.z,1)
  const pos=clip(point).applyMatrix4(projection)
  const uv=p=>new T.Vector2(p.x/p.w,p.y/p.w)
  for(const depth of [0,.05,1,4,17,90,270]){
    const hit=point.clone().addScaledVector(flatRay,depth)
    const at=clip(hit).applyMatrix4(actual)
    const reach=1-pos.w*row.dot(at.multiplyScalar(1/at.w))
    assert(Math.abs(reach-depth/(toWater+depth))<1e-8)
    for(const slope of [-.054,.0,.062]){
      const ripple=point.clone().sub(camera.position).normalize().reflect(new V(slope,1,-.015).normalize())
      // Trace the new direction from the water to the same range.
      const moved=ripple.sub(flatRay).multiplyScalar(.34)
      const target=hit.clone().addScaledVector(moved,depth)
      const want=uv(clip(target).applyMatrix4(actual))
      const delta=new P(moved.x,moved.y,moved.z,0).multiplyScalar(reach*toWater).applyMatrix4(projection)
      const got=uv(pos.clone().add(delta))
      assert(got.distanceTo(want)<1e-7)
      if(!depth)assert(got.distanceTo(uv(pos))<1e-7,'drift at the waterline')
      checked++
    }
  }
}
console.log(checked,'projected rays at',calls,'mirror positions. Waterline, off-axis lens and fallback passed.')
