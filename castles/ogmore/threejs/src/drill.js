import * as T from 'three'
import {cue} from './gestures.js'
import {pressure,pressureHits,pressureWaist,below,track} from './pressure.js'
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
function stance(t,recorded,height,second){
 const set=cue(t,.022,.96,7.276,8.49)
 const reach=cue(t,.844,1.44,2.057,2.455)+cue(t,2.98,3.536,4.103,4.532)+cue(t,5.251,5.718,6.485,6.962)
 // Move the belt before the boot. Carry weight onto the front leg
 // for the reply, then unload that foot before pulling it back.
 const load=cue(t,7.56,8.54,8.69,9.32)
 const reply=cue(t,8.47,9.62,9.78,10.97)
 const dip=cue(t,9.54,10.21,10.32,11.32)
 const withdraw=cue(t,10.1,10.86,10.91,cycle)
 const slip=second?cue(t,2.03,2.83,3.02,3.66):0
 const drive=cue(t,.59,1.14,1.19,1.56)+cue(t,4.09,4.82,5.07,5.77)
 const yaw=lerp(recorded,-.386+.253*(recorded+1.6),set)
  +.43*reply+.29*dip+.18*load+.19*slip-.14*drive
 const lift=height-set*(.072+.023*reach+.39*below(height,0,.025))
  -.052*load-.041*reply-.043*dip-.034*withdraw-.04*slip
 const dx=-.064*load+.071*reply-.052*dip-.043*withdraw-.113*slip
 const dz=-.047*load+(second?.19:.127)*reply+.05*dip-.045*withdraw-.071*slip-.049*drive
 return {set,reach,yaw,lift,dx,dz,reply,dip,slip,drive}
}

