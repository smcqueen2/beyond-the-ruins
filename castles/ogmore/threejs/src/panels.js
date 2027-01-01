import * as T from 'three'
import {practiceDuration,exercise} from './drill.js'
import {receive} from './partner.js'
import {surfaceHeight} from './land.js'
import {skirtContact} from './skirt-contact.js'
import {fitSheet} from './cloth-fit.js'
import {hinge} from './joints.js'

// The two performers follow a repeatable score. Solve it once when a
// close model loads. Every camera, shadow and replay uses the same folds.
const fps=60,frames=practiceDuration*fps,columns=13,row=2*columns,count=2*row
const cache={}
const {sin,cos,PI}=Math
const V=(...p)=>new T.Vector3(...p)
const up=V(0,1,0)
export const footfalls=[]
function build(){
 const root=new T.Object3D()
 const paths={drill:[],partner:[]}
 const raised=new Map()
 function record(id,pose){
  const {lift,sides}=pose
  for(const {s,ankle} of sides){
   const p=ankle.clone().applyMatrix4(root.matrix)
   const ground=surfaceHeight(p.x,-p.z)
   const gap=p.y-ground-.083,leg=id+s
   if(gap>.015)raised.set(leg,true)
   else if(gap<.0001&&raised.get(leg)){
    footfalls.push({id,t:paths[id].length/fps,p:p.setY(ground)})
    raised.delete(leg)
   }
  }
  const legs=[.55,.765].flatMap(y=>sides.map(({hip,knee})=>{
   const f=T.MathUtils.clamp((hip.y-lift-y)/(hip.y-knee.y),0,1)
   return hip.clone().lerp(knee,f)
  }))
  paths[id].push({yaw:root.rotation.y,x:root.position.x,z:root.position.z,legs})
 }
 for(let i=0;i<frames;i++){
  const t=i/fps,pupil=exercise(t,root,hinge)
  record('drill',pupil)
  record('partner',receive(t,root,hinge))
 }
 for(const [name,path] of Object.entries(paths))cache[name]=solve(path)
}

function solve(path){
 // Two rows per side. Connect the thigh to the free edge with shear
 // springs. Neither the weft nor the warp can pull across the slits.
 const rest=Array.from({length:count},(_,i)=>{
  const a=.18+(PI-.36)*(i%columns)/(columns-1)
  const scale=i<row?1:.9
  return V((i%row<columns?-1:1)*.29*scale*sin(a),0,.24*scale*cos(a))
 })
 const points=rest.map(v=>v.clone()),velocity=rest.map(()=>V())
 const pull=V(),next=V(),swing=V()
 const data=new Float32Array(frames*count*3)
 // Warm through one whole practice, including the return step.
 for(let frame=-frames;frame<frames;frame++){
  const i=(frame+frames)%frames,a=path[(i+frames-3)%frames],b=path[i],c=path[(i+3)%frames]
  const spin=(c.yaw-a.yaw)*10
  const accel=(c.yaw+a.yaw-2*b.yaw)*400
  swing.set(c.x+a.x-2*b.x,0,c.z+a.z-2*b.z).multiplyScalar(-400)
  swing.clampLength(0,6).applyAxisAngle(up,-b.yaw)
  for(let j=0;j<count;j++){
   const p=points[j],v=velocity[j],k=j%columns
   const thigh=j>=row,other=thigh?j-row:j+row
   pull.subVectors(rest[j],p).multiplyScalar(thigh?188:102).addScaledVector(v,thigh?-13:-9)
   next.subVectors(points[other],rest[other]).add(rest[j]).sub(p)
   pull.addScaledVector(next,59)
   for(let h=-1;h<=1;h+=2){
    if(k+h<0||k+h>=columns)continue
    next.subVectors(points[j+h],p)
    const len=next.length()
    pull.addScaledVector(next,270*(len-rest[j].distanceTo(rest[j+h]))/Math.max(len,.001))
   }
   const turn=T.MathUtils.clamp(-.52*accel-2.5*spin,-24,24)*(thigh?.56:1)
   pull.x+=p.z*turn+.74*swing.x+p.x*spin*spin
   pull.z+=-p.x*turn+.74*swing.z+p.z*spin*spin
   v.addScaledVector(pull,1/fps)
  }
  for(let j=0;j<count;j++){
   const p=points[j],v=velocity[j]
   p.addScaledVector(v,1/fps)
   // Keep the lower edge outside the thigh and the underlying mail.
   const leg=b.legs[Math.floor(j/columns)],thigh=j>=row
   const left=j%row<columns
   const radius=thigh?.139:.128
   // The rendered skirt resolves exact vertex contacts after skinning.
   // Feed pressure back into the springs along each panel's outward
   // direction, so crossing a thigh centre cannot flip the spring.
   next.copy(rest[j]).normalize()
   const compression=radius-Math.hypot(p.x-leg.x,p.z-leg.z)
   if(compression>0)v.addScaledVector(next,compression*3.6)
   v.clampLength(0,1.52)
   const envelope=Math.hypot(p.x/.274,p.z/.224)/(thigh?.89:1)
   if(envelope<1)p.divideScalar(envelope)
   if(left)p.x=Math.min(-.015,p.x)
   else p.x=Math.max(.015,p.x)
   if(frame>=0){
    next.subVectors(p,rest[j]).clampLength(0,thigh?.059:.104)
    // A fold shortens the hanging length. Feed the upper row's
    // compression through to the lower edge, leaving the belt fixed.
    const slack=thigh?0:Math.min(.008,points[j+row].distanceToSquared(rest[j+row])*1.2)
    next.y=next.lengthSq()*(thigh?2.2:1.42)+slack
    next.toArray(data,3*(frame*count+j))
   }
  }
 }
 return data
}

