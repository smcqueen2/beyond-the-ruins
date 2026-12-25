// Private preparation only. See review/household for input files and licences.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const roster=[
 ['walker','Male_Adult_02','1bca345fc1197b2a1447ef8f277acf7eab015e8454605d7e1cf591e429227112'],
 ['carrier','Female_Adult_03','e62431df8ac7112819cbc21a47e1b2bfc550b779adae26715ac35ee5f7ff2034'],
 ['shepherd','Male_Adult_05','eff0654ea5cd7bdc45eb3fa0ebbae12c15b55660e6e4d6c66bd71b826505ea22']
]
const guard=['head','male','3573078d5b3dbb76eb9f3ea17f702324b0df018bacf182680bde04884ea1c183']
const residents=process.argv.includes('--residents')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
await build({stdin:{contents:`
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
window.prove=async ([a,b])=>{
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const read=x=>loader.parseAsync(Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer,'')
 const {scene}=await read(a),animations=b?(await read(b)).animations:[]
 const mixer=new T.AnimationMixer(scene)
 const box=()=>new T.Box3().setFromObject(scene,true)
 const log=[]
 function check(clip){
  scene.updateMatrixWorld(true)
  const data=[]
  scene.traverse(o=>{
   if(!o.isSkinnedMesh)return
   const bounds=new T.Box3().setFromObject(o,true)
   let sum=0,p=new T.Vector3()
   for(let i=0;i<o.geometry.attributes.position.count;i++)sum+=o.getVertexPosition(i,p).dot(new T.Vector3(1,2,3))*(i+1)
   data.push([o.material.name,o.skeleton.bones.length,bounds.min.toArray(),bounds.max.toArray(),sum])
   if(!clip&&o.material.name.endsWith('_head')){
    let pos=[],uv=[]
    for(let i=0;i<o.geometry.attributes.position.count;i++){
     pos.push(o.localToWorld(o.getVertexPosition(i,p)).toArray())
     uv.push(new T.Vector2().fromBufferAttribute(o.geometry.attributes.uv,i).toArray())
    }
    window.head={pos,uv,idx:Array.from(o.geometry.index.array)}
   }
  })
  log.push([clip||'bind',box().getSize(new T.Vector3()).toArray(),data])
 }
 check()
 for(let clip of animations.slice(0,2)){
  mixer.stopAllAction()
  mixer.clipAction(clip).play()
  mixer.update(.42)
  check(clip.name)
 }
 return [log,window.head]
}`,resolveDir:process.cwd()},bundle:true,outfile:'work/proof.js'})
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage()
p.on('console',m=>console.log(m.text().slice(0,150)))
await p.addScriptTag({path:'work/proof.js'})
 for(const [name,file,expected] of residents?roster:[guard]){
  const model=fs.readFileSync('work/'+file+'.glb')
  assert.equal(digest(model),expected)
  const motion=residents?null:fs.readFileSync('work/demo-fixture-animations-rocketbox-anims-male.glb')
  if(motion)assert.equal(digest(motion),'dcad4cd23151cab4af3d864aac4df6d540c876883b6b7aa37802ba98b0ccfb5a')
  const length=model.readUInt32LE(12)
  const gltf=JSON.parse(model.toString('utf8',20,20+length))
  const face=gltf.images.find(image=>image.name.endsWith('_head_color'))
  const view=gltf.bufferViews[face.bufferView],start=28+length+view.byteOffset
  await sharp(model.subarray(start,start+view.byteLength)).resize(512).jpeg({quality:90}).toFile('work/'+name+'.jpg')
  let [log,head]=await p.evaluate(a=>prove(a),[model,motion].map(bytes=>bytes?.toString('base64')))
  if(motion){
   assert.deepEqual(log.map(row=>row[0]),['bind','idle','walk'])
   assert.ok(log[0][1][1]>1.8&&log[0][1][1]<1.85)
  }
  assert.ok(head?.pos.length>500&&log[0][1][1]>1.45&&log[0][1][1]<2.1)
  for(const [,size,meshes] of log){
   assert.ok(size.every(Number.isFinite))
   assert.ok(meshes.every(row=>row[1]===80&&Number.isFinite(row[4])))
  }
  if(motion)assert.equal(new Set(log.map(row=>row[2][0][4])).size,3)
  console.log(JSON.stringify(log))
  fs.writeFileSync('work/'+name+'.json',JSON.stringify(head))
 }
}finally{await browser.close()}
