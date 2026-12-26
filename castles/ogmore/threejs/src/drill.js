import * as T from 'three'
import {cue} from './gestures.js'
import {pressure,pressureHits,pressureWaist} from './pressure.js'
import frames from './drill.json'
import {surfaceHeight} from './land.js'
export {pressureHits,pressureTrack} from './pressure.js'

export const practice={id:'drill',coat:0x2f5973}
const V=(...args)=>new T.Vector3(...args)
const up=V(0,1,0)
const {lerp,smoothstep}=T.MathUtils
const duration=(frames.length-1)/20
export const recovery=duration+1.2
// Leave time for the instructor's salute and the pupil's answer.
export const cycle=recovery+3
export const practiceDuration=2*cycle+8
export function pressureTime(time){
 const t=(time%practiceDuration+practiceDuration)%practiceDuration-2*cycle
 return t<0?-1:t
}

// Hold back for the instructor's feint and quicken the following pair
// of cuts. Keep time monotone and match speed at both ends of a round.
// The same clock drives the limbs, cloth samples and shoe contacts.
export function practiceTime(time){
 const p=time%practiceDuration-cycle
 if(p<=0||p>=cycle)return time
 return time-.43*cue(p,.55,3.32,3.76,6.52)+.22*cue(p,6.52,8.21,8.43,11.39)
}

// Entry beats and measured offsets (metres, ward axes) on the heater.
// Replay is an absolute-time response, including skipped frames and seeks.
export const cuts=[[1.517,-.202,.249],[3.575,-.127,-.07],[5.747,-.205,-.147],[6.30,.159,.254]]
export function shock(age){
 if(age<=0||age>=.46)return 0
 return Math.sin(age*32)*Math.exp(-age*8)*(1-smoothstep(age,.31,.46))
}

export function bladeSpring(time,reply){
 let bend=0
 const extra=pressureTime(time)
 if(extra>=0)return shock(extra-pressureHits[reply?0:2].t)
 const ring=age=>shock(age)*.63+shock(age*2.45)*.47
 const t=time%practiceDuration%cycle
 if(reply)return ring(t-7.51)
 for(const [at,x] of cuts)bend+=Math.sign(x)*ring(t-at)
 return bend
}

// On alternate passes finish the salute by crossing the two blunted
// edges. Both weapons follow one moving contact in world space. Slide
// along the taper before breaking away and returning to guard.
export function bindWeight(time){
 const t=time%practiceDuration
 return t>=cycle&&t<2*cycle?cue(t%cycle,8.92,9.73,10.24,11.09):0
}
export function crossSwords(time,root,side,sign){
 const w=bindWeight(time)
 if(!w)return
 const push=smoothstep(time%practiceDuration%cycle,9.73,10.24)
 const reach=.658+.057*push
 const bevel=.032-.014*(reach-.075)/.78
 const angle=1.02-.136*push
 const x=7.47+.037*push
 const target=V(x+sign*(bevel+.0006),surfaceHeight(7.47,2.69)+1.666-.112*push,-2.69+.036*push)
 const yaw=new T.Quaternion().setFromAxisAngle(up,(sign<0?Math.PI:0)-root.rotation.y)
 const rotation=yaw.multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),angle))
 const blade=up.clone().applyQuaternion(rotation)
 const grip=target.sub(root.position).applyAxisAngle(up,-root.rotation.y).addScaledVector(blade,-reach)
 const offset=V(.011,.018,.055)
 side.wrist.lerp(grip.sub(offset.clone().applyQuaternion(rotation)),w)
 side.rotation.slerp(rotation,w)
 side.hand.copy(side.wrist).add(offset.applyQuaternion(side.rotation))
 side.tip.copy(side.hand).addScaledVector(blade.copy(up).applyQuaternion(side.rotation),.855)
}

// Shape-preserving tangents for the captured 20 Hz take. Stop exactly
// on a hold (especially a planted foot) and meet the return at rest.
const slopes=frames.map((row,i)=>row.map((x,k)=>{
 if(!i||i===frames.length-1)return 0
 const a=x-frames[i-1][k],b=frames[i+1][k]-x
 return a*b>0?2*a*b/(a+b):0
}))
function take(i,f,k){
 const u=1-f
 return .001*(lerp(frames[i][k],frames[i+1][k],f*f*(3-2*f))+
  u*f*(u*slopes[i][k]-f*slopes[i+1][k]))
}

