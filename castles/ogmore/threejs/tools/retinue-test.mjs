// Run from the viewer directory. No images, WebGL context or network needed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {household} from './src/household.js'
 export {openingHits} from './src/drill.js'
 export {retinue} from './src/retinue.js'
 export {standIns} from './src/stand-ins.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {household,retinue,surfaceHeight}=mod.exports
const scene=new T.Scene(),legacy=household(scene),pose=retinue(scene,legacy)
const mesh=scene.children.find(o=>o.isSkinnedMesh),g=mesh.geometry
assert.equal(mesh.userData.option,'household')
assert.equal(mesh.name,'Household')
assert.equal(pose.layer,legacy.layer)
assert.ok(mesh.castShadow&&mesh.receiveShadow&&!mesh.frustumCulled)
const {position,skinWeight,skinIndex}=g.attributes
const soles=new Map()
for(let i=0;i<position.count;i++){
 const j=skinIndex.getX(i)
 const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)
 assert.ok(Math.abs(sum-1)<1e-6)
 // Bottom perimeter of each boot, in its own ankle space.
 if(Math.abs(position.getY(i)+.08)<1e-6){
  if(!soles.has(j))soles.set(j,[])
  soles.get(j).push(new T.Vector3().fromBufferAttribute(position,i))
 }
}
assert.equal(soles.size,18)
const point=new T.Vector3(),actor=new Map()
let current,worst=0
const visit=id=>{current=id}
const stamp=(root,ankle,pivot,floor)=>{
 actor.get(current).push({target:ankle.clone().applyMatrix4(root.matrix),floor})
}
const ids=['guard','lookout','archer','bowman','sentry','drill','partner','walker','shepherd']
for(let i=0;i<=25.4*60;i++){
 for(const id of ids)actor.set(id,[])
 pose(i/60,Math.sin(i/100)**2,visit,visit,null,stamp)
 const steps=Array.from(actor.values()).flat()
 for(const [j,vertices] of soles){
  const m=mesh.skeleton.bones[j].matrixWorld
  point.setFromMatrixPosition(m)
  const foot=steps.find(s=>point.distanceToSquared(s.target)<1e-10)
  assert.ok(foot&&!('height' in foot))
  foot.height=Infinity
  for(const base of vertices){
   point.copy(base).applyMatrix4(m)
   const floor=foot.floor??surfaceHeight(point.x,-point.z)
   foot.height=Math.min(foot.height,point.y-floor)
  }
 }
 for(const [id,feet] of actor){
  assert.equal(feet.length,2)
  const gap=Math.abs(Math.min(feet[0].height,feet[1].height))
  assert.ok(gap<.005,id+' at frame '+i)
  worst=Math.max(worst,gap)
 }
}
const all=g.index.array.slice(),loaded={drape(){},body(){},side(){}}
const counts=[]
for(let mask=0;mask<2**ids.length;mask++){
 const choose=id=>ids.includes(id)&&(mask&(1<<ids.indexOf(id)))&&loaded
 pose(.8,0,choose,choose)
 counts.push(g.drawRange.count)
}
assert.equal(counts[0],all.length)
assert.equal(counts.at(-1),0)
for(let mask=0;mask<counts.length;mask++)
 assert.equal(counts[mask]+counts.at(-mask-1),all.length)
pose(0)
assert.deepEqual(g.index.array,all)
console.log('Stand-ins, all load combinations and planted boots passed. Maximum gap',worst)