// Reconstruct the waist trajectory independently of the render clock.
// The finite difference spans two keys so the spring doesn't see a
// velocity discontinuity at every sample, including the reset step.
function waist(time){
 const extra=pressureTime(time)
 if(extra>=0)return pressureWaist(extra)
 const beat=(time%practiceDuration+practiceDuration)%practiceDuration
 const p=beat%cycle
 const k=p*20,i=Math.min(frames.length-2,Math.floor(k))
 if(p<duration)return stance(p,take(i,k-i,3),take(i,k-i,1),beat>=cycle)
 const u=smoothstep(p,duration,recovery)
 return stance(p,.001*lerp(frames.at(-1)[3],frames[0][3],u),.001*lerp(frames.at(-1)[1],frames[0][1],u),beat>=cycle)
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

// Carry the blade outside the buckler on the way back. These arcs steer
// only the space between hits. Each row holds time, wrist relative to
// the moving belt (yard axes), then the direction of the blade. On the
// feint, stay high behind the buckler and answer from over the shoulder.
const guard=[0,.29,1.11,.36,.1,.78,.62]
const passages=[false,true].map(second=>[
 track([guard,[.46,.34,1.03,.31,.4,.46,.81],
  [.91,.28,second?1.63:1.48,.12,-.17,.91,second?-.51:-.13],
  [1.24,.008,1.626,.32,-.74,.62,.21],[1.5,.06,1.59,.55,-.38,.51,.86]]),
 track([[2,.24,1.49,.52,.04,.62,.8],
  [2.43,.32,1.14,.39,.42,.37,.77],
  [2.89,.32,second?1.48:1.09,.235,.24,second?.85:-.06,.46],
  [3.26,.096,second?1.49:1.14,.38,-.59,second?.31:-.27,.41],[3.56,.06,1.32,.58,-.25,.17,.91]]),
 track([[4,.32,1.5,.49,.21,.68,.76],[4.53,.39,1.21,.315,.52,.3,.59],
  [5,.35,second?1.37:1.104,.207,.58,second?.63:-.185,.25],
  [5.47,.142,1.106,.415,-.38,-.224,.66],[5.73,.018,1.18,.51,-.31,-.08,.91]]),
 track([[6.5,.11,1.22,.51,-.22,.24,.83],[7.03,.31,1.04,.34,.47,.08,.83],
  [7.55,.32,1.27,.1,.26,.88,.08],[8.16,.24,1.17,.27,.08,.91,.36],
  [8.97,.316,1.042,.319,.2,.36,.87],[9.62,.21,1.29,.384,.08,.91,.29],
  [10.33,.24,1.31,.35,.13,.9,.26],[10.95,.31,1.163,.25,.27,.81,.45],[cycle,...guard.slice(1)]])
])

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
 const second=time>=cycle
 const {set,reach,yaw,lift:rise,dx,dz,reply,dip,slip,drive}=stance(t,recorded,height,second)
 // The rib cage turns through a strike before the wrist has finished
 // travelling. Let the blade continue on its recorded line as the
 // sword shoulder follows. On the counter, give behind the buckler.
 let press=0,release=0,sideBend=0
 for(const [mark,sweep,level] of cuts){
  const age=t-mark
  const impulse=cue(age,-.335,-.014,.052,.372)
  press+=impulse
  sideBend+=impulse*Math.sign(sweep)*(level<0?1:-1)
  release+=cue(age,.04,.292,.338,.613)
 }
 const catchBlow=cue(t,7.002,7.447,7.511,7.761)
 const yieldBack=cue(t,7.523,7.791,7.87,8.434)
 const wind=cue(t,.32,.911,1.224,1.497)+cue(t,2.143,2.86,3.262,3.538)+cue(t,4.222,4.898,5.397,5.725)
 const chest=key(4)-recorded,twist=chest-.31*reach-.21*reply-.13*dip+.14*slip+.17*drive
  -.068*press+.083*release+.041*catchBlow-.14*yieldBack
 const local=v=>v.applyAxisAngle(up,-yaw)
 const spine=V(-key(7),1,key(6)).normalize().applyAxisAngle(up,-recorded)
 const pitchBody=Math.atan2(spine.z,spine.y)*.54+.074*acknowledge
 const lean=pitchBody+.151*reach+.063*reply+.093*dip-.052*drive+.12*slip
  +.132*press-.038*release+.065*catchBlow-.107*yieldBack
 const bank=-Math.asin(spine.x)*.49+key(5)*.37-.104*slip+.057*reply-.05*dip
 const roll=bank+.087*sideBend+.093*yieldBack
 // Direct the sight slit towards the end of the cut. Limit neck rotation
 // relative to the moving chest and let the eyes lead the recovery.
 const cover=time>=cycle?cue(t,2.29,2.68,2.86,3.32):0
 const defend=cue(t,6.65,7.29,7.78,8.44)
 const kick=cue(t,7.51,7.613,7.633,7.82)
 const turn=twist+T.MathUtils.clamp(-yaw-twist-.19+.18*defend,-1.13,1.13)
 const nod=.03-.063*shock(t-7.51)+.093*cover+.185*acknowledge+.23*smoothstep(t,4.43,5.27)*(1-smoothstep(t,5.42,5.9))-.1*smoothstep(t,1,1.5)*(1-smoothstep(t,1.94,2.42))
 const x0=7.55+key(0),n0=3.65-key(2)
 const x=x0-.132*reach-.017*set+dx,n=n0-.086*reach-.018*set-dz
 root.position.set(x,surfaceHeight(x,n),-n)
 root.rotation.y=yaw
 root.scale.setScalar(1)
 root.updateMatrix()
 let lift=rise
 // Change each world-space mark only while that boot is airborne.
 const lead=cue(t,.45,.95,7.9,8.5)
 const open=cue(t,0,.35,7.3,7.9)
 const across=cue(t,1.55,2.2,6.6,7.1)
 // In the second pass step off the line of the feint. Each relocation
 // ends before the next cut, with one support foot throughout.
 const evade=second?cue(t,2.26,2.75,4.18,4.67):0
 const advance=cue(t,8.58,9.17,10.58,11.26)
 const sides=[]
 for(const s of [-1,1]){
  const k=s<0?8:18
  const q=T.MathUtils.clamp((t-duration-(s<0?0:.6))/.6,0,1)
  const foot=j=>t<=duration?key(k+j):lerp(frames.at(-1)[k+j],frames[0][k+j],smoothstep(q,0,1))*.001
  const arc=s>0?Math.sin(Math.PI*(advance+evade)):0
  const east=7.55+foot(0)+(s>0?.173*lead+.118*advance-.094*evade+.039*arc:-.209*open-.087*across)
  const north=3.65-foot(2)+(s>0?-.229*lead-(second?.339:.238)*advance-.094*evade:.113*open-.058*across)
  const ankle=local(V(east-x,0,n-north))
  const pivot=lerp(foot(3),s>0?.06:-.68,s>0?lead+advance:open)-yaw-(s>0?.216*evade:0)
  const ground=surfaceHeight(east,north)
  ankle.y=.083+ground-root.position.y+foot(1)+.055*Math.sin(q*Math.PI)**2+.049*arc
  const hip=V(.097*s,.84,0)
  lift=below(lift,ankle.y+Math.sqrt(.773**2-(hip.x-ankle.x)**2-ankle.z**2)-hip.y,.047)
  const dir=j=>V(key(k+j),key(k+j+1),key(k+j+2)).normalize().applyAxisAngle(up,-recorded)
  const shoulder=V(s*.177,.357,0).applyEuler(new T.Euler(lean,twist,roll,'ZXY'))
  shoulder.y+=1.04
  const upper=dir(4),forearm=dir(7)
  const rollKeys=toeRoll[s<0?0:1]
  const pitch=t<=duration?lerp(rollKeys[i],rollKeys[i+1],step-i):.137*(1-2*q)*Math.sin(q*Math.PI)**2
  sides.push({s,hip,ankle,pivot,pitch:pitch+.17*arc*(1-2*(advance+evade)),shoulder,upper,forearm})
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
  if(blade.y<-.26){
   const y=-below(-blade.y,.46,.2)
   blade.y=0
   blade.setLength(Math.sqrt(1-y*y))
   blade.y=y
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
    const target=V(.177,.357,0).applyEuler(new T.Euler(pitchBody,chest,bank,'ZXY'))
    target.y+=1.04+height
    target.addScaledVector(upper,Math.hypot(.071,.295,.025)).addScaledVector(forearm,Math.hypot(.06,.098,.233))
    target.applyAxisAngle(up,sweep).add(local(V(x0-x,surfaceHeight(x0,n0)-root.position.y,n-n0)))
    side.wrist.lerp(target,reach)
    side.rotation.premultiply(new T.Quaternion().setFromAxisAngle(up,sweep*reach))
   }
   side.wrist.x+=.186*wind
   side.wrist.z+=.092*wind
   side.wrist.y+=.078*wind+.087*cue(t,4.736,5.145,5.472,5.695)
  }
  const arc=1-cue(t,1.127,1.484,2.044,2.524)-cue(t,3.163,3.529,4.093,4.676)-cue(t,5.387,5.703,6.49,7.221)
  const guide=arc*(1-salute)
  const pole=upper.clone().lerp(V(.61+.38*wind,-.924,-.26+.74*wind),set)
  if(guide){
   const path=passages[+second][t<1.8?0:t<3.9?1:t<6?2:3]
   const [,east,h,ahead,bx,by,bz]=path(t)
   side.wrist.lerp(local(V(east,h+lift,ahead)),guide)
   side.rotation.slerp(new T.Quaternion().setFromUnitVectors(up,local(V(bx,by,bz)).normalize()),guide)
   pole.lerp(V(.18,-1.5,-.25),guide)
  }
  if(guide||set){
   side.wrist.sub(shoulder)
   side.wrist.setLength(below(-below(-side.wrist.length(),-.14,.033),.563,.019)).add(shoulder)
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
  if(delta.length()<.377)off.hand.copy(nearest).add(delta.setLength(-below(-delta.length(),-.318,.059)))
  delta.subVectors(off.hand,off.shoulder)
  delta.setLength(below(-below(-delta.length(),-.21,.04),.616,.034))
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
