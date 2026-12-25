import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {household} from './src/household.js'
 export {provisions,spearhead} from './src/equipment.js'
 export {axis,plan} from './src/model.js'
 export {station,heading} from './src/watchman.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {household,station,heading,axis,plan,surfaceHeight}=mod.exports
const scene=new T.Scene(),pose=household(scene)
const [bridge,length]=axis(plan.bridge)
const [round,cloth]=scene.children
const matrix=new T.Matrix4()
function centre(batch,i){
 batch.getMatrixAt(i,matrix)
 return new T.Vector3().setFromMatrixPosition(matrix)
}
function along(p){return (p.x-bridge.x)*bridge.c-(p.z+bridge.y)*bridge.s}
function deck(p){
 const i=Math.round(along(p)*77/length)
 return 9.243+Math.min(0,i*length/77+3)*.113
}
const minLeaf=JSON.parse(readFileSync('reports/drawbridge-clearance.json')).minX
const margin=minLeaf-(along(station)+.53)
assert.ok(margin>2,'Guard envelope overlaps the lifting deck')
pose(0)
const colors=scene.children.map(m=>m.instanceColor.array.slice())
const counts=scene.children.map(m=>m.count)
const shaft=centre(cloth,cloth.count-5)
assert.ok(Math.abs(shaft.y-1.06-deck(shaft))<.001)
for(const side of [-1,1]){
 const boot=new T.Vector3(.13*side,0,.05*side).applyAxisAngle(new T.Vector3(0,1,0),heading).add(station)
 assert.ok(Math.abs(boot.y-deck(boot))<.001)
}
for(let i=0;i<=140;i++){
 const t=i/10,angle=Math.sin(t)**2
 pose(t,angle)
 const grip=centre(round,round.count-7)
 assert.ok(Math.hypot(grip.x-shaft.x,grip.z-shaft.z)<.002)
 const matrices=scene.children.map(m=>m.instanceMatrix.array.slice())
 pose(t,angle,true)
 for(const [j,m] of scene.children.entries()){
  assert.ok(m.count<counts[j]&&counts[j]<=m.instanceMatrix.count)
  assert.deepEqual(m.instanceColor.array,colors[j])
  assert.deepEqual(m.instanceMatrix.array.slice(0,m.count*16),matrices[j].slice(0,m.count*16))
 }
 if(t===5){
  const basket=centre(cloth,8)
  assert.ok(Math.abs(basket.y-.155*.97-surfaceHeight(basket.x,-basket.z))<.001)
 }
}
console.log({counts,margin,poses:141,contact:'boots, shaft, grip, basket',stableColours:true})

// Swapping a resident in the middle of a batch must not move or recolour a
// later person, the shared props or the flock. Compare all eight combinations.
const ids=['walker','carrier','shepherd']
const batchParts=[
 [14,18,4,14,18,17],
 [4,4,7,4,12,5]
]
const owners=[1,2,0,4,0,0]
function slots(mesh){
 return Array.from({length:mesh.count},(_,i)=>[
  ...mesh.instanceMatrix.array.slice(16*i,16*i+16),
  ...mesh.instanceColor.array.slice(3*i,3*i+3)
 ])
}
for(const t of [0,2,3,5,9,11,13,18,23]){
 pose(t)
 const base=[slots(round),slots(cloth)]
 for(let mask=1;mask<8;mask++){
  const seen=new Set()
  pose(t,0,false,(id,root)=>{
   const bit=1<<ids.indexOf(id)
   assert.ok(bit>0)
   if(!(mask&bit))return
   const origin=root.matrix.clone()
   assert.ok(origin.elements.every(Number.isFinite))
   return {
    body(...args){assert.ok(args.every(Number.isFinite))},
    side(sign,hip,knee,ankle,shoulder,elbow,hand){
     seen.add(id+sign)
     for(const p of [hip,knee,ankle,shoulder,elbow,hand])assert.ok(p.toArray().every(Number.isFinite))
     const point=ankle.clone().applyMatrix4(origin)
     assert.ok(point.y>=surfaceHeight(point.x,-point.z)+.075)
     if(id==='carrier'){
      const rim=new T.Vector3(...base[1][8].slice(12,15))
      const grip=hand.clone().applyMatrix4(origin)
      assert.ok(Math.abs(grip.y-rim.y-.165*.97)<.001)
      assert.ok(Math.abs(Math.hypot(grip.x-rim.x,grip.z-rim.z)-.208*.97)<.001)
     }
    }
   }
  })
  for(const [j,mesh] of [round,cloth].entries()){
   let first=0
   const expected=[]
   for(const [index,count] of batchParts[j].entries()){
    if(!(mask&owners[index]))expected.push(...base[j].slice(first,first+count))
    first+=count
   }
   assert.equal(first,base[j].length)
   assert.deepEqual(slots(mesh),expected)
  }
  assert.equal(seen.size,ids.filter((id,i)=>mask&(1<<i)).length*2)
 }
}
console.log('Resident swaps, hand targets, ground clearance, props and sheep passed')

