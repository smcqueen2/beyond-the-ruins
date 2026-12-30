import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {projectGroves,rootPatch} from './grove-shade.mjs'
const dir=import.meta.dirname,og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const lights=require(join(og,'src/rig.json')).lights.filter(([, , ,power])=>power>0)
const code=await readFile(join(dir,'cloud-light.js'))
const {cloudLight}=await import('data:text/javascript;base64,'+code.toString('base64'))
const ids=Object.keys(JSON.parse(await readFile(join(dir,'routes.json'))))
const original=T.ShaderChunk.lights_fragment_begin
const cameras=[[20,8,70],[-130,60,-85],[0,260,0]].map(([x,y,z])=>{
  const camera=new T.PerspectiveCamera(48,1,.08,2000)
  camera.position.set(x,y,z)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  return camera
})
// Use the same inverse rotation as the shader. A wall and a blade of
// grass on one ray must agree, whatever the visitor's camera orientation.
function intercept(p,sun,camera){
  const view=camera.matrixWorldInverse
  const rot=new T.Matrix3().setFromMatrix4(view).transpose()
  const world=p.clone().applyMatrix4(view).applyMatrix3(rot).add(camera.position)
  const dir=sun.clone().transformDirection(view).applyMatrix3(rot)
  return world.addScaledVector(dir,-world.y/Math.max(.26,dir.y))
}
let samples=0,fragment
for(const id of ids){
  const {look}=entranceFor(id),[x,north,h]=look
  const chunks={lights_fragment_begin:original}
  const land=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
  const light=new T.DirectionalLight()
  cloudLight(chunks,look,land,light)
  const ground={...T.ShaderLib.standard,uniforms:{}}
  land.material.onBeforeCompile(ground)
  assert.equal(ground.uniforms.cloudSun.value,light.position)
  assert.ok(ground.vertexShader.includes('vec3 pointM=position;'))
  assert.ok(ground.vertexShader.includes('cloudCover=amount;'))
  assert.ok(ground.vertexShader.includes('cloudCover*=1.-groveShade;'))
  assert.deepEqual(land.material.defaultAttributeValues.groveShade,[0])
  assert.ok(!ground.fragmentShader.includes('breakLight'))
  assert.ok(ground.fragmentShader.includes('1.085),cloudCover);'))
  assert.ok(ground.fragmentShader.indexOf('directLight.color*=mix')<ground.fragmentShader.indexOf('getShadow( directionalShadowMap'))
  fragment??=ground.fragmentShader
  assert.equal(ground.fragmentShader,fragment,id+' changed terrain fragment shader')
  const f=chunks.lights_fragment_begin
  const params=f.match(/cloudBase=mat2\(([-.0-9,]+)\)\*breakLight\+vec2\(([-.0-9]+),.13\)/)
  assert.ok(params,id)
  assert.ok(ground.vertexShader.includes(params[0]))
  const [a,b,c,d]=params[1].split(',').map(Number),axis=+params[2]
  assert.ok(Math.abs(b*x-d*north)<1e-5,id+' lateral shift')
  assert.ok(Math.abs(.46*(a*x-c*north)+axis-.96)<1e-5,id+' gate offset')
  assert.ok(Math.abs(a*b+c*d)<1e-7&&a*d-b*c>0,id+' distorted patch')
  const insert=f.indexOf('directLight.color*=mix')
  assert.ok(insert>f.indexOf('getDirectionalLightInfo('))
  assert.ok(insert<f.indexOf('getShadow( directionalShadowMap'))
  assert.equal(f.match(/texture/g)?.length,original.match(/texture/g)?.length)
  assert.ok(f.includes('cameraPosition+geometryPosition*mat3(viewMatrix)'))
  assert.ok(f.includes('pointM.xz-pointM.y*fromSun.xz/max(.26,fromSun.y)'))
  cloudLight(chunks,look)
  assert.equal(chunks.lights_fragment_begin,f)
  for(const [,direction] of lights){
    const [e,n,y]=direction
    const sun=new T.Vector3(e,y,-n).normalize()
    assert.ok(sun.y>.26)
    const wall=new T.Vector3(x,h,-north)
    const ground=wall.clone().addScaledVector(sun,-wall.y/sun.y)
    for(const camera of cameras){
      for(const step of [-5,0,10,70]){
        const p=wall.clone().addScaledVector(sun,step)
        assert.ok(intercept(p,sun,camera).distanceTo(ground)<1e-8)
        samples++
      }
    }
  }
}
assert.equal(T.ShaderChunk.lights_fragment_begin,original)
// One distant tree on three different slopes. Reuse the array between
// presets so a stale footprint, north/south reversal or fixed plane fails.
const axis=Array.from({length:101},(_,i)=>.4*(i-50))
const start=x=>Math.max(0,Math.min(101,Math.ceil(50+x/.4)))
const positions=new Float32Array(axis.length**2*3)
const shade=new Uint8Array(axis.length**2),crown=[0,0,5,5,2]
// The area under (1 - d²/r²)² over a disc is pi*r²/3. Moving a
// small crown between the coarse vertices should not lose the shade
// or stamp a dark square the size of the entire terrain cell.
for(const radius of [.17,.4,1.28])for(const x of [0,.1,.2])for(const y of [0,.1,.2]){
  shade.fill(0)
  rootPatch(axis,start,shade,x,y,radius)
  const sum=shade.reduce((sum,q)=>sum+q,0)*.4**2
  const ideal=159*Math.PI*radius**2/3
  assert.ok(Math.abs(sum/ideal-1)<.14,'shadow coverage '+sum/ideal)
  const first=shade.slice()
  rootPatch(axis,start,shade,x,y,radius)
  if(radius>1)assert.deepEqual(shade,first,'resolved roots')
  else assert.ok(shade.every((q,i)=>q>=first[i]&&q<=159),'distant stand')
}
for(const slope of [0,.2,-.2]){
  for(let k=0;k<shade.length;k++)positions[k*3+1]=slope*axis[k%axis.length]
  for(const [label,[e,n,h]] of lights){
    const sun=new T.Vector3(e,h,-n).multiplyScalar(53)
    projectGroves(axis,start,positions,crown,shade,sun)
    const t=5/(h-slope*e)
    const i=Math.round(50-t*e/.4),j=Math.round(50-t*n/.4)
    assert.ok(shade[j*axis.length+i]>228,label+' crown projection')
    const footprint=shade.slice()
    projectGroves(axis,start,positions,[],shade,sun)
    assert.ok(shade.every(v=>v===0),label+' removed woodland')
    projectGroves(axis,start,positions,[...crown,...crown],shade,sun)
    assert.deepEqual(shade,footprint,label+' overlapping crowns')
  }
}
console.log(ids.length,'sites,',samples,'matching intersections under three sun angles and three camera positions.')
