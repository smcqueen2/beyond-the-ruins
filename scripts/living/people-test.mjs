import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

// Exercise the exact viewer geometry and poses. As in Ogmore's outfit
// test, stub bitmap decoding only. Use a browser to inspect the shaders.
const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const bundle=require('esbuild').buildSync({
  entryPoints:[fileURLToPath(new URL('people.js',import.meta.url))],
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,occupations}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const role of ['carrier','watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+role+'.glb',og))
  urls[role]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p)
const placed=(bone,...p)=>v(...p).applyQuaternion(bone.quaternion).add(bone.position)
const matrix=body=>body.skeleton.bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
const mesh=(item,role,close)=>item.group.getObjectByName(role+(close?' · portrait':' · distance'))
let frames=0,footfalls=0,lowest=1,maxTriangles=0

for(const [i,role] of occupations.entries()){
  const added=[]
  const item=person(T,{role,seed:i+1,urls,register:m=>added.push(m)})
  const far=mesh(item,role,false)
  assert(far.visible)
  assert.equal(item.ready,undefined)
  item.update(3,true)
  // A portrait may finish when its owner has already left the foreground.
  item.update(7,false)
  assert(await item.ready)
  const body=mesh(item,role,true)
  assert.deepEqual(added,[body])
  assert(far.visible&&!body.visible)
  item.update(3,true)
  const face=body.getObjectByName('Face')
  assert(face.material.normalMap&&face.material.roughnessMap)
  for(const model of [body,far]){
    const g=model.geometry
    const {position,skinWeight,skinIndex}=g.attributes
    maxTriangles=Math.max(maxTriangles,g.index.count/3)
    assert(g.index.count%3===0&&g.index.array.every(x=>x<position.count))
    for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
    assert(skinIndex.array.every(x=>x<model.skeleton.bones.length))
    for(let j=0;j<position.count;j++)assert(Math.abs(skinWeight.getX(j)+skinWeight.getY(j)-1)<1e-6)
  }
  const first=matrix(body)
  for(let i=0;i<420;i++){
    const t=i/30
    item.update(t,true,role==='rider'?{speed:1.24,distance:1.24*t}:undefined)
    const bones=body.skeleton.bones
    assert(matrix(body).every(Number.isFinite))
    assert(face.morphTargetInfluences.every(x=>x>=0&&x<=1))
    for(const j of [3,6]){
      const elbow=placed(bones[j],0,-.303,0)
      const wrist=placed(bones[j+1],0,-.562,0)
      assert(elbow.distanceTo(placed(bones[j+1],0,-.303,0))<1e-6)
      assert(wrist.distanceTo(placed(bones[j+2],j===3?-.013:.013,0,-.064))<1e-6)
    }
    if(role==='rider'){
      for(const j of [5,8])assert(bones[j].position.distanceTo(v(j===5?-.062:.062,1.097,.34))<1e-5)
    }
    if(role==='smith'&&[1,3.5].includes(t)){
      assert(placed(bones[8],-.072,0,.326).distanceTo(v(0,.86,.76))<.005)
    }
    frames++
  }
  item.update(3,false)
  assert(!body.visible&&far.visible)
  item.update(3)
  assert.deepEqual(matrix(body),first)
  assert.equal(added.length,1)
  if(role==='smith'){
    item.update(2.25)
    assert(placed(body.skeleton.bones[8],-.072,0,.326).distanceTo(v(0,.86,.76))<.005)
  }
  if(role==='groom'){
    item.group.position.set(3,.13,-4)
    item.group.rotation.y=-1.26
    item.group.updateMatrixWorld()
    assert(item.palm(v()).distanceTo(body.skeleton.bones[5].getWorldPosition(v()))<1e-6)
  }
  const lite=person(T,{role,seed:i+1,urls,lite:true})
  lite.update(5)
  assert.equal(lite.ready,undefined)
  assert(mesh(lite,role,false).visible)
}

for(const role of ['porter','pilgrim','archer','groom','villager']){
  const actor=person(T,{role,seed:7,walking:true,urls})
  actor.update(0)
  assert(await actor.ready)
  for(const full of [true,false]){
    const model=mesh(actor,role,full)
    const scale=model.parent.scale.x
    const boots=[12,15].map((j,index)=>{
      const {skinIndex,position}=model.geometry.attributes
      const sole=[]
      for(let i=0;i<position.count;i++){
        if(skinIndex.getX(i)===j&&position.getY(i)<.014)sole.push(v().fromBufferAttribute(position,i))
      }
      assert(sole.length>=8)
      return {bone:model.skeleton.bones[j],sole,x:index?.103:-.103}
    })
    for(const length of [4.03,7.22,11.71]){
      const ground=(x,z)=>.012*x-.027*z
      let reference
      for(let i=0;i<=720;i++){
        const f=i/720,speed=Math.PI/2*Math.sin(f*Math.PI)
        const distance=length*(.5-.5*Math.cos(f*Math.PI))
        actor.update(length*f,full,{speed,distance,length,ground})
        if(i===96)reference=matrix(model)
        assert(matrix(model).every(Number.isFinite))
        for(const foot of boots){
          const {bone,sole,x}=foot
          for(const point of sole){
            const p=point.clone().applyQuaternion(bone.quaternion).add(bone.position).multiplyScalar(scale)
            lowest=Math.min(lowest,p.y-ground(p.x,p.z))
          }
          const p=placed(bone,x,.08,0).multiplyScalar(scale)
          const down=Math.abs(p.y-ground(p.x,p.z)-.082*scale)<1e-6
          if(foot.down&&down&&i>0){
            assert(Math.abs(foot.z-p.z-distance)<.0001,role+' planted foot moved')
            footfalls++
          }
          foot.down=down
          foot.z=p.z+distance
        }
        frames++
      }
      for(const sign of [-1,1])for(let i=0;i<=100;i++){
        actor.update(length+i/50,full,{distance:length,length,speed:0,ground,pivot:sign*Math.PI*i/100})
        assert(matrix(model).every(Number.isFinite))
        frames++
      }
      const f=96/720
      actor.update(length*f,full,{speed:Math.PI/2*Math.sin(f*Math.PI),length,ground,
        distance:length*(.5-.5*Math.cos(f*Math.PI))})
      assert.deepEqual(matrix(model),reference)
    }
  }
}
assert(footfalls>3000)
assert(lowest>-.006,'boot penetration in metres '+lowest)
console.log({roles:occupations.length,frames,plantedSamples:footfalls,lowest,maxTriangles})
