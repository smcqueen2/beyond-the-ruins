import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {expression} from '../src/expression.mjs'
import {residentLook} from '../src/resident-look.mjs'

// Inspect the geometry via the same attribute mapping used in the viewer.
// Substitute a texture stub in Node where no image decoder is available.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
for(const actor of ['watchman','carrier','walker','shepherd']){
 const bytes=readFileSync('assets/'+actor+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const kinds=new Set()
 let garments=0,blends=0
 const face=scene.getObjectByName('Face')
 assert.ok(face.isMesh&&face.material.roughnessMap&&face.material.normalMap)
 const animate=expression(face,actor==='watchman'?'guard':actor,residentLook.focus)
 const get=()=>face.morphTargetInfluences.slice()
 animate(0)
 const before=get(),peaks=before.slice()
 const {Left,Right,Blink}=face.morphTargetDictionary
 let previous,holds=0,glances=0
 assert.equal(before.length,actor==='watchman'?12:8)
 if(actor==='watchman'){
  const blinks=new Set()
  for(const name of ['guard','archer','bowman','sentry','lookout','drill','partner']){
   const act=expression(face,name,residentLook.focus)
   let first=-1
   for(let i=0;i<720;i++){
    act(i/60)
    if(get()[face.morphTargetDictionary.Blink]>.9){first=i;break}
   }
   assert.ok(first>=0)
   blinks.add(first)
  }
  assert.equal(blinks.size,7)
  for(const name of ['lookout','archer','bowman','sentry']){
   const pos=face.geometry.morphAttributes.position[face.morphTargetDictionary[name]]
   assert.ok(pos.array.some(x=>Math.abs(x)>.002))
  }
 }
 for(let i=0;i<840;i++){
  animate(i/60)
  const pose=get()
  // Open-eye scans should hold a target between short, bounded shifts.
  // Exclude the animated eyelid's reset of the horizontal weights.
  if(previous&&pose[Blink]===0&&previous[Blink]===0){
   const shift=Math.abs((pose[Left]-pose[Right])-(previous[Left]-previous[Right]))
   assert.ok(shift<.16)
   if(shift<.0015)holds++
   if(shift>.016)glances++
  }
  previous=pose
  pose.forEach((x,k)=>{
   assert.ok(Number.isFinite(x)&&x>=0&&x<=1)
   peaks[k]=Math.max(peaks[k],x)
  })
 }
 assert.ok(holds>600&&glances>=3&&glances<100,actor+' gaze timing')
 for(const key of ['Blink','Left','Right','Focus','Smile']){
  const i=face.morphTargetDictionary[key]
  assert.ok(peaks[i]>(key==='Blink'?.98:.03))
  assert.ok(face.geometry.morphAttributes.position[i].array.some(v=>Math.abs(v)>.0001))
 }
 animate(0)
 assert.deepEqual(get(),before)
 if(actor==='carrier'||actor==='walker'){
  animate(actor==='walker'?19.5:6,actor==='carrier'?1:0)
  const value=name=>get()[face.morphTargetDictionary[name]]
  assert.ok(actor==='walker'?value('Smile')>.33:value('Focus')>.6&&value('Down')<.35)
 }
 scene.traverse(o=>{
  if(!o.isMesh||o.name==='Face')return
  garments++
  const {position,_surface:surface,skinWeight}=o.geometry.attributes
  assert.equal(surface.count,position.count)
  for(let i=0;i<position.count;i++){
   const kind=surface.getX(i)
   assert.ok(Number.isInteger(kind)&&kind>=0&&kind<=6)
   kinds.add(kind)
   if(skinWeight?.getY(i)>.001)blends++
  }
 })
 assert.equal(garments,actor==='watchman'?3:1)
 for(const kind of [0,2,3,4])assert.ok(kinds.has(kind))
 assert.equal(kinds.has(1),actor==='carrier'||actor==='walker')
 assert.equal(kinds.has(5)&&kinds.has(6),actor==='watchman')
 assert.ok(blends>100)
 if(actor==='watchman'){
  const rig=scene.getObjectByName('Watchman')
  for(const name of ['ArmR','ArmL','ForearmL','ForearmR','HandR'])assert.ok(rig.skeleton.getBoneByName(name))
  globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
  const source=buildSync({entryPoints:['src/panels.js'],platform:'node',bundle:true,packages:'external',write:false})
  const mod={}
  new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
  for(const name of ['drill','partner']){
   const copy={geometry:rig.geometry,morphTargetDictionary:rig.morphTargetDictionary}
   const run=mod.exports.panelMotion(copy,name)
   const {position,normal,cutPattern}=copy.geometry.attributes
   run(0)
   const initial=position.array.slice()
   let max=0,thigh=0
   for(let j=1;j<1860;j+=5){
    run(j/60)
    for(let i=0;i<position.count;i++){
     const d=Math.hypot(position.getX(i)-cutPattern.getX(i),position.getY(i)-cutPattern.getY(i),position.getZ(i)-cutPattern.getZ(i))
     if(cutPattern.getY(i)>1.01||cutPattern.getY(i)<.49)assert.equal(d,0)
     max=Math.max(max,d)
     if(Math.abs(cutPattern.getY(i)-.765)<.03)thigh=Math.max(thigh,d)
    }
    assert.ok(normal.array.every(Number.isFinite))
   }
   run(31)
   assert.deepEqual(position.array,initial)
   assert.ok(max>.02&&max<.108)
   console.log(name,'panel excursion in metres',max,'thigh',thigh)
   assert.ok(thigh>.014&&thigh<.065)
  }
  const steps=mod.exports.footfalls
  // A step in and out for each reply and two changes of line during
  // the second pass. Match boot contacts to the dust cues.
  for(const t of [9.17,11.26,14.25,16.17,20.67,22.76])
   assert.ok(steps.some(s=>s.id==='drill'&&Math.abs(s.t-t)<1/60))
  assert.equal(steps.filter(s=>s.t<11.5).length,14)
  assert.equal(steps.filter(s=>s.t<23).length,30)
  assert.equal(steps.length,47)
  assert.equal(steps.filter(s=>s.id==='partner'&&s.t<5.1).length,4)
  for(const step of steps)assert.ok(step.p.toArray().every(Number.isFinite))
  console.log('Shoe contacts',steps.map(s=>s.t))
  assert.deepEqual(Object.keys(rig.morphTargetDictionary),['LeftStep','RightStep','LeftFold','RightFold'])
 }
 if(actor==='carrier'){
  const panel=scene.getObjectByName('Garment')
  assert.deepEqual(Object.keys(panel.morphTargetDictionary),['Gather','Settle'])
 }
 console.log(actor,bytes.length,'bytes',garments,'garment draws',blends,'blended vertices')
}
