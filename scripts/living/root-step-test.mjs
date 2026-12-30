// Follow Coity's actual cart rig through the offer, including the rim
// of each sole and both palm sockets on the moving onion plait.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {rootVisit} from './root-visit.mjs'
import {rootPeriod} from './errands.mjs'

const here=new URL('.',import.meta.url),og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const source=await readFile(new URL('company.js',here),'utf8')
const soil=await readFile(new URL('../../castles/coity/threejs/assets/ground.bin',here))
const lib={},bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:source+
    "\nexport {company}; export {surfaceHeight} from '../../castles/coity/threejs/src/ground.js'"},
  define:{GROUND:JSON.stringify(soil.toString('base64'))},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {company,scenes,surfaceHeight}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}

const v=()=>new T.Vector3(),a=v(),b=v(),c=v()
const {min,max}=Math
let frames=0,grip=0,wrist=0,slide=0,sink=0,high=0,steps=0,reply=0
for(const lite of [true,false])for(const height of [surfaceHeight,lite?()=>0:(x,n)=>.025*x-.017*n]){
  const plan=scenes('coity',height).find(p=>p.kind==='cart')
  const [x,n,h]=plan.at(0,0,0)
  const group=new T.Group(),ready=Promise.withResolvers()
  group.position.set(x,h,-n)
  group.rotation.y=plan.angle
  const run=company(T,group,plan,{urls,lite,register:ready.resolve})
  function pose(t){
    const visit=rootVisit(t)
    run(t,!lite,visit)
    group.updateMatrixWorld(true)
    return visit
  }
  pose(0)
  if(!lite)await ready.promise
  pose(0)
  const body=group.getObjectByName(plan.role+' · '+(lite?'distance':'portrait'))
  const bones=body.skeleton.bones
  assert.equal(bones.length,17)
  const capture=()=>bones.flatMap(b=>b.matrixWorld.elements)
  const start=capture()
  const {position,skinIndex}=body.geometry.attributes
  const shoes=[13,16].map(boot=>{
    const rim=[]
    for(let j=0;j<position.count;j++){
      if(skinIndex.getX(j)===boot&&position.getY(j)<.016)rim.push(j)
    }
    assert(rim.length>=5)
    return {rim,planted:null,count:0}
  })
  let highest=-Infinity,lowest=Infinity
  const pitch=[]
  for(let i=-80;i<=80;i++){
    const t=i/25,visit=pose(t<0?rootPeriod+t:t)
    frames++
    // The head comes up from the comparison before dipping in reply.
    if(i===16||i===24||i===32){
      pitch.push(Math.asin(-a.set(0,0,1).transformDirection(bones[2].matrixWorld).y))
    }
    for(const [index,u,y] of [[5,-.03,.267],[8,.046,-.017]]){
      const hand=bones[index],lower=bones[index-1]
      a.set(u,y,0).applyMatrix4(bones[10].matrixWorld)
      grip=max(grip,a.distanceTo(hand.getWorldPosition(b)))
      a.set(0,-.562,0).applyMatrix4(lower.matrixWorld)
      b.set(0,-.303,0).applyMatrix4(lower.matrixWorld)
      c.set(0,0,.025).applyMatrix4(hand.matrixWorld)
      wrist=max(wrist,c.sub(a).angleTo(a.sub(b)))
    }
    let supported=false
    for(const shoe of shoes){
      let gap=1
      for(const j of shoe.rim){
        body.getVertexPosition(j,a).applyMatrix4(body.matrixWorld)
        gap=min(gap,a.y-height(a.x,-a.z))
      }
      high=max(high,gap)
      sink=min(sink,gap)
      if(gap>.0001){
        shoe.planted=null
        continue
      }
      supported=true
      if(!shoe.planted){
        shoe.count++
        shoe.planted=shoe.rim.map(j=>body.getVertexPosition(j,v()).applyMatrix4(body.matrixWorld))
      }
      shoe.rim.forEach((j,k)=>{
        body.getVertexPosition(j,a).applyMatrix4(body.matrixWorld)
        const p=shoe.planted[k]
        slide=max(slide,Math.hypot(a.x-p.x,a.z-p.z))
      })
    }
    assert(supported,'both boots lifted')
    if(!lite){
      const face=bones[2].getObjectByName('Face')
      if(face.morphTargetInfluences[face.morphTargetDictionary.Speak]>0){
        assert(t>.52&&t<1.4,'carter interrupted porter')
        reply++
      }
    }
    if(visit.inspect>.98){
      const y=bones[10].getWorldPosition(a).y
      highest=max(highest,y)
      lowest=min(lowest,y)
    }
  }
  for(const shoe of shoes){
    assert.equal(shoe.count,3,'each boot steps out and back')
    steps+=shoe.count-1
  }
  assert(highest-lowest>.025,'missing weighing motion')
  assert(pitch[1]-max(pitch[0],pitch[2])>.08,'missing nod')
  pose(0)
  assert.deepEqual(capture(),start,'seek changed stance')
}
assert(grip<1e-6,'lost grip '+grip)
assert(wrist<1.13,'wrist angle '+wrist)
assert(sink>-.003&&high>.03&&slide<1e-6,'sole contact '+[sink,high,slide])
assert(reply>=7,'missing reply')
const mm=x=>+(1000*x).toFixed(3)
console.log({frames,steps,reply,gripMm:mm(grip),wristDegrees:Math.round(wrist*180/Math.PI),
  sinkMm:mm(sink),clearanceMm:mm(high),slideMm:mm(slide)})
