import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {kitchens} from './kitchens.mjs'
import {stir,spoonLength,gripAngle} from './cook-motion.mjs'

// Same pair of meshes and scene clock as the viewer. Decode the real
// head geometry and skip bitmap decoding, as in people-test.mjs.
const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:
    "export {person} from './people.js'; export {scenes} from './company.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,scenes}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const source of ['carrier','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+source+'.glb',og))
  urls[source]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p)
const place=(b,...p)=>v(...p).applyQuaternion(b.quaternion).add(b.position)
const axis=v(1,0,0),bowl=v(0,-spoonLength,0).applyAxisAngle(axis,-gripAngle)
const peak=[0,0],profiles=new Set(),sources=new Set()
let frames=0,grips=0,wrist=0,rim=1,steam=1,wall=1,soles=1

function inspect(body,detail,label){
  const {geometry:g}=body
  const {skinIndex:joint,position,_surface:kind}=g.attributes
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),label)
  assert(g.index.array.every(i=>i<position.count))
  peak[detail]=Math.max(peak[detail],g.index.count/3)
  const spoon=[],touch=new Set(),lower=[],hands=[]
  let cloth=0
  for(let i=0;i<position.count;i++){
    const j=joint.getX(i),surface=kind.getX(i)
    if(j===0||j===9)lower.push(i)
    if(j===4&&surface===1)cloth++
    if(j!==5&&j!==8)continue
    const p=v().fromBufferAttribute(position,i)
    if(j===5&&surface===7){spoon.push(p);continue}
    if(surface!==4)continue
    hands.push([j,p])
    if(j!==5)continue
    // Undo the angle of the handle in the palm. The grip radius
    // increases from 14 to 15 mm across the fist.
    const q=p.clone().applyAxisAngle(axis,gripAngle)
    const r=.014+(q.y+.095)*.001/.144
    if(Math.abs(q.y)<.038&&Math.abs(Math.hypot(q.x,q.z)-r)<.004){
      touch.add(Number(q.x>0)+2*Number(q.z>0))
    }
  }
  assert.equal(touch.size,4,label+' open grip')
  assert(spoon.length>200&&cloth>60,label+' missing spoon or cuff')
  assert(spoon.some(p=>p.distanceTo(bowl)<.013),label+' missing hollow')
  grips++
  return {spoon,hands,lower}
}

function clearance(body,{lower,hands},dy,label){
  body.updateMatrixWorld(true)
  const p=v()
  for(const i of lower){
    body.getVertexPosition(i,p)
    const r=Math.hypot(p.x+.16,p.z-.56)
    const y=p.y-dy
    if(y<.18)soles=Math.min(soles,r)
    if(y<.8)assert(r>(y<.18?.39:y<.4?.302:.31),label+' lower clothing or boot')
  }
  for(const [j,point] of hands){
    const b=body.skeleton.bones[j]
    p.copy(point).applyQuaternion(b.quaternion).add(b.position)
    const radius=Math.hypot(p.x+.16,p.z-.56)
    assert(radius>.29||p.y-dy>.84,label+' rim')
    assert(p.x<.32||p.z<.23||p.y-dy>.94,label+' table')
    steam=Math.min(steam,radius)
  }
}

for(const site of Object.keys(kitchens)){
  const plan=scenes(site,()=>0).find(p=>p.kind==='kitchen')
  assert.equal(plan.role,'cook')
  const seed=(plan.seed+7919)>>>0
  for(const dy of [-.04,0,.04]){
    const item=person(T,{role:'cook',seed,urls,coat:plan.colour,trim:plan.trim,cook:{site,dy}})
    item.update(0)
    assert(await item.ready)
    const compact=[]
    for(const detail of [0,1]){
      const label=[site,dy,detail].join(' ')
      const body=item.group.getObjectByName(detail?'cook · portrait':'cook · distance')
      const bones=body.skeleton.bones
      assert.equal(body.parent.scale.x,1)
      const face=body.getObjectByName('Face')
      if(face){
        sources.add(face.material.map)
        const p=face.geometry.attributes.position
        profiles.add(p.getX(100)+'/'+p.getY(200)+'/'+p.getZ(300))
      }
      const kit=inspect(body,detail,label)
      const point=v()
      const pose=()=>bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
      let first,last,held,down=0,up=0,highest=0,lowest=2
      for(let k=0;k<=420;k++){
        const t=k/30
        item.update(t,!!detail)
        assert(body.visible)
        const p=stir(t)
        const hand=bones[5],centre=bowl.clone().applyQuaternion(hand.quaternion).add(hand.position)
        assert(centre.distanceTo(v(p.x-.16,p.y+dy,p.z+.56))<1e-6,label+' shifted spoon')
        if(detail)assert(centre.distanceTo(compact[k])<1e-6,label+' detail change')
        else compact.push(centre)
        if(last)assert(last.distanceTo(centre)<.018,label+' discontinuous stir')
        last=centre
        if(!k)first=centre
        if(k===311)held=pose()
        if(face)assert(face.morphTargetInfluences.every(w=>w>=0&&w<=1),label+' expression')
        if(p.lift===0)down++
        if(p.lift===1)up++
        if(!p.lift)assert(p.y<.758-.066,label+' shallow stroke')
        // The shaft can span the rim between two vertex rings. Test
        // that intersection separately, allowing for shaft thickness.
        if(centre.y<.79+dy){
          const f=(.79+dy-centre.y)/(hand.position.y-centre.y)
          point.lerpVectors(centre,hand.position,f)
          assert(Math.hypot(point.x+.16,point.z-.56)+.016<.239,label+' shaft contact')
        }
        for(const vertex of kit.spoon){
          point.copy(vertex).applyQuaternion(hand.quaternion).add(hand.position)
          const y=point.y-dy
          assert(y>.558&&(p.lift!==1||y>.758),label+' spoon depth')
          if(y>.815)continue
          const r=Math.hypot(point.x+.16,point.z-.56)
          const radius=.184+.053*Math.min(1,(y-.558)/.13)
          wall=Math.min(wall,radius-r)
          if(y>.765)rim=Math.min(rim,.239-r)
        }
        for(const j of [5,8]){
          const joint=place(bones[j],j===5?-.013:.013,0,-.064)
          const elbow=place(bones[j-2],0,-.303,0)
          assert(joint.distanceTo(place(bones[j-1],0,-.562,0))<1e-6)
          const forward=place(bones[j],0,0,.05).sub(joint)
          wrist=Math.max(wrist,forward.angleTo(joint.clone().sub(elbow)))
        }
        highest=Math.max(highest,bones[8].position.y)
        lowest=Math.min(lowest,bones[8].position.y)
        if(k%20===0)clearance(body,kit,dy,label)
        frames++
      }
      assert(highest-lowest>.25&&down>250&&up>16)
      assert(first.distanceTo(last)<1e-6,label+' missed loop')
      item.update(311/30,!!detail)
      assert.deepEqual(pose(),held,label+' inspection replay')
    }
  }
}
assert.equal(profiles.size,Object.keys(kitchens).length)
assert(sources.size>=2&&peak[0]<7000&&peak[1]<30000)
assert(rim>.028&&wall>.01&&wrist<1&&steam>.123)
const mm=m=>+(1000*m).toFixed(1)
console.log({profiles:profiles.size,frames,grips,peak,wallMm:mm(wall),rimMm:mm(rim),
  palmRadiusMm:mm(steam),shoeRadiusMm:mm(soles),wristDegrees:+(180*wrist/Math.PI).toFixed(1)})