// The captured solo turn carries the buckler past the opponent. Shorten
// that turn, sink between the feet and drive the shoulder through each
// cut. The cloth response samples this same adjusted body trajectory.
function stance(t,recorded,height){
 const set=cue(t,.022,.96,7.276,8.49)
 const reach=cue(t,.844,1.44,2.057,2.455)+cue(t,2.98,3.536,4.103,4.532)+cue(t,5.251,5.718,6.485,6.962)
 const yaw=lerp(recorded,-.386+.253*(recorded+1.6),set)
 const lift=height-set*(.072+.023*reach+.39*Math.min(height,0))
 return {set,reach,yaw,lift}
}

// Reconstruct the waist trajectory independently of the render clock.
// The finite difference spans two keys so the spring doesn't see a
// velocity discontinuity at every sample, including the reset step.
function waist(time){
 const extra=pressureTime(time)
 if(extra>=0)return pressureWaist(extra)
 const p=(time%practiceDuration+practiceDuration)%practiceDuration%cycle
 const k=p*20,i=Math.min(frames.length-2,Math.floor(k))
 if(p<duration)return stance(p,take(i,k-i,3),take(i,k-i,1))
 const u=smoothstep(p,duration,recovery)
 return stance(p,.001*lerp(frames.at(-1)[3],frames[0][3],u),.001*lerp(frames.at(-1)[1],frames[0][1],u))
}

export function practicePath(t){
 const a=waist(t-.05),b=waist(t+.05)
 return {angle:(a.yaw+b.yaw)*.5,spin:10*(b.yaw-a.yaw),stride:8*(b.lift-a.lift)}
}

// Derive ankle roll from the vertical velocity in the take. A fixed
// sole on the ground and the 20 Hz sample limit bound the tilt.
const toeRoll=[9,19].map(k=>frames.map((frame,i)=>{
 const before=frames[Math.max(0,i-1)],after=frames[Math.min(frames.length-1,i+1)]
 return .001*frame[k]*(.68+T.MathUtils.clamp((after[k]-before[k])*.114,-2.87,2.87))
}))

