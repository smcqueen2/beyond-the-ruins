import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const output=require('esbuild').buildSync({
  entryPoints:[fileURLToPath(new URL('stud.js',import.meta.url))],bundle:true,write:false,format:'esm'
})
const {makeHorse}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'))

const trials=[
  ['cart','coity','flaxen'],['mount','tenby','black'],['pack','cilgerran','seal'],
  ['idle','dinefwr','grey'],['graze',undefined,'chestnut'],['carriage','raglan','roan']
]
let rings=0,tiles=0,minimum=1,maximum=0
let nap
for(const lite of [false,true])for(const [mode,site,coat] of trials){
  const model=makeHorse(T,{mode,site,coat,lite,seed:921*mode.length})
  const {geometry,material}=model.root.children[0]
  const {position,normal,color,fibre,uv}=geometry.attributes
  const cols=lite?16:36,rows=28
  // Barrel and neck make up the first continuous surface. Its duplicated
  // back edge should stay invisible under both direct and grazing light.
  for(let i=0;i<=rows;i++){
    const a=(cols+1)*i,b=a+cols
    for(const field of [position,normal,color]){
      const left=new T.Vector3().fromBufferAttribute(field,a)
      const right=new T.Vector3().fromBufferAttribute(field,b)
      assert.ok(left.distanceTo(right)<1e-6,mode+' seam '+i)
    }
    if(!lite){
      assert.equal(fibre.getX(a),fibre.getX(b))
      assert.equal(uv.getX(b)-uv.getX(a),7)
      assert.ok(Math.abs(uv.getY(b)-uv.getY(a))<1e-6)
    }
    rings++
  }
  if(lite){
    assert.ok(!material.normalMap&&!fibre&&!uv)
    continue
  }
  nap??=material.normalMap
  assert.ok(nap&&material.normalMap===nap)
  const shader={...T.ShaderLib.standard}
  material.onBeforeCompile(shader)
  assert.equal(shader.fragmentShader.match(/texture2D\(normalMap,/g)?.length,2)
  const rough=fibre.array.subarray(0,(rows+1)*(cols+1))
  const lo=Math.min(...rough)-3,hi=Math.max(...rough)-3
  assert.ok(lo>.5&&hi<.8&&hi-lo>.1,mode+' coat roughness')
  minimum=Math.min(minimum,lo)
  maximum=Math.max(maximum,hi)
  // Smooth changes of direction must not fold the fibre map or pull
  // adjacent hair samples into a line at the shoulder.
  const ix=geometry.index.array
  for(let j=0;j<rows*cols*6;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2]
    const du=i=>uv.getX(i)-uv.getX(a),dv=i=>uv.getY(i)-uv.getY(a)
    const relative=(du(c)*dv(b)-du(b)*dv(c))*cols*rows/(7*8)
    assert.ok(relative>.5&&relative<1.5,mode+' fibre distortion '+j)
    tiles++
  }
}
console.log({rings,tiles,minimum,maximum})