export function panelMotion(mesh,id){
 const practice=id==='drill'||id==='partner'
 if(practice&&!cache[id])build()
 const data=cache[id],g=mesh.geometry=mesh.geometry.clone()
 const bind=g.attributes.position
 g.setAttribute('cutPattern',bind)
 const position=new T.BufferAttribute(new Float32Array(bind.count*3),3)
 for(let i=0;i<bind.count;i++)position.copyAt(i,bind,i)
 g.setAttribute('position',position)
 const rest=position.array.slice()
 const map=[]
 for(let i=0;i<position.count;i++){
  if(!g.morphAttributes.position.some(a=>a.getX(i)||a.getY(i)||a.getZ(i)))continue
  const x=position.getX(i),z=position.getZ(i)
  const a=Math.atan2(Math.abs(x)/.29,z/.24)
  const u=T.MathUtils.clamp((a-.18)/(PI-.36),0,1)*(columns-1)
  const j=Math.min(columns-2,Math.floor(u))
  const y=position.getY(i)
  const lower=T.MathUtils.smoothstep(.765-y,0,.215)
  const upper=(1-lower)*T.MathUtils.smoothstep(1.01-y,0,.245)
  map.push([3*i,3*(j+(x>0?columns:0)),u-j,lower,upper])
 }
 if(!map.length)throw Error('Missing surcoat panels')
 position.setUsage(T.DynamicDrawUsage)
 const normal=new T.BufferAttribute(new Float32Array(position.count*3),3)
 for(let i=0;i<position.count;i++)normal.copyAt(i,g.attributes.normal,i)
 g.setAttribute('normal',normal.setUsage(T.DynamicDrawUsage))
 const moving=new Set(map.map(([n])=>n/3)),triangles=[]
 const mail=new Set()
 if(mesh.skeleton){
  for(let i=0;i<position.count;i++){
   if(g.attributes._surface.getX(i)===5&&bind.getY(i)<.60){
    moving.add(i)
    mail.add(i)
   }
  }
 }
 const collide=mesh.skeleton?skirtContact(mesh,moving,mail):null
 // Keep the two free edges of the slit independent. The rehearsed pair
 // already has a cloth simulation synchronised with their weapons.
 const panels=practice?[]:[-1,1].map(side=>{
  const points=[]
  for(const [n,a,w] of map){
   const i=n/3
   if((bind.getX(i)>0?1:-1)!==side)continue
   points.push({i,u:((a/3)%columns+w)/(columns-1),v:T.MathUtils.clamp((1.01-bind.getY(i))/.46,0,1)})
  }
  return fitSheet(mesh,points,9,5,false,.034,side)
 })
 const index=g.index.array
 for(let i=0;i<index.length;i+=3)
  if(moving.has(index[i])||moving.has(index[i+1])||moving.has(index[i+2]))
   triangles.push(index[i],index[i+1],index[i+2])
 const a=V(),b=V(),c=V()
 const offsets=new Float32Array(count*3)
 const mix=T.MathUtils.lerp
 let last
 return (time,legs,plates)=>{
  // The gate guard changes his stance with the leaf even when paused.
  if(last===time&&id!=='guard')return
  last=time
  if(practice){
   const frame=time%practiceDuration*fps,i=Math.floor(frame)%frames,j=(i+1)%frames
   for(let k=0;k<offsets.length;k++)
    offsets[k]=mix(data[i*offsets.length+k],data[j*offsets.length+k],frame-Math.floor(frame))
   for(const [n,a,w,lower,upper] of map)for(let k=0;k<3;k++){
    const lo=a+k,hi=lo+row*3
    position.array[n+k]=rest[n+k]+lower*mix(offsets[lo],offsets[lo+3],w)
     +upper*mix(offsets[hi],offsets[hi+3],w)
   }
  }else{
   // Patrols already have gait-driven morphs and wind. Start from the
   // cut pattern each time, without building the paired combat cache.
   for(const [n] of map)position.copyAt(n/3,bind,n/3)
   for(const solve of panels)solve(time)
  }
  if(collide){
   for(const i of mail)position.copyAt(i,bind,i)
   collide(legs,plates)
  }
  for(const v of moving)normal.setXYZ(v,0,0,0)
  for(let n=0;n<triangles.length;n+=3){
   a.fromBufferAttribute(position,triangles[n])
   b.fromBufferAttribute(position,triangles[n+1]).sub(a)
   c.fromBufferAttribute(position,triangles[n+2]).sub(a)
   b.cross(c)
   for(let k=n;k<n+3;k++){
    const v=triangles[k]
    if(moving.has(v))normal.setXYZ(v,normal.getX(v)+b.x,normal.getY(v)+b.y,normal.getZ(v)+b.z)
   }
  }
  for(const v of moving)a.fromBufferAttribute(normal,v).normalize().toArray(normal.array,v*3)
  position.needsUpdate=normal.needsUpdate=true
 }
}