const load=mod.exports.provisions(),tip=mod.exports.spearhead()
for(const {geometry:g} of [load,tip]){
 for(const a of Object.values(g.attributes)){
  assert.equal(a.count,g.attributes.position.count)
  assert.ok(a.array.every(Number.isFinite))
 }
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
 g.computeBoundingBox()
}
assert.equal(load.geometry.boundingBox.min.y,0)
assert.ok(Math.abs(tip.geometry.boundingBox.max.y-.222)<1e-6)
const frame=new T.Matrix4()
for(let i=0;i<840;i++){
 const t=i/60
 pose(t)
 const basket=centre(cloth,8)
 let checks=0
 pose(t,0,false,(id,root)=>id!=='carrier'?null:{
  basket:load,
  body(){frame.copy(root.matrix)},
  side(s,hip,knee,ankle,shoulder,elbow,hand){
   for(const [a,b,length] of [[shoulder,elbow,.252676],[elbow,hand,.298157],
      [hip,knee,.40],[knee,ankle,.368]]){
    assert.ok(Math.abs(a.distanceTo(b)-length)<1e-6,'Unreachable joint at '+t)
   }
   const grip=hand.clone().applyMatrix4(root.matrix)
   assert.ok(Math.abs(grip.y-basket.y-.165*.97)<.001)
   assert.ok(Math.abs(Math.hypot(grip.x-basket.x,grip.z-basket.z)-.208*.97)<.001)
   checks++
  }
 })
 assert.equal(checks,2)
 assert.ok(load.position.clone().applyMatrix4(frame).distanceTo(basket.setY(basket.y-.155*.97))<.001)
}
console.log('840 carrier poses, both grips and all limb lengths passed')

// The longer round trip lasts 25.4 seconds, including both turns.
let legs=0
const planted=new Map()
let holds=0
for(let i=0;i<1524;i++){
 const t=i/60
 pose(t,0,false,(id,root)=>id==='carrier'?null:{
  body(){},
  side(s,hip,knee,ankle,shoulder,elbow,hand,pivot){
   for(const [a,b,length] of [[shoulder,elbow,.3],[elbow,hand,.338],
      [hip,knee,.40],[knee,ankle,.375]]){
    assert.ok(Math.abs(a.distanceTo(b)-length)<1e-6,id+' unreachable at '+t)
   }
   const foot=ankle.clone().applyMatrix4(root.matrix)
   assert.ok(foot.y-surfaceHeight(foot.x,-foot.z)>=.08*root.scale.y)
   const key=id+s,prev=planted.get(key)
   if(Math.abs(pivot)>1e-6&&Math.abs(foot.y-surfaceHeight(foot.x,-foot.z)-.083*root.scale.y)<1e-7){
    if(prev){
     assert.ok(prev.distanceTo(foot)<1e-6,'Sliding foot during turn')
     holds++
    }
    planted.set(key,foot)
   }else planted.delete(key)
   legs++
  }
 })
}
assert.equal(legs,1524*4)
assert.ok(holds>250)
console.log('Both walking routes, terrain and arm and leg lengths passed')
