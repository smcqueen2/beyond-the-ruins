// Re-sample the existing GLBs at their own UVs. Compare the costume's
// vertex colours in linear space, before lights, shadows and tone mapping.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three'),sharp=require('sharp')
const source=await readFile(new URL('./company.js',here),'utf8')
const built=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:source+'\nexport {company}'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {company,scenes}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}

const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
const rgb=()=>[[],[],[]]
const samples=async bytes=>{
  const length=bytes.readUInt32LE(12)
  const doc=JSON.parse(bytes.toString('utf8',20,20+length))
  const primitive=doc.meshes[doc.nodes.find(n=>n.name==='Face').mesh].primitives[0]
  const material=doc.materials[primitive.material]
  const texture=doc.textures[material.pbrMetallicRoughness.baseColorTexture.index]
  const view=index=>{
    const {byteOffset=0,byteLength}=doc.bufferViews[index]
    const start=length+28+byteOffset
    return bytes.subarray(start,start+byteLength)
  }
  const image=view(doc.images[texture.source].bufferView)
  const {data,info}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const position=doc.accessors[primitive.attributes.POSITION]
  const xyz=view(position.bufferView),uv=view(doc.accessors[primitive.attributes.TEXCOORD_0].bufferView)
  const cheek=rgb(),neck=rgb()
  for(let i=0;i<position.count;i++){
    const x=Math.abs(xyz.readFloatLE(i*12)),y=xyz.readFloatLE(i*12+4),z=xyz.readFloatLE(i*12+8)
    const patch=x>.034&&x<.057&&y>.116&&y<.155&&z>.088?cheek:x<.045&&y>0&&y<.044&&z>.018?neck:null
    if(!patch)continue
    const u=Math.floor(uv.readFloatLE(8*i)*info.width),v=Math.floor(uv.readFloatLE(8*i+4)*info.height)
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let k=0;k<3;k++){
      patch[k].push(data[3*((v+a)*info.width+u+b)+k])
    }
  }
  const colour=c=>new T.Color().setRGB(...c.map(a=>median(a)/255),T.SRGBColorSpace)
  return [position.count,{cheek:colour(cheek),neck:colour(neck)}]
}
const maps=new Map(),urls={}
for(const name of ['walker','watchman','shepherd','carrier']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
  maps.set(...await samples(bytes))
}
assert.equal(maps.size,4)

const maxError={neck:0,cheek:0,hand:0,arm:0},tested={neck:0,cheek:0,hand:0,arm:0}
function check(body,face,label){
  const sample=maps.get(face.geometry.attributes.position.count)
  const light=new T.Color().setRGB(1.035,1,.985).multiply(face.material.color)
  const {position,skinIndex,color,_surface}=body.geometry.attributes
  const pixels={neck:rgb(),cheek:rgb(),hand:rgb(),arm:rgb()}
  for(let i=0;i<position.count;i++){
    if(_surface.getX(i)!==4)continue
    const b=skinIndex.getX(i),y=position.getY(i)
    const kind=b===1&&Math.abs(y-.502)<1e-5?'neck':
      b===2&&Math.abs(y-.133)<1e-5?'cheek':b===5||b===8?'hand':
      (b===4||b===7)&&y<-.36?'arm':null
    if(!kind)continue
    const c=pixels[kind]
    c[0].push(color.getX(i))
    c[1].push(color.getY(i))
    c[2].push(color.getZ(i))
  }
  assert(pixels.neck[0].length>=8,label+' throat')
  for(const [kind,channels] of Object.entries(pixels)){
    if(!channels[0].length)continue
    const gain={neck:.54,cheek:.94,hand:.90,arm:.89}[kind]
    const target=(kind==='neck'?sample.neck:sample.cheek).clone().multiply(light).multiplyScalar(gain)
    const delta=Math.max(...channels.map((list,k)=>Math.abs(median(list)/target.toArray()[k]-1)))
    assert(delta<(kind==='hand'?.11:.07),label+' '+kind+' pigment error '+delta)
    maxError[kind]=Math.max(maxError[kind],delta)
    tested[kind]++
  }
}

for(const id of Object.keys(cast))for(const plan of scenes(id,()=>0)){
  if(plan.kind!=='talk'&&!plan.carriage)continue
  const roles=plan.kind==='talk'?[plan.role,plan.guest]:
    plan.kind==='carriage'?[plan.role,'passenger']:[plan.role]
  const group=new T.Group(),ready=Promise.withResolvers()
  let count=0
  const run=company(T,group,plan,{urls,lite:false,register(){
    if(++count===roles.length)ready.resolve()
  }})
  run(0,true)
  await ready.promise
  for(const role of roles){
    const body=lod=>group.getObjectByName(role+' · '+lod)
    const face=body('portrait').getObjectByName('Face')
    for(const lod of ['distance','portrait'])check(body(lod),face,id+' '+role+' '+lod)
  }
}
assert.equal(tested.neck,146)
assert.equal(tested.cheek,73)
assert(tested.hand>=120&&tested.arm>=6)
console.log({tested,maxError})
