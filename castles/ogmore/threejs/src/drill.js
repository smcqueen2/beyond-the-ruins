import * as T from 'three'
import frames from './drill.json'
import {surfaceHeight} from './land.js'

export const practice={id:'drill',coat:0x2f5973}
const V=(...args)=>new T.Vector3(...args)
const up=V(0,1,0)
const {lerp,smoothstep}=T.MathUtils
const duration=(frames.length-1)/20
export const cycle=duration+1.2

// Play through the take, then step back to the start, one foot at a time.
export function exercise(time,root,hinge){
 const t=time%cycle,step=t*20
 const i=Math.min(frames.length-2,Math.floor(step))
 const key=k=>step<=frames.length-1?lerp(frames[i][k],frames[i+1][k],step-i)*.001:
  lerp(frames.at(-1)[k],frames[0][k],smoothstep(t,duration,duration+1.2))*.001
 const yaw=key(3),twist=key(4)-yaw
 const local=v=>v.applyAxisAngle(up,-yaw)
 const spine=local(V(-key(7),1,key(6)).normalize())
 const lean=Math.atan2(spine.z,spine.y)*.54
 const roll=-Math.asin(spine.x)*.49+key(5)*.37
 const turn=T.MathUtils.clamp(-yaw*.68,-1,1)
 const x=7.55+key(0),n=3.65-key(2)
 root.position.set(x,surfaceHeight(x,n),-n)
 root.rotation.y=yaw
 root.scale.setScalar(1)
 root.updateMatrix()
 let lift=key(1)
 const sides=[]
 for(const s of [-1,1]){
  const k=s<0?8:18
  const q=T.MathUtils.clamp((t-duration-(s<0?0:.6))/.6,0,1)
  const foot=j=>t<=duration?key(k+j):lerp(frames.at(-1)[k+j],frames[0][k+j],smoothstep(q,0,1))*.001
  const ankle=local(V(foot(0)-key(0),0,foot(2)-key(2)))
  const pivot=foot(3)-yaw
  const ground=surfaceHeight(7.55+foot(0),3.65-foot(2))
  ankle.y=.083+ground-root.position.y+foot(1)+.055*Math.sin(q*Math.PI)**2
  const hip=V(.097*s,.84,0)
  lift=Math.min(lift,ankle.y+Math.sqrt(.773**2-(hip.x-ankle.x)**2-ankle.z**2)-hip.y)
  const dir=j=>local(V(key(k+j),key(k+j+1),key(k+j+2)).normalize())
  const shoulder=V(s*.177,.357,0).applyEuler(new T.Euler(lean,twist,roll,'ZXY'))
  shoulder.y+=1.04
  const upper=dir(4),forearm=dir(7)
  sides.push({s,hip,ankle,pivot,shoulder,upper,forearm})
 }
 for(const side of sides){
  const {s,hip,ankle,shoulder,upper,forearm}=side
  hip.y+=lift
  shoulder.y+=lift
  side.knee=hinge(hip,ankle,.4,.375,V(.14*s,0,1))
  side.elbow=shoulder.clone().addScaledVector(upper,Math.hypot(.071,.295,.025))
  side.wrist=side.elbow.clone().addScaledVector(forearm,s>0?Math.hypot(.06,.098,.233):Math.hypot(.018,.316,.098))
  if(s<0){
   side.hand=side.wrist
   continue
  }
  // In guard the blade stands upright. As the elbow extends, bring the
  // edge into line with the cut. Rotate the closed hand and hilt together.
  const extend=smoothstep(upper.dot(forearm),-.35,.94)
  const blade=forearm.clone().multiplyScalar(.53+.47*extend)
  blade.y+=1.15-.94*extend
  blade.y=Math.max(-.33,blade.y)
  blade.normalize()
  side.rotation=new T.Quaternion().setFromUnitVectors(up,blade)
  side.hand=V(.011,.018,.055).applyQuaternion(side.rotation).add(side.wrist)
  side.tip=side.hand.clone().addScaledVector(blade,.855)
 }
 // The take has no buckler. Guide the recorded off-hand higher and
 // outward to accommodate one, then solve the arm at its bind lengths.
 const [off,weapon]=sides
 const guard=V(-.34,1.408+lift,.431+lean*.35)
 off.hand.lerp(guard,.72)
 const blade=new T.Line3(weapon.hand,weapon.tip)
 const nearest=V(),delta=V()
 for(let i=0;i<4;i++){
  blade.closestPointToPoint(off.hand,true,nearest)
  delta.subVectors(off.hand,nearest)
  if(delta.length()<.278)off.hand.copy(nearest).add(delta.setLength(.278))
  delta.subVectors(off.hand,off.shoulder).clampLength(.21,.616)
  off.hand.copy(off.shoulder).add(delta)
 }
 off.elbow=hinge(off.shoulder,off.hand,Math.hypot(.071,.295,.025),Math.hypot(.018,.316,.098),V(-.42,-1,-.18))
 off.upper.subVectors(off.elbow,off.shoulder).normalize()
 off.forearm.subVectors(off.hand,off.elbow).normalize()
 off.normal=V(-.55,.13,1).lerp(off.forearm,.41).normalize()
 off.boss=off.hand.clone().addScaledVector(off.normal,.082)
 return {lift,lean,turn,twist,roll,sides}
}
