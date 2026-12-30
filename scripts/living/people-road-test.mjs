// Exercise each roadside cast through the same update path as its viewer.
// Use the local portraits, with no browser, network or texture decode.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {cast} from './cast.mjs'
import {arrivalBeat} from './passenger-motion.mjs'
import {coachAxles} from './wagon-seat.mjs'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const source=await readFile(new URL('./company.js',import.meta.url),'utf8')
const built=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:source+`
    export {company}
    export {parties} from './stud-loads.js'
  `},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {company,scenes,parties}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['walker','watchman','shepherd','carrier']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const {abs,max,min,hypot,round}=Math
const v=()=>new T.Vector3(),mm=x=>round(x*10000)/10,degrees=x=>round(x*1800/Math.PI)/10
const p=v(),q=v(),r=v(),s=v(),inverse=new T.Matrix4()
const peaks={portrait:0,distance:0}
let carters=0,hosts=0,frames=0,angles=0,wrist=0,step=0,miss=0
let wheel=1,cuff=1,rail=0,bow=1,shaft=1

function bearing(head,target){
  p.set(0,.113,.078).applyMatrix4(head.matrixWorld)
  q.set(0,.113,.078).applyMatrix4(target.matrixWorld)
  return r.set(0,0,1).transformDirection(head.matrixWorld).angleTo(q.sub(p))
}

function speech(head){
  const face=head.getObjectByName('Face')
  return face.morphTargetInfluences[face.morphTargetDictionary.Speak]
}

// Transform skinned vertices into the pitched chassis. The contact at
// Kidwelly is intentional. All sleeves and props must clear the timber.
function clearances(body,id,frame){
  const posts=parties[id]?.[4],spacing=posts?2.681/posts:0
  const {skinIndex}=body.geometry.attributes
  const arms=[],feet=[]
  for(let i=0;i<skinIndex.count;i++){
    const b=skinIndex.getX(i)
    if(b>=3&&b<=8||b===10)arms.push(i)
    if(posts&&(b===0||b===9))feet.push(i)
  }
  assert(arms.length>100,id+' arms')
  return ()=>{
    inverse.copy(frame.matrixWorld).invert().multiply(body.matrixWorld)
    let contact=1
    for(const i of arms){
      const {x,y,z}=body.getVertexPosition(i,p).applyMatrix4(inverse)
      if(posts){
        const gap=max(x-.65,y-1.379)
        if(id==='kidwelly'&&skinIndex.getX(i)===5)contact=min(contact,gap)
        else cuff=min(cuff,gap)
        const distance=abs((z+1.588)/spacing-round((z+1.588)/spacing))*spacing
        bow=min(bow,max(abs(x-.663)-.033,distance-.031))
      }else{
        const height=.75155+.334*(z+1.588)/2.008
        shaft=min(shaft,max(abs(x-.438)-.036,abs(y-height)-.046,z-.42,-z-1.588))
      }
    }
    if(id==='kidwelly')rail=max(rail,abs(contact))
    for(const i of feet){
      const {x,y,z}=body.getVertexPosition(i,p).applyMatrix4(inverse)
      for(const [at,radius] of coachAxles){
        const radial=hypot(y-radius,z-at)
        wheel=min(wheel,max(x-.88,radial-radius-.008),max(x-.985,radial-.115))
      }
    }
    assert(rail<.002&&cuff>.005&&bow>.01&&wheel>.025&&shaft>.025,
      id+' vehicle fit '+[rail,cuff,bow,wheel,shaft])
  }
}

for(const id of Object.keys(cast)){
  const plan=scenes(id,(x,z)=>.012*x-.009*z).find(p=>p.carriage)
  if(!plan)continue
  const welcome=plan.kind==='carriage'
  if(welcome)hosts++
  else carters++
  for(const lite of [true,false]){
    const group=new T.Group(),lod=lite?'distance':'portrait',label=id+' '+lod
    let count=0
    const ready=Promise.withResolvers()
    const register=()=>{if(++count===(welcome?2:1))ready.resolve()}
    const run=company(T,group,plan,{lite,urls,register})
    const pose=t=>{run(t,!lite);group.updateMatrixWorld(true)}
    pose(0)
    if(!lite)await ready.promise
    pose(0)
    const body=group.getObjectByName(plan.role+' · '+lod),bones=body.skeleton.bones
    const guest=group.getObjectByName('passenger · '+lod)?.skeleton.bones
    assert.equal(!!guest,welcome,label+' passenger')
    assert.equal(bones.length,id==='coity'?17:11,label+' roots, hands and load')
    peaks[lod]=max(peaks[lod],body.geometry.index.count/3)
    const check=clearances(body,id,group.getObjectByName('Frame'))
    const keeper=group.getObjectByName('Shaft keeper')
    const all=guest?bones.concat(guest):bones
    const start=all.map(b=>b.matrixWorld.clone()),prev=[v(),v()]
    let hostSpoke=0,guestSpoke=0,bestHeading=1
    for(let j=0;j<=320;j++){
      const time=j/20
      pose(time)
      frames++
      if(j%8===0)check()
      for(const [side,i] of [[0,3],[1,6]]){
        const hand=bones[i+2]
        hand.getWorldPosition(p)
        if(j)step=max(step,p.distanceTo(prev[side]))
        prev[side].copy(p)
        const end=p.set(0,-.562,0).applyMatrix4(bones[i+1].matrixWorld)
        const base=q.set(side?.013:-.013,0,-.064).applyMatrix4(hand.matrixWorld)
        assert(base.distanceTo(end)<1e-6,label+' wrist join')
        const elbow=r.set(0,-.303,0).applyMatrix4(bones[i].matrixWorld)
        const tip=s.set(0,0,.025).applyMatrix4(hand.matrixWorld)
        wrist=max(wrist,tip.sub(end).angleTo(end.sub(elbow)))
      }
      assert(wrist<1.13&&step<.09,label+' hand motion '+[degrees(wrist),step])
      if(id==='skenfrith'){
        miss=max(miss,prev[0].distanceTo(keeper.getWorldPosition(q)))
        assert(miss<1e-6,label+' keeper')
      }
      if(!guest)continue
      const beat=arrivalBeat(id,time)
      if(beat>=10&&beat<=11.8){
        const error=max(bearing(bones[2],guest[2]),bearing(guest[2],bones[2]))
        bestHeading=min(bestHeading,error)
        angles=max(angles,error)
        assert(degrees(error)<14,label+' distracted by '+degrees(error)+' degrees')
      }
      if(!lite){
        const a=speech(guest[2]),b=speech(bones[2])
        assert(a*b===0,label+' simultaneous speech')
        if(a>0){assert(beat>9.08&&beat<10.28,label+' greeting');guestSpoke++}
        if(b>0){assert(beat>10.34&&beat<11.82,label+' answer');hostSpoke++}
      }
    }
    if(welcome){
      assert(degrees(bestHeading)<6,label+' missed exchange')
      if(!lite)assert(guestSpoke>=20&&hostSpoke>=25,label+' omitted reply')
    }
    pose(0)
    all.forEach((b,i)=>assert(b.matrixWorld.equals(start[i]),label+' replay '+i))
  }
}
assert(carters===7&&hosts===5&&peaks.distance<=6000&&peaks.portrait<=26000)
console.log({carters,hosts,frames,peaks,wristDegrees:degrees(wrist),maxHandStepMm:mm(step),
  mutualHeadingDegrees:degrees(angles),keeperGapMm:mm(miss),railGapMm:mm(rail),
  cuffMm:mm(cuff),shaftMm:mm(shaft),wheelMm:mm(wheel),bowMm:mm(bow)})
