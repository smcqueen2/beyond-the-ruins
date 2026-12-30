// Node 24, from castles/ogmore/threejs: node tools/fit-grip.mjs
// Compare work/grip-controls.json with src/grip-controls.json. After accepting
// a fit, run tools/pressure-flow-test.mjs, tools/elbow-test.mjs and the viewer.
// The fit is an artistic aid. It trades pommel clearance against wrist angles
// and arm acceleration. It cannot prove the absence of mesh intersections.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {unfitted,openingHits,pressureHits,practiceDuration,cycle} from './src/drill.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {unfitted,openingHits,pressureHits,practiceDuration,cycle,hinge}=mod.exports

const fps=32,rate=8
const controls=practiceDuration*rate+1
const V=(...p)=>new T.Vector3(...p)
const up=V(0,1,0)
const arm=Math.hypot(.071,.295,.025),forearm=Math.hypot(.06,.098,.233)
const square=x=>x*x
// Freeze grip roll during blade binds. The last slide ends at 3.84 s
// into the closing exchange, as authored in pressure.js.
const binds=openingHits.filter(hit=>hit.kind==='bind')
binds.push({t:2*cycle+pressureHits.find(hit=>hit.kind==='bind').t,end:2*cycle+3.84})
const nearBind=(t,pad)=>binds.some(hit=>t+pad>hit.t&&t-pad<hit.end)

// The pommel can pass either side of the arm. Prefer a consistent outward
// elbow on these cutting arcs so recovery does not switch sides mid-stroke.
const outward=[
 [[.95,2.25],[4.96,6.67],[16.45,17.38],[18.79,19.95]],
 [[2.1,3.238],[6.99,8.22],[11.92,13.16],[15.5,16.8],[24.05,25.34]]
]

function sample(blue){
 const root=new T.Object3D()
 return Array.from({length:practiceDuration*fps},(_,frame)=>{
  const t=frame/fps
  const side=unfitted(t,root,hinge,blue).sides[1]
  const knot=Math.floor(t*rate),f=t*rate-knot,m=1-f
  const basis=[m**3/6,(4-6*f*f+3*f**3)/6,(1+3*f+3*f*f-3*f**3)/6,f**3/6]
  return {t,side,world:root.matrix.clone(),knot,basis,
   outward:outward[blue?0:1].some(([a,b])=>t>=a&&t<=b),
   elbow:V(),wrist:V(),gradElbow:V(),gradWrist:V(),
   elbowSwivel:V(),elbowRoll:V(),wristRoll:V(),gradSwivel:0,gradRoll:0}
 })
}

// Try a swivel and roll in radians. Keep the hand fixed and transport
// the old elbow plane onto the new shoulder-to-wrist line. Unlike the
// viewer, score excessive reach here so the next iteration can correct it.
const trial={elbow:V(),wrist:V(),rotation:new T.Quaternion(),forearm:V(),temp:V()}
function poseCost(row,swivel,roll,penalty){
 const {side}=row
 const {shoulder,hand}=side
 const {elbow,wrist,rotation,forearm:lower,temp}=trial
 elbow.copy(side.elbow)
 wrist.copy(side.wrist)
 rotation.copy(side.rotation)
 lower.copy(side.forearm)
 if(swivel||roll){
  const old=wrist.clone().sub(shoulder).normalize()
  const pole=elbow.clone().sub(shoulder)
  pole.addScaledVector(old,-pole.dot(old)).normalize()
  rotation.multiply(new T.Quaternion().setFromAxisAngle(up,roll))
  wrist.copy(hand).sub(V(.011,.018,.055).applyQuaternion(rotation))
  const line=wrist.clone().sub(shoulder).normalize()
  pole.applyQuaternion(new T.Quaternion().setFromUnitVectors(old,line))
  pole.applyAxisAngle(line,swivel)
  elbow.copy(hinge(shoulder,wrist,arm,forearm,pole))
  lower.subVectors(wrist,elbow).normalize()
 }
 const {min,max,abs}=Math
 const palm=temp.set(0,0,1).applyQuaternion(rotation).dot(lower)
 // Pommel centre is 129 mm below the hilt centre. Its wrist-relative
 // vector has fixed length. Penalising its projection on the arm avoids
 // the unstable distance derivative when it crosses the sleeve axis.
 const axial=temp.set(.011,-.111,.055).applyQuaternion(rotation).dot(lower)
 const reach=wrist.distanceTo(shoulder)
 // These are tuning weights. Preserve the authored angles where clear,
 // keep the elbow outside the ribs and discourage extreme joint angles.
 return (row.outward?420*square(min(swivel,0))+120*square(min(roll+.85,0)):0)
  +1.3*swivel*swivel+.65*roll*roll+24*square(min(palm-.24,0))
  +190*square(min(elbow.x-.165,0))+250*square(max(0,elbow.y-shoulder.y-.152))
  +1200*square(max(0,abs(swivel)-1.57))+200*square(max(0,abs(roll)-1.92))
  +penalty*(1.45e5*square(min(axial+.081,0))+5e5*square(max(reach-.554,0))+1500*square(min(palm-.025,0)))
}

