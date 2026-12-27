import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {profile,storeys,lightsFor} from './tower.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const result=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('./broken-crowns.js',import.meta.url))],
  nodePaths:[fileURLToPath(new URL('../../castles/ogmore/threejs/node_modules',import.meta.url))],
  platform:'node',format:'esm',minify:true,write:false,bundle:true
})
const {brokenCrowns}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))

// Stand in for a byte skyline with known wall heights. Keep the tests
// independent of lighting, site-specific estimates and browser resources.
const masonry=new T.MeshStandardMaterial({side:T.DoubleSide})
masonry.surfaceId=0
const model=[new T.Mesh(new T.BufferGeometry(),masonry)]
function build(site,height,modest=false){
  const width=128,data=new Uint8Array(width*width)
  for(let i=0;i<data.length;i++){
    const x=(i%width+.5-width/2)/4,y=(Math.floor(i/width)+.5-width/2)/4
    data[i]=Math.round(6*(10+height(x,y)))
  }
  const scene=new T.Scene(),uniforms={skyline:{value:{image:{width,data}}},ruinExtent:{value:16}}
  const paint=brokenCrowns({towers:[],walls:[],halls:[],gates:[],...site},scene,model,uniforms,modest)
  const [mesh]=scene.children
  paint(0)
  if(!mesh)return null
  assert.equal(scene.children.length,1)
  assert.ok(mesh.visible)
  assert.equal(mesh.material,masonry)
  assert.equal(mesh.castShadow,false)
  paint(1)
  assert.ok(!mesh.visible)
  paint(0)
  assert.ok(mesh.visible)
  assert.equal(model.length,1)
  for(const attr of Object.values(mesh.geometry.attributes)){
    assert.equal(attr.count,mesh.geometry.attributes.position.count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  return mesh
}
const hit=(mesh,x,y)=>new T.Raycaster(new T.Vector3(x,16,-y),new T.Vector3(0,-1,0)).intersectObject(mesh).length>0
const wall=[-9,0,9,0,7,2,1]
const foot={walls:[[-9,0,9,0,3.2,1.12,0]]}
for(const modest of [true,false]){
  const low=build(foot,()=>.13,modest)
  for(let i=-8;i<=8;i++)assert.ok(hit(low,i,0),'cut through a low footing')
}
assert.equal(build({walls:[wall]},()=>.5),null)
assert.equal(build({walls:[wall]},()=>10),null)
assert.equal(build({solids:[[[[0,0],[1,0],[1,1],[0,1]],0,.21]]},()=>.15),null)
assert.equal(build({solids:[[[[0,0],[2,0],[2,.425],[0,.425]],0,3]]},()=>2),null)
const breach={walls:[wall],gates:[[-5,0,5,4,8,0,0,2]],halls:[[6,0,2,4,5,0]],
  paths:[[4.1,-4,4.1,4,.85,3,5,'steps']]}
const height=x=>Math.abs(x)<1.7?0:5
const large=build(breach,height)
const small=build(breach,height,true)
assert.ok(large.geometry.index.count>small.geometry.index.count)
for(const mesh of [large,small]){
  for(const x of [-8,-3,3,8])assert.ok(hit(mesh,x,0))
  for(const x of [-10,-5,-1,0,1,4.1,6,10])assert.ok(!hit(mesh,x,0))
  for(const y of [-1.05,1.05])assert.ok(!hit(mesh,3,y))
}
// A second wall can end in the chamber or touch the head of a light.
// Shoot through the centre of every splay, including the inner reveal.
let holes=0
for(const shape of ['round','polygon','square','D','apse']){
  const w=10,d=11,top=10,loop=profile(shape,w,d),{ratio,levels}=storeys(w,d,0,top)
  const mesh=build({walls:[[0,0,8,0,10,4]],towers:[[shape,0,0,w,d,top]]},()=>8.2)
  assert.ok(hit(mesh,7,0))
  assert.ok(!hit(mesh,0,0))
  assert.ok(loop.some(([x,y])=>x<0&&hit(mesh,x*(1+ratio)/2,y*(1+ratio)/2)),shape+' crown')
  for(let i=0;i<loop.length;i++){
    const [x,y]=loop[i],[u,v]=loop[(i+1)%loop.length]
    const lights=lightsFor(i,Math.hypot(x-u,y-v),w,top,levels)
    for(const {n,z} of lights)if(z===top-2)for(let j=0;j<n;j++){
      const t=(j+.5)/n
      for(const k of [ratio*.87,ratio+.025,(ratio+1)/2,.99]){
        assert.ok(!hit(mesh,k*(x+t*(u-x)),k*(y+t*(v-y))),shape+' light '+i+' '+j)
      }
      holes++
    }
  }
}
assert.ok(holes>0)
console.log('Crown checks passed for a breach, passage, hall, stair, curtain and',holes,'splayed tower lights.')
