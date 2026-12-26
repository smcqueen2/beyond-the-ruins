// Replay the advancing exchange in ward coordinates. The cloth test also
// runs it through the actual GLB and posed leg envelopes at render cadence.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {exercise,practiceTime,practiceDuration,pressureTime,pressureHits,cycle} from './src/drill.js'
 export {receive} from './src/partner.js'
 export {surfaceHeight} from './src/land.js'
 export {hinge} from './src/joints.js'
 export {helmView} from './src/helm.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exercise,practiceTime,practiceDuration,pressureTime,pressureHits,cycle,receive,surfaceHeight,hinge,helmView}=mod.exports
const start=cycle*2,fps=240
const V=(...p)=>new T.Vector3(...p)
function both(seconds){
 const pupil=new T.Object3D(),instructor=new T.Object3D()
 const t=practiceTime(seconds),first=exercise(t,pupil,hinge)
 const tip=first.sides[1].tip.clone().applyMatrix4(pupil.matrix)
 const catchAt=first.sides[0].boss.clone().applyMatrix4(pupil.matrix)
 return [[first,pupil],[receive(t,instructor,hinge,tip,catchAt),instructor]]
}
assert.equal(pressureTime(start-.001),-1)
assert.equal(pressureTime(start),0)
assert.equal(pressureTime(practiceDuration),-1)
const prior=new Map(),stance=new Map()
const landings=[0,0],peak=[0,0],heads=[Infinity,Infinity]
let samples=0,heel=0,toe=0
for(let i=0;i<=(practiceDuration-start)*fps;i++){
 const t=i/fps,seconds=start+t
 const pair=both(seconds)
 const eye=V(),aim=V()
 helmView(seconds,eye,aim)
 assert.ok(eye.distanceTo(aim)>.9&&aim.distanceTo(pair[1][1].position)<1.64)
 const edges=[]
 for(const [index,[pose,root]] of pair.entries()){
  const world=p=>p.clone().applyMatrix4(root.matrix)
  let contacts=0
  for(const side of pose.sides){
   const {s,hip,knee,ankle,pivot,pitch=0,shoulder,elbow,wrist}=side
   const key=index+':'+s
   for(const [a,b,d] of [[hip,knee,.4],[knee,ankle,.375],
     [shoulder,elbow,Math.hypot(.071,.295,.025)],
     [elbow,wrist,s<0?Math.hypot(.018,.316,.098):Math.hypot(.06,.098,.233)]])
    assert.ok(Math.abs(a.distanceTo(b)-d)<1e-6,key+' reach at '+t)
   const shoe=world(ankle),air=shoe.y-.083-surfaceHeight(shoe.x,-shoe.z)
   assert.ok(air>=-1e-7)
   if(air<1e-9){
    const plant=stance.get(key),yaw=pivot+root.rotation.y
    if(plant){
     assert.ok(plant.shoe.distanceTo(shoe)<1e-6)
     assert.ok(Math.abs(yaw-plant.yaw)<1e-6)
    }else if(i)landings[index]++
    stance.set(key,{shoe,yaw})
    assert.ok(Math.abs(pitch)<1e-7)
    contacts++
   }else{
    stance.delete(key)
    heel=Math.max(heel,pitch)
    toe=Math.min(toe,pitch)
    assert.ok(Math.abs(pitch)*.207<air)
   }
   for(const part of ['ankle','knee','elbow','tip']){
    if(!side[part])continue
    const name=key+part,current=world(side[part]),last=prior.get(name)
    if(last){
     const speed=current.distanceTo(last)*fps
     assert.ok(speed<(part==='tip'?11:part==='elbow'?5:2),name+' speed '+speed+' at '+t)
     if(part==='tip')peak[index]=Math.max(peak[index],speed)
    }
    prior.set(name,current)
   }
  }
  assert.ok(contacts>=1)
  const [guard,blade]=pose.sides
  assert.ok(guard.normal.dot(guard.forearm)>.53)
  const grip=V(.011,.018,.055).applyQuaternion(blade.rotation).add(blade.wrist)
  assert.ok(grip.distanceTo(blade.hand)<1e-6)
  const edge=new T.Line3(world(blade.hand),world(blade.tip))
  edges.push(edge)
  const distance=point=>edge.closestPointToPoint(point,true,V()).distanceTo(point)
  assert.ok(distance(world(guard.boss))>(index?.44:.22))
  const [other,frame]=pair[1-index]
  const collar=V(0,.47,0).applyEuler(new T.Euler(other.lean-.025,other.twist,other.roll))
  const head=collar.add(V(0,1.21+other.lift,0)).applyMatrix4(frame.matrix)
  heads[index]=Math.min(heads[index],distance(head))
  const board=other.sides[0]
  const centre=board.boss.clone().applyMatrix4(frame.matrix)
  const normal=board.normal.clone().transformDirection(frame.matrix)
  const offset=edge.end.clone().sub(centre)
  const depth=offset.dot(normal)
  if(offset.addScaledVector(normal,-depth).length()<(index?.19:.372))
   assert.ok(depth>(index?.0529:.0029))
 }
 if(t>=3.3&&t<=3.84){
  // Independently intersect both edges with the transverse plane. The
  // moving contact must run down the taper without the steel crossing.
  const z=-2.944+.137*T.MathUtils.smoothstep(t,3.3,3.84)
  const contact=edges.map((line,j)=>{
   const f=(z-line.start.z)/(line.end.z-line.start.z)
   const r=f*line.distance()
   assert.ok(r>.446&&r<.5)
   const p=line.at(f,V())
   p.x+=(j?1:-1)*(.032-.014*(r-.075)/.78)
   return p
  })
  assert.ok(Math.abs(contact[0].distanceTo(contact[1])-.0012)<1e-6)
  samples++
 }
}
assert.deepEqual(landings,[10,7])
assert.ok(samples>125&&heel>.09&&toe<-.05)
assert.ok(Math.min(...heads)>.36&&Math.min(...peak)>5)
for(const {t,kind} of pressureHits){
 const time=start+t,pair=both(time)
 if(kind!=='bind'){
  const i=kind==='heater'?1:0
  const centre=pair[i][0].sides[0].boss.clone().applyMatrix4(pair[i][1].matrix)
  const tip=pair[1-i][0].sides[1].tip.clone().applyMatrix4(pair[1-i][1].matrix)
  assert.ok(Math.abs(tip.distanceTo(centre)-(i?.003:.053))<1e-6)
 }
 const replay=both(time+practiceDuration)
 for(const i of [0,1]){
  assert.ok(pair[i][1].position.distanceTo(replay[i][1].position)<1e-6)
  assert.ok(pair[i][0].sides[1].tip.distanceTo(replay[i][0].sides[1].tip)<1e-6)
 }
}
console.log('Advancing exchange at 240 Hz',{landings,heel,toe,peak,heads,samples})