// Start with a discrete path through a 17 by 17 grid of joint angles.
// The transition cost separates by axis. Two one-dimensional passes find
// the cheapest predecessor without searching every pair of states.
function seed(rows,live){
 const width=17,mid=8,size=width*width,neutral=mid*width+mid
 const angle=index=>(index-mid)*.22
 const costs=Array.from({length:2*width},(_,index)=>{
  const d=index-width
  return 1.7*d*d+11*square(Math.max(0,Math.abs(d)-2))
 })
 const partial=new Float64Array(size),previous=new Int32Array(size)
 let best=new Float64Array(size),next=new Float64Array(size)
 best.fill(1e9)
 best[neutral]=0
 const path=[]
 for(const row of rows){
  const trace=new Int32Array(size)
  for(let a=0;a<width;a++)for(let b=0;b<width;b++){
   const i=a*width+b
   let low=Infinity,index=-1
   for(let h=0;h<width;h++){
    const j=h*width+b
    const cost=best[j]+costs[h-a+width]
    if(cost<low){low=cost;index=j}
   }
   partial[i]=low
   previous[i]=index
  }
  const canRoll=!nearBind(row.t,1/rate)
  for(let a=0;a<width;a++)for(let b=0;b<width;b++){
   const i=a*width+b
   if(!canRoll&&b!==mid){next[i]=1e12;continue}
   let low=Infinity,index=-1
   for(let h=0;h<width;h++){
    const j=a*width+h
    const cost=partial[j]+costs[h-b+width]
    if(cost<low){low=cost;index=previous[j]}
   }
   trace[i]=index
   next[i]=low+poseCost(row,angle(a),angle(b),1.35)
  }
  path.push(trace)
  const old=best
  best=next
  next=old
 }
 const initial=new Float64Array(live.length)
 let state=neutral
 for(let frame=rows.length-1;frame>=0;frame--){
  if(frame%(fps/rate)===0){
   const i=2*frame*rate/fps
   initial[i]=live[i]*angle(Math.floor(state/width))
   initial[i+1]=live[i+1]*angle(state%width)
  }
  state=path[frame][state]
 }
 return initial
}

// Differentiate the small local pose solve by finite differences. Accumulate
// the gradients of world-space accelerations across the loop, then project
// the result back onto each of the four supporting spline controls.
function evaluate(rows,live,penalty,x,gradient){
 gradient.fill(0)
 let sum=0
 const delta=1e-5
 for(const row of rows){
  const {knot,basis,world}=row
  let swivel=0,roll=0
  for(let k=0;k<4;k++){
   const i=2*(knot+k-1)
   if(i<0||i>=x.length)continue
   swivel+=x[i]*basis[k]
   roll+=x[i+1]*basis[k]
  }
  const cost=poseCost(row,swivel,roll,penalty)
  sum+=cost
  row.elbow.copy(trial.elbow).applyMatrix4(world)
  row.wrist.copy(trial.wrist).applyMatrix4(world)
  row.gradElbow.set(0,0,0)
  row.gradWrist.set(0,0,0)
  row.gradSwivel=(poseCost(row,swivel+delta,roll,penalty)-cost)/delta
  row.elbowSwivel.copy(trial.elbow).applyMatrix4(world).sub(row.elbow).multiplyScalar(1/delta)
  row.gradRoll=(poseCost(row,swivel,roll+delta,penalty)-cost)/delta
  row.elbowRoll.copy(trial.elbow).applyMatrix4(world).sub(row.elbow).multiplyScalar(1/delta)
  row.wristRoll.copy(trial.wrist).applyMatrix4(world).sub(row.wrist).multiplyScalar(1/delta)
 }
 const acc=V(),n=rows.length
 for(const [point,grad,weight] of [['elbow','gradElbow',.0016],['wrist','gradWrist',.001]]){
  for(let i=0;i<n;i++){
   const p=rows[(i+n-1)%n],q=rows[i],r=rows[(i+1)%n]
   acc.copy(p[point]).add(r[point]).addScaledVector(q[point],-2).multiplyScalar(fps*fps)
   const v=acc.length(),over=Math.max(0,v-35)
   sum+=weight*v*v+.24*over*over
   acc.multiplyScalar(2*(weight+.24*over/Math.max(.01,v))*fps*fps)
   p[grad].add(acc)
   q[grad].addScaledVector(acc,-2)
   r[grad].add(acc)
  }
 }
 for(const row of rows){
  const {knot,basis,gradElbow,gradWrist}=row
  const a=row.gradSwivel+gradElbow.dot(row.elbowSwivel)
  const b=row.gradRoll+gradElbow.dot(row.elbowRoll)+gradWrist.dot(row.wristRoll)
  for(let k=0;k<4;k++){
   const i=2*(knot+k-1)
   if(i<0||i>=x.length)continue
   gradient[i]+=a*basis[k]
   gradient[i+1]+=b*basis[k]
  }
 }
 // Penalise fast changes and reversals in each control channel.
 for(let i=2;i<x.length-2;i++){
  const speed=x[i]-x[i-2],curve=x[i-2]+x[i+2]-2*x[i]
  sum+=19*curve*curve+8*speed*speed
  gradient[i-2]+=2*(19*curve-8*speed)
  gradient[i+2]+=2*19*curve
  gradient[i]+=2*(8*speed-2*19*curve)
 }
 for(let i=0;i<x.length;i++)gradient[i]*=live[i]
 return sum
}