// Check the actual low-detail edges in the same crossing plane as the
// hand solve. Correct grips alone can still leave daylight between blades.
{
 const origins=new Map()
 function pair(id,root){
  if(id!=='drill'&&id!=='partner')return loaded
  origins.set(id,root.position.z)
 }
 pose(0,0,pair,pair)
 // Only the two swords extend above 80 cm in their hand's local frame.
 const hands=new Set(),segments=[]
 for(let i=0;i<g.drawRange.count;i++){
  const j=g.index.getX(i)
  if(position.getY(j)>.8)hands.add(skinIndex.getX(j))
 }
 assert.equal(hands.size,2)
 for(let i=0;i<g.drawRange.count;i+=3)for(let k=0;k<3;k++){
  const a=g.index.getX(i+k),b=g.index.getX(i+(k+1)%3)
  const joint=skinIndex.getX(a)
  if(!hands.has(joint)||position.getY(a)>=position.getY(b)||position.getY(b)<.45)continue
  segments.push({joint,a:new T.Vector3().fromBufferAttribute(position,a),b:new T.Vector3().fromBufferAttribute(position,b)})
 }
 let samples=0
 for(const hit of mod.exports.openingHits.filter(h=>h.kind==='bind')){
  for(let i=Math.ceil(hit.t*120);i<=hit.end*120;i++){
   pose(i/120,0,pair,pair)
   const z=(origins.get('drill')+origins.get('partner'))/2
   const cuts=new Map()
   for(const {joint,a,b} of segments){
    const m=mesh.skeleton.bones[joint].matrixWorld
    const p=a.clone().applyMatrix4(m),q=b.clone().applyMatrix4(m)
    const f=(z-p.z)/(q.z-p.z)
    if(f<0||f>1)continue
    if(!cuts.has(joint))cuts.set(joint,[])
    cuts.get(joint).push(p.lerp(q,f))
   }
   assert.equal(cuts.size,2)
   for(const section of cuts.values())section.sort((a,b)=>a.x-b.x)
   const [low,high]=[...cuts.values()].sort((a,b)=>a[0].x-b[0].x)
   const delta=high[0].sub(low.at(-1))
   assert.ok(Math.abs(delta.x-.0012)<.0001&&Math.abs(delta.y)<.0001,
    'Lightweight edges misaligned at '+i/120+' s')
   samples++
  }
 }
 assert.ok(samples>=115)
 console.log('Lightweight blade crossings at 120 Hz',samples)
}

// The other wards share a skinned draw across independently translated
// companies. Check one complete delivery on a slight slope, including
// the handoff to the full model and the cast disappearing during rebuild.
const {standIns}=mod.exports
const ward=new T.Scene(),stage=new T.Group(),origin=new T.Vector3(24,3,-8)
const ground=(x,y)=>.003*x-.006*y
const {perform}=household(stage,[],ground)
const cast=standIns(ward,['walker','carrier'])
const low=cast.replace(null,origin),plan={delivery:true}
const {geometry,skeleton}=cast.mesh
const fruit=skeleton.bones.at(-1),wicker=skeleton.bones.at(-2)
let count,high=0
for(let i=0;i<=420;i++){
 cast.begin()
 let contact
 perform(i/30,plan,low,(frame,point,yaw,floor,basket)=>{
  if(basket)contact=point.clone().applyMatrix4(frame.matrix)
 })
 cast.finish()
 assert.ok(contact)
 const actual=point.setFromMatrixPosition(wicker.matrixWorld).sub(origin)
 assert.ok(actual.distanceTo(contact)<1e-6)
 if(i>=135&&i<=222)assert.ok(Math.abs(actual.y-ground(actual.x,-actual.z))<.001)
 const apple=new T.Vector3().setFromMatrixPosition(fruit.matrixWorld).sub(origin)
 high=Math.max(high,apple.y-actual.y)
 assert.ok(skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
 count??=geometry.drawRange.count
 assert.equal(geometry.drawRange.count,count)
}
assert.ok(high>.64&&count>0)
cast.begin()
perform(0,plan,cast.replace(()=>loaded,origin))
cast.finish()
assert.equal(geometry.drawRange.count,0)
cast.begin()
perform(0,plan,low)
cast.finish()
assert.equal(geometry.drawRange.count,count)
cast.begin()
cast.finish()
assert.equal(geometry.drawRange.count,0)
console.log('Translated carrier, basket, lifted apple and replacement passed.')
