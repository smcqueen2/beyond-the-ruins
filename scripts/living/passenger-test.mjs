import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {arrival} from './arrival.mjs'

// Use the actual wagon, actor and morphs. Only bitmap decoding is stubbed.
const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:
    "export {person} from './people.js';export {scenes} from './company.js';export {makeHorse} from './stud.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,scenes,makeHorse}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['carrier','watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p)
const at=(joint,...p)=>v(...p).applyQuaternion(joint.quaternion).add(joint.position)
const state=bones=>bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
const peak=[0,0]
let frames=0,fits=0,wristAngle=0,headroom=1,soleError=0

function cabin(site,plan,lite){
  const {bench,root,update}=makeHorse(T,{site,mode:'carriage',seed:plan.seed,cloth:plan.colour,lite,ground:()=>0})
  update(0)
  root.updateMatrixWorld(true)
  const model=root.getObjectByName('Horse and tack')
  const transform=bench.matrixWorld.clone().invert().multiply(model.matrixWorld)
  const {index,attributes}=model.geometry
  const points=Array.from({length:attributes.position.count},(_,i)=>model.getVertexPosition(i,v()).applyMatrix4(transform))
  const hit=v()
  function height(x,z,up=false){
    const ray=new T.Ray(v(x,.16,z),v(0,up?1:-1,0))
    let distance=Infinity
    for(let j=0;j<index.count;j+=3){
      const a=points[index.getX(j)],b=points[index.getX(j+1)],c=points[index.getX(j+2)]
      if(ray.intersectTriangle(a,b,c,false,hit))distance=Math.min(distance,hit.distanceTo(ray.origin))
    }
    assert(Number.isFinite(distance),site+' missing decking')
    return .16+(up?distance:-distance)
  }
  return {cushion:height(0,0),floor:[height(-.11,.39),height(.11,.39)],
    roof:Math.min(...[-.18,0,.18].map(x=>height(x,.03,true)))}
}

function envelope(body,cabin,label,first){
  const {position,skinIndex,_surface:material}=body.geometry.attributes
  const q=v(),feet=[Infinity,Infinity]
  let bottom=Infinity
  body.updateMatrixWorld(true)
  for(let i=0;i<position.count;i++){
    const joint=skinIndex.getX(i)
    if(!first&&joint===0)continue
    body.getVertexPosition(i,q)
    const x=Math.abs(q.x)
    assert(q.z>-.295&&q.z<.74&&x<.57,label+' backboard or wall')
    if(q.y<.24&&Math.abs(q.z)<.197)assert(x<.34,label+' lateral luggage')
    if(q.y>.75){
      assert(x<.25&&q.y<cabin.roof-.021,label+' canopy')
      headroom=Math.min(headroom,cabin.roof-q.y)
    }
    if(joint!==0)continue
    if(q.z<.216)bottom=Math.min(bottom,q.y)
    if(material.getX(i)===2&&q.z>.23){
      const j=q.x>0?1:0
      feet[j]=Math.min(feet[j],q.y)
    }
  }
  if(first){
    assert(Math.abs(bottom-cabin.cushion)<.003,label+' cushion')
    for(let j=0;j<2;j++){
      const gap=Math.abs(feet[j]-cabin.floor[j])
      assert(gap<.002,label+' sole gap '+gap)
      soleError=Math.max(soleError,gap)
    }
  }
  fits++
}

// A raised wrist alone would also pass with a closed fist. Look for all
// five ends of the open hand in its own bone frame in both costumes.
function greeting(body,label){
  const {position:p,skinIndex:bone,_surface:kind}=body.geometry.attributes
  const tips=[[32,-35,60],[28,-13,74],[24,11,80],[20,34,76],[8,70,26]]
  for(const [x,y,z] of tips){
    let gap=Infinity
    for(let i=0;i<p.count;i++){
      if(bone.getX(i)!==5||kind.getX(i)!==4)continue
      gap=Math.min(gap,Math.hypot(1000*p.getX(i)-x,1000*p.getY(i)-y,1000*p.getZ(i)-z))
    }
    assert(gap<3,label+' missing fingertip or thumb at '+[x,y,z])
  }
}

for(const [site,{coat}] of Object.entries(arrival)){
  const plan=scenes(site,()=>0).find(p=>p.kind==='carriage')
  const seed=(plan.seed+2*7919)>>>0
  const actor=person(T,{role:'passenger',seed,coat,trim:plan.trim,seat:{site},urls})
  actor.update(0)
  assert(await actor.ready)
  for(const close of [false,true]){
    const room=cabin(site,plan,!close)
    const label=site+(close?' · portrait':' · distance')
    const body=actor.group.getObjectByName('passenger'+label.slice(site.length))
    const bones=body.skeleton.bones,face=body.getObjectByName('Face')
    const triangles=body.geometry.index.count/3
    peak[+close]=Math.max(peak[+close],triangles)
    const poses=[]
    let blink=0
    for(let i=0;i<=624;i++){
      actor.update(i/40,close)
      if(i===0)poses.push(...state(bones))
      assert(state(bones).every(Number.isFinite))
      const eye=at(bones[2],0,.149,.09)
      assert(eye.y>.721&&eye.y<.874,label+' sight line')
      if(i===0&&site==='kidwelly'){
        assert(bones[5].position.y>.59,label+' greeting')
        greeting(body,label)
      }
      for(const sign of [-1,1]){
        const j=sign<0?3:6
        const elbow=at(bones[j],0,-.303,0),hand=bones[j+2]
        const wrist=at(hand,.013*sign,0,-.064)
        assert(elbow.distanceTo(at(bones[j+1],0,-.303,0))<1e-6)
        assert(wrist.distanceTo(at(bones[j+1],0,-.562,0))<1e-6)
        const angle=wrist.sub(elbow).angleTo(v(0,0,1).applyQuaternion(hand.quaternion))
        wristAngle=Math.max(wristAngle,angle)
        assert(angle<.84,label+' wrist angle')
      }
      if(face){
        const weights=face.morphTargetInfluences
        assert(weights.every(w=>w>=0&&w<=1),label+' invalid expression')
        blink=Math.max(blink,weights[face.morphTargetDictionary.Blink])
      }
      if(i%8===0)envelope(body,room,label,i===0)
      frames++
    }
    if(face)assert(blink>.91,label+' no blink')
    actor.update(0,!close)
    actor.update(0,close)
    assert.deepEqual(state(bones),poses,label+' pause or detail drift')
  }
}
assert(peak[0]<6500&&peak[1]<28000)
const mm=x=>+(x*1000).toFixed(2)
console.log({frames,fits,peak,wristDegrees:+(wristAngle*180/Math.PI).toFixed(1),headroomMm:mm(headroom),soleErrorMm:mm(soleError)})