function dot(a,b){
 let total=0
 for(let i=0;i<a.length;i++)total+=a[i]*b[i]
 return total
}
function add(a,b,weight){
 for(let i=0;i<a.length;i++)a[i]+=weight*b[i]
 return a
}

// Limited-memory BFGS. Use a fixed history, a backtracking line search
// and a fixed iteration budget for reproducible offline authoring.
function refine(rows,live,penalty,x){
 const history=[]
 let gradient=new Float64Array(x.length)
 let cost=evaluate(rows,live,penalty,x,gradient)
 for(let iteration=0;iteration<75;iteration++){
  const direction=gradient.slice()
  for(let i=history.length-1;i>=0;i--){
   const h=history[i]
   h.alpha=dot(h.s,direction)/h.sy
   add(direction,h.y,-h.alpha)
  }
  const last=history.at(-1)
  const scale=last?last.sy/dot(last.y,last.y):.002
  for(let i=0;i<direction.length;i++)direction[i]*=scale
  for(const h of history)add(direction,h.s,h.alpha-dot(h.y,direction)/h.sy)
  const descent=dot(direction,gradient),nextGradient=new Float64Array(x.length)
  let step=1,next,nextCost
  for(let i=0;i<18;i++){
   next=add(x.slice(),direction,-step)
   nextCost=evaluate(rows,live,penalty,next,nextGradient)
   if(nextCost<=cost-.0001*step*descent)break
   step*=.45
  }
  if(!Number.isFinite(nextCost))throw Error('Non-finite grip fit')
  if(cost-nextCost<1e-7)break
  const s=add(next.slice(),x,-1),y=add(nextGradient.slice(),gradient,-1)
  const sy=dot(s,y)
  if(sy>1e-12){
   history.push({s,y,sy})
   if(history.length>14)history.shift()
  }
  x=next
  gradient=nextGradient
  cost=nextCost
 }
 return x
}

// Clamp the two end controls at each seam. Each cubic basis extends
// two controls in either direction, including through a sliding bind.
const live=new Float64Array(2*controls)
for(let i=2;i<controls-2;i++){
 live[i*2]=1
 live[i*2+1]=+!nearBind(i/rate,2/rate)
}
const tables=[]
for(const blue of [true,false]){
 const rows=sample(blue)
 let x=seed(rows,live)
 for(const penalty of [.22,1.5,3])x=refine(rows,live,penalty,x)
 if(!blue){
  // The instructor turns the knuckles over just before the overhead cut.
  // Spread that roll across adjacent keys. Otherwise the descending hilt
  // can lift the wrist for a fraction of a frame at the 32 Hz fit rate.
  // Keep the swivel and all hand positions intact. Check again at 240 Hz.
  const turn=Math.round((2*cycle+pressureHits[0].t-.24)*rate)
  const original=x.slice()
  for(let i=turn-1;i<=turn+1;i++){
   const j=2*i+1
   x[j]=.1*(original[j-4]+original[j+4])+.25*(original[j-2]+original[j+2])+.3*original[j]
  }
 }
 // Round the offline angles to tenths of a milliradian before packing.
 tables.push(Array.from(x,v=>Math.round(Math.round(v*10000)/10000*1000)))
 console.log(blue?'Pupil':'Instructor',controls,'control pairs')
}
mkdirSync('work',{recursive:true})
// Match the source layout so each full second can be reviewed in a diff.
const blocks=tables.map(table=>{
 const lines=[]
 for(let i=0;i<table.length;i+=2*rate)lines.push('  '+table.slice(i,i+2*rate).join(','))
 return ' [\n'+lines.join(',\n')+'\n ]'
})
writeFileSync('work/grip-controls.json','[\n'+blocks.join(',\n')+'\n]\n')
console.log('Wrote work/grip-controls.json')
