// Authoring only. CMU 02_09, mirrored into the watchman's bind convention.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js'

const data=readFileSync('work/02_09.bvh')
if(createHash('sha256').update(data).digest('hex')!=='a3a4b23537931c50b6a0f4fb7f15382fe15d4cf5e4520a8dc2e6020e9eb5d009')throw Error('Wrong swordplay take')
const {skeleton,clip}=new BVHLoader().parse(data.toString())
const mixer=new T.AnimationMixer(skeleton.bones[0])
mixer.clipAction(clip).play()
const point=name=>{
 const v=skeleton.getBoneByName(name).getWorldPosition(new T.Vector3())
 v.x=-v.x
 return v
}
const delta=(a,b)=>point(a).sub(point(b))
const heading=v=>Math.atan2(-v.z,v.x)
const frames=[]
// Six source samples per output key. Keep the accelerated changes of
// direction in the cuts. Store no hierarchy, skin or raw capture.
for(let i=90;i<=966;i+=6){
 mixer.setTime(i/120)
 const hip=point('Hips'),neck=delta('Neck','Hips')
 const across=delta('RightArm','LeftArm')
 const frame=[(hip.x+5)*.047,(hip.y-17.6)*.045,(hip.z-2)*.047,
  heading(delta('RightUpLeg','LeftUpLeg')),heading(across),
  Math.atan2(across.y,Math.hypot(across.x,across.z)),neck.z/neck.y,-neck.x/neck.y]
 for(const side of ['Left','Right']){
  const foot=point(side+'Foot'),toe=delta(side+'ToeBase',side+'Foot')
  const direction=(a,b)=>delta(side+a,side+b).normalize().toArray()
  frame.push((foot.x+5)*.047,foot.y,(foot.z-2)*.047,Math.atan2(toe.x,toe.z),
   ...direction('ForeArm','Arm'),...direction('Hand','ForeArm'))
 }
 frames.push(frame)
}
// Remove marker wander between toe-off and the next planted stance.
// The first left swivel is followed by the right advance and a left pivot.
for(const [k,holds] of [[8,[[0,0],[7,31],[44,132],[142,146]]],[18,[[0,9],[19,146]]]]){
 const floor=Math.min(...frames.map(a=>a[k+1]))
 for(const row of frames)row[k+1]=Math.max(0,row[k+1]-floor-.27)*.047
 for(const [start,end] of holds){
  const anchor=frames[Math.round((start+end)/2)].slice(k,k+4)
  anchor[1]=0
  for(let i=start;i<=end;i++)frames[i].splice(k,4,...anchor)
 }
 for(let j=1;j<holds.length;j++){
  const a=holds[j-1][1],b=holds[j][0]
  for(let i=a+1;i<b;i++){
   const f=(i-a)/(b-a)
   for(const n of [0,2,3])frames[i][k+n]=T.MathUtils.lerp(frames[a][k+n],frames[b][k+n],T.MathUtils.smoothstep(f,0,1))
   frames[i][k+1]=Math.max(frames[i][k+1],.042*Math.sin(Math.PI*f))
  }
 }
}
writeFileSync('src/drill.json',JSON.stringify(frames.map(row=>row.map(x=>Math.round(1000*x))))+'\n')
