// Exercise the same working mesh used while the portrait is unavailable.
// Use the public clock and the real pairs, including their seeded offsets.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

const base=new URL('./',import.meta.url)
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',base))
const T=require('three')
const source=await readFile(new URL('company.js',base),'utf8')
const build=require('esbuild').buildSync({
  stdin:{contents:source+'\nexport {company}',resolveDir:fileURLToPath(base)},
  bundle:true,write:false,format:'cjs',platform:'node',external:['three']
})
const lib={}
new Function('module','require',build.outputFiles[0].text)(lib,require)
const {scenes,company}=lib.exports
const faces=new Set(),profiles=new Set()
let map,peak=0,frames=0,minimum=1,maximum=0,speakers=0,closest=1

function watch(model,name){
  const {geometry,material}=model
  const {position:p,skinIndex,_surface}=geometry.attributes
  assert.equal(p.usage,T.DynamicDrawUsage,name)
  assert.equal(model.children.filter(o=>o.isMesh).length,0,name+' separate head')
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,
    fragmentShader:T.ShaderLib.standard.fragmentShader}
  material.onBeforeCompile(shader)
  assert.ok(shader.fragmentShader.includes('texture2D(smallFabric'))
  const swatch=shader.uniforms.smallFabric.value
  assert.ok(swatch.isDataTexture&&swatch.generateMipmaps&&swatch.image.width===128)
  map??=swatch
  assert.equal(swatch,map,name+' duplicate texture')
  const fit=shader.uniforms.smallFit.value
  profiles.add(fit.toArray().join(','))
  const before=p.array.slice()
  const count=geometry.index.count/3
  assert.ok(count<8000,name+' triangles '+count)
  peak=Math.max(peak,count)
  let start,end,blink=1,open=0,travel=0,smile=0,lowest=1,highest=-1
  function pose(){
    assert.equal(p.updateRanges.length,1,name)
    const range=p.updateRanges[0]
    start??=range.start
    end??=start+range.count
    assert.equal(start,range.start)
    assert.equal(end-start,range.count)
    assert.ok(range.count<=3*180,name+' streaming too many vertices')
    const first=start/3
    // Two nine-column eyelid patches, two eyebrows and the lower
    // and upper lip. Check both eyes and the opening at the lip seam.
    for(const eye of [first,first+45]){
      const mid=eye+4
      const gap=p.getY(mid+36)-p.getY(mid)
      assert.ok(gap>=-1e-6&&gap<.012,name+' lid inversion')
      blink=Math.min(gap,blink)
      open=Math.max(open,gap)
      const iris=mid+18
      travel=Math.max(travel,Math.abs(p.getX(iris)-before[iris*3]))
      for(const j of [0,9,18,27,36]){
        const outward=Math.sign(p.getX(mid))
        for(let k=eye+j;k<eye+j+8;k++){
          assert.ok(outward*(p.getX(k+1)-p.getX(k))>.002,name+' crossed eye strip')
        }
      }
    }
    const mouth=end/3-44,lower=mouth+16,upper=lower+11
    const gap=p.getY(upper)-p.getY(lower)
    assert.ok(gap>.001&&gap<.007,name+' lip inversion')
    lowest=Math.min(lowest,gap)
    highest=Math.max(highest,gap)
    smile=Math.max(smile,p.getY(mouth)-before[mouth*3+1])
    frames++
  }
  function inspect(){
    assert.ok(blink<.001&&open>.009,name+' missing blink')
    assert.ok(travel>.00025,name+' still pupil')
    assert.ok(smile>.00028,name+' still mouth')
    assert.ok(highest-lowest>.002,name+' no speech')
    speakers++
    minimum=Math.min(minimum,blink)
    maximum=Math.max(maximum,highest)
    assert.deepEqual(p.array.subarray(0,start),before.subarray(0,start),name+' changed outfit')
    assert.deepEqual(p.array.subarray(end),before.subarray(end),name+' changed accessories')
    for(let i=start/3;i<end/3;i++){
      assert.equal(skinIndex.getX(i),2,name+' wrong joint')
      assert.ok(_surface.getX(i)===4||_surface.getX(i)===8,name+' wrong material')
      assert.ok(p.getZ(i)>.06&&p.getZ(i)<.14,name+' misplaced feature')
    }
    faces.add(before.slice(start,end).join(','))
    closest=Math.min(closest,open)
  }
  const shape=()=>p.array.slice(start,end)
  return {pose,inspect,shape,version:()=>p.version,rest:()=>assert.deepEqual(p.array,before,name+' reset')}
}

for(const id of Object.keys(cast)){
  const plan=scenes(id,()=>0).find(p=>p.kind==='talk')
  const group=new T.Group()
  const run=company(T,group,plan,{lite:true,urls:{},register:()=>assert.fail('unexpected portrait')})
  const studies=[]
  group.traverse(mesh=>{
    if(mesh.isSkinnedMesh)studies.push(watch(mesh,id+' '+mesh.name))
  })
  assert.equal(studies.length,2,id)
  for(let i=0;i<=470;i++){
    run(i*.04,true)
    for(const actor of studies)actor.pose()
  }
  for(const actor of studies)actor.inspect()
  run(8.17,true)
  const still=studies.map(a=>a.shape()),versions=studies.map(a=>a.version())
  run(8.17,true)
  assert.deepEqual(studies.map(a=>a.version()),versions,id+' paused uploads')
  run(8.17,false)
  for(const actor of studies)actor.rest()
  const inactive=studies.map(a=>a.version())
  run(8.24,false)
  assert.deepEqual(studies.map(a=>a.version()),inactive,id+' distant uploads')
  run(8.17,true)
  assert.deepEqual(studies.map(a=>a.shape()),still,id+' return')
  run(2.77,true)
  run(8.17,true)
  assert.deepEqual(studies.map(a=>a.shape()),still,id+' scrub')
}
assert.equal(speakers,56)
assert.equal(faces.size,56)
assert.ok(profiles.size>42)
console.log({speakers,frames,profiles:profiles.size,peak,blinkMm:minimum*1000,
  smallestOpenMm:closest*1000,maximumLipGapMm:maximum*1000})