// Play through the take, then step back to the start, one foot at a time.
let ready
export function exercise(time,root,hinge){
 const extra=pressureTime(time)
 if(extra>=0){
  if(!ready){
   const base=new T.Object3D()
   ready={base,hinge,pose:exercise(0,base,hinge)}
  }
  return pressure(extra,root,1,ready)
 }
 time%=practiceDuration
 const t=time%cycle,step=t*20
 const salute=cue(t,8.97,9.92,10.36,11.43)
 const acknowledge=cue(t,9.84,10.17,10.24,10.68)
 const i=Math.min(frames.length-2,Math.floor(step))
 const key=k=>step<=frames.length-1?take(i,step-i,k):
  lerp(frames.at(-1)[k],frames[0][k],smoothstep(t,duration,duration+1.2))*.001
 const recorded=key(3),height=key(1)
 const {set,reach,yaw,lift:rise}=stance(t,recorded,height)
 const wind=cue(t,.32,.911,1.224,1.497)+cue(t,2.143,2.86,3.262,3.538)+cue(t,4.222,4.898,5.397,5.725)
 const chest=key(4)-recorded,twist=chest-.31*reach
 const local=v=>v.applyAxisAngle(up,-yaw)
 const spine=V(-key(7),1,key(6)).normalize().applyAxisAngle(up,-recorded)
 const pitchBody=Math.atan2(spine.z,spine.y)*.54+.074*acknowledge
 const lean=pitchBody+.151*reach
 const roll=-Math.asin(spine.x)*.49+key(5)*.37
 // Direct the sight slit towards the end of the cut. Limit neck rotation
 // relative to the moving chest and let the eyes lead the recovery.
 const cover=time>=cycle?cue(t,2.29,2.68,2.86,3.32):0
 const defend=cue(t,6.65,7.29,7.78,8.44)
 const kick=cue(t,7.51,7.613,7.633,7.82)
 const turn=twist+T.MathUtils.clamp(-yaw-twist-.19+.18*defend,-1.13,1.13)
 const nod=.03-.063*shock(t-7.51)+.093*cover+.185*acknowledge+.23*smoothstep(t,4.43,5.27)*(1-smoothstep(t,5.42,5.9))-.1*smoothstep(t,1,1.5)*(1-smoothstep(t,1.94,2.42))
 const x0=7.55+key(0),n0=3.65-key(2)
 const x=x0-.132*reach-.017*set,n=n0-.086*reach-.018*set
 root.position.set(x,surfaceHeight(x,n),-n)
 root.rotation.y=yaw
 root.scale.setScalar(1)
 root.updateMatrix()
 let lift=rise
 // Change each world-space mark only while that boot is airborne.
 const lead=cue(t,.45,.95,7.9,8.5)
 const open=cue(t,0,.35,7.3,7.9)
 const across=cue(t,1.55,2.2,6.6,7.1)
 const sides=[]
 for(const s of [-1,1]){
  const k=s<0?8:18
  const q=T.MathUtils.clamp((t-duration-(s<0?0:.6))/.6,0,1)
  const foot=j=>t<=duration?key(k+j):lerp(frames.at(-1)[k+j],frames[0][k+j],smoothstep(q,0,1))*.001
  const east=7.55+foot(0)+(s>0?.173*lead:-.209*open-.087*across)
  const north=3.65-foot(2)+(s>0?-.229*lead:.113*open-.058*across)
  const ankle=local(V(east-x,0,n-north))
  const pivot=lerp(foot(3),s>0?.06:-.68,s>0?lead:open)-yaw
  const ground=surfaceHeight(east,north)
  ankle.y=.083+ground-root.position.y+foot(1)+.055*Math.sin(q*Math.PI)**2
  const hip=V(.097*s,.84,0)
  lift=Math.min(lift,ankle.y+Math.sqrt(.773**2-(hip.x-ankle.x)**2-ankle.z**2)-hip.y)
  const dir=j=>V(key(k+j),key(k+j+1),key(k+j+2)).normalize().applyAxisAngle(up,-recorded)
  const shoulder=V(s*.177,.357,0).applyEuler(new T.Euler(lean,twist,roll,'ZXY'))
  shoulder.y+=1.04
  const upper=dir(4),forearm=dir(7)
  const rollKeys=toeRoll[s<0?0:1]
  const pitch=t<=duration?lerp(rollKeys[i],rollKeys[i+1],step-i):.137*(1-2*q)*Math.sin(q*Math.PI)**2
  sides.push({s,hip,ankle,pivot,pitch,shoulder,upper,forearm})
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
  blade.normalize()
  // Bound the actual angle after normalization. Limiting the unscaled
  // vector still allowed a deeply flexed wrist to skim the dirt.
  if(blade.y<-.46){
   blade.y=0
   blade.setLength(Math.sqrt(1-.46**2))
   blade.y=-.46
  }
  if(salute){
   // Lift the point outside the buckler and fold the elbow. The
   // recorded pole eases into the new bend without changing bone length.
   const goal=V(.208,1.345,.349)
   const pole=side.elbow.clone().sub(shoulder).lerp(V(.32,-.46,-.24),salute)
   side.wrist.lerp(goal,salute)
   side.elbow=hinge(shoulder,side.wrist,Math.hypot(.071,.295,.025),Math.hypot(.06,.098,.233),pole)
   upper.subVectors(side.elbow,shoulder).normalize()
   forearm.subVectors(side.wrist,side.elbow).normalize()
   blade.lerp(V(.056,.996,.078),salute).normalize()
  }
  side.rotation=new T.Quaternion().setFromUnitVectors(up,blade)
  if(set){
   // Keep the recorded grip in yard coordinates during contact. In
   // recovery bring it around the body and clear the bent lead knee.
   const sweep=recorded-yaw
   if(reach){
    const target=V(.177,.357,0).applyEuler(new T.Euler(pitchBody,chest,roll,'ZXY'))
    target.y+=1.04+height
    target.addScaledVector(upper,Math.hypot(.071,.295,.025)).addScaledVector(forearm,Math.hypot(.06,.098,.233))
    target.applyAxisAngle(up,sweep).add(local(V(x0-x,surfaceHeight(x0,n0)-root.position.y,n-n0)))
    side.wrist.lerp(target,reach)
    side.rotation.premultiply(new T.Quaternion().setFromAxisAngle(up,sweep*reach))
   }
   side.wrist.x+=.186*wind
   side.wrist.z+=.092*wind
   side.wrist.y+=.078*wind+.087*cue(t,4.736,5.145,5.472,5.695)
   side.wrist.sub(shoulder).clampLength(.14,.563).add(shoulder)
   const pole=upper.clone().lerp(V(.61+.38*wind,-.924,-.26+.74*wind),set)
   side.elbow=hinge(shoulder,side.wrist,Math.hypot(.071,.295,.025),Math.hypot(.06,.098,.233),pole)
   upper.subVectors(side.elbow,shoulder).normalize()
   forearm.subVectors(side.wrist,side.elbow).normalize()
  }
  side.hand=V(.011,.018,.055).applyQuaternion(side.rotation).add(side.wrist)
  side.tip=side.hand.clone().addScaledVector(up.clone().applyQuaternion(side.rotation),.855)
  if(bindWeight(time)){
   crossSwords(time,root,side,1)
   const pole=side.elbow.clone().sub(shoulder).lerp(V(.39,-.36,-.3),bindWeight(time))
   side.elbow=hinge(shoulder,side.wrist,Math.hypot(.071,.295,.025),Math.hypot(.06,.098,.233),pole)
   upper.subVectors(side.elbow,shoulder).normalize()
   forearm.subVectors(side.wrist,side.elbow).normalize()
  }
 }
 // The take has no buckler. Guide the recorded off-hand higher and
 // outward to accommodate one, then solve the arm at its bind lengths.
 const [off,weapon]=sides
 const guard=V(-.34,1.408+lift,.431+lean*.35)
 off.hand.lerp(guard,.72).lerp(V(-.367,1.362+lift+.107*reach+.024*Math.sin(4*t),.411),set).lerp(V(-.374,1.116,.33),salute)
 // Present the centre of the boss to the returning sword. The wrist
 // gives on impact, then comes back to guard before the seam.
 const block=local(V(7.132-x,1.389+.032*kick,n-3.42-.072*kick))
 off.hand.lerp(block,defend)
 // Raise the buckler on the shoulder side as he turns. A fixed yard
 // target would pull this elbow through the chest in the feint.
 off.hand.lerp(V(-.271,1.536,.381),cover)
 const blade=new T.Line3(weapon.hand,weapon.tip)
 const nearest=V(),delta=V()
 for(let i=0;i<4;i++){
  blade.closestPointToPoint(off.hand,true,nearest)
  delta.subVectors(off.hand,nearest)
  if(delta.length()<.318)off.hand.copy(nearest).add(delta.setLength(.318))
  delta.subVectors(off.hand,off.shoulder).clampLength(.21,.616)
  off.hand.copy(off.shoulder).add(delta)
 }
 off.elbow=hinge(off.shoulder,off.hand,Math.hypot(.071,.295,.025),Math.hypot(.018,.316,.098),V(-.42,-1,-.18))
 off.upper.subVectors(off.elbow,off.shoulder).normalize()
 off.forearm.subVectors(off.hand,off.elbow).normalize()
 off.normal=V(-.55,.13,1).lerp(off.forearm,.41).normalize()
 off.normal.lerp(local(V(-.149,.202,1)),set).lerp(local(V(0,0,1)),defend).lerp(V(-.27,.29,1),cover).normalize()
 off.boss=off.hand.clone().addScaledVector(off.normal,.082)
 return {lift,lean,turn,twist,roll,sides,nod}
}

// Seek by contact instead of assuming the two passes share a tempo.
// Invert the monotone playback curve once. Centre each stop inside the
// measured contact window so a still frame always shows the meeting.
const beats=[1.54,3.59,5.78,6.35,7.51]
const round=practiceDuration
const stops=[...beats,...beats.map(t=>t+cycle),cycle+9.98,...pressureHits.map(hit=>2*cycle+hit.t)].map(beat=>{
 let lo=0,hi=round
 for(let i=0;i<28;i++){
  const t=(lo+hi)/2
  if(practiceTime(t)<beat)lo=t
  else hi=t
 }
 return hi
})
export function nextContact(elapsed){
 const offset=elapsed%round
 return elapsed-offset+(stops.find(t=>t>offset+.001)??round+stops[0])
}
