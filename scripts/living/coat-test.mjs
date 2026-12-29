import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const output=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),
    contents:"export {makeHorse} from './stud.js'; export {sculpt} from './stud-mesh.js'"},
  bundle:true,write:false,format:'esm'
})
const {makeHorse,sculpt}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'))

const trials=[
  ['cart','coity','flaxen'],['mount','tenby','black'],['pack','cilgerran','seal'],
  ['idle','dinefwr','grey'],['graze',undefined,'chestnut'],['carriage','raglan','roan']
]
let rings=0,tiles=0,minimum=1,maximum=0
let nap,field
const dyes=new Map(),keys=new Set()
for(const lite of [false,true])for(const [mode,site,coat] of trials){
  const model=makeHorse(T,{mode,site,coat,lite,seed:921*mode.length})
  const {geometry,material}=model.root.children[0]
  const {position,normal,color,fibre,uv,brush}=geometry.attributes
  const shader={...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(shader)
  field??=shader.uniforms.horseHair.value
  assert.equal(shader.uniforms.horseHair.value,field)
  keys.add(material.customProgramCacheKey())
  const dye=shader.uniforms.horseDye.value.toArray()
  if(lite)assert.deepEqual(dye,dyes.get(coat),mode+' pigment changes with detail')
  else dyes.set(coat,dye)
  assert.equal(brush.itemSize,lite?2:1)
  assert.ok(brush.array instanceof Uint8Array)
  assert.equal(brush.count,position.count)
  const sample=shader.vertexShader.indexOf('coatPoint=vec4(position,')
  assert.ok(sample>=0&&sample<shader.vertexShader.indexOf('#include <skinning_vertex>'))
  assert.equal(shader.fragmentShader.match(/texture2D\(horseHair,/g)?.length,2)
  assert.ok(shader.fragmentShader.includes('returnLight*coatPoint.w'))
  const cols=lite?16:36,rows=28
  // Barrel and neck make up the first continuous surface. Its duplicated
  // back edge should stay invisible under both direct and grazing light.
  for(let i=0;i<=rows;i++){
    const a=(cols+1)*i,b=a+cols
    assert.equal(brush.getX(a),255)
    assert.equal(brush.getX(a),brush.getX(b))
    if(lite){
      assert.equal(brush.getY(a),brush.getY(b))
      assert.ok(brush.getY(a)>=176&&brush.getY(a)<=186)
    }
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
  // Tack, eyelids and loose mane strands share the horse draw but
  // should never pick up a continuation of the dapple pattern.
  const skin=geometry.attributes.skinIndex
  let bare=0,marked=0
  for(let i=0;i<position.count;i++){
    const name=model.root.children[0].skeleton.bones[skin.getX(i)].name
    if(brush.getX(i))marked++
    else bare++
    if(/^(?:Dock|Tail|Wheel|Axle|Eyelid|Lead knot)/.test(name))assert.equal(brush.getX(i),0,name)
  }
  assert.ok(marked>(cols+1)*(rows+1)&&bare>500)
  if(lite){
    assert.ok(!material.normalMap&&!fibre&&!uv)
    assert.ok(!shader.fragmentShader.includes('texture2D(normalMap,'))
    continue
  }
  nap??=material.normalMap
  assert.ok(nap&&material.normalMap===nap)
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
assert.equal(keys.size,2)
assert.equal(field.wrapS,T.RepeatWrapping)
assert.equal(field.wrapT,T.RepeatWrapping)
assert.ok(field.generateMipmaps&&field.minFilter===T.LinearMipmapLinearFilter)
assert.ok(field.image.data.byteLength<=256*256*4)
for(let channel=0;channel<4;channel++){
  const values=field.image.data.filter((_,i)=>i%4===channel)
  const mean=values.reduce((sum,v)=>sum+v,0)/values.length
  const spread=Math.sqrt(values.reduce((sum,v)=>sum+(v-mean)**2,0)/values.length)
  assert.ok(Math.abs(mean-128)<12&&spread>19&&spread<89,[channel,mean,spread])
}
assert.ok(dyes.get('grey')[2]>dyes.get('roan')[2]&&dyes.get('roan')[2]>dyes.get('black')[2])
assert.ok(dyes.get('roan')[3]>dyes.get('grey')[3])
for(const lite of [false,true]){
  const build=seed=>{
    const horse=makeHorse(T,{mode:'idle',coat:'grey',lite,seed})
    const shader={...T.ShaderLib.standard,uniforms:{}}
    horse.root.children[0].material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.horseHair.value,field)
    return shader.uniforms.horseDye.value.toArray()
  }
  const first=build(123)
  assert.notDeepEqual(first,build(4567))
  assert.deepEqual(first,build(123))
  // Other animals still use this builder without any equine fields.
  const m=sculpt(T,lite),bone=m.bone('Body')
  m.oval(bone,0x6d4532,0,0,0,.1,.1,.1)
  const body=m.finish()
  assert.ok(!body.geometry.hasAttribute('brush'))
  const shader={...T.ShaderLib.standard,uniforms:{}}
  body.material.onBeforeCompile(shader)
  assert.ok(!shader.uniforms.horseHair&&!shader.fragmentShader.includes('coatPoint'))
  assert.ok(!keys.has(body.material.customProgramCacheKey()))
}
console.log({rings,tiles,minimum,maximum,sharedBytes:field.image.data.byteLength})
