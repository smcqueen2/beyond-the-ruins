import * as T from 'three'
import {surfaceHeight} from './land.js'
import {pressureTime,practiceDuration,cycle,recovery,bindWeight,crossSwords,cuts,shock} from './drill.js'
import {cue} from './gestures.js'
import {pressure} from './pressure.js'

export const partner={id:'partner',coat:0x88352a}
const V=(...p)=>new T.Vector3(...p)
const up=V(0,1,0)
const {smoothstep}=T.MathUtils

// Face the trainee across a staggered stance. The board is normal to
// the lane. Its painted face is 82 mm in front of the grip. A late
// wrist correction prevents the moving blunted tip entering the board.
let ready
export function receive(time,root,hinge,point,target){
 const extra=pressureTime(time)
 if(extra>=0){
  if(!ready){
   // Use the initial guard as both endpoints. The blunted point
   // is clear of the board, and no counter is active in this pose.
   const base=new T.Object3D()
   ready={base,hinge,pose:receive(0,base,hinge,V(0,0,-4),V())}
  }
  return pressure(extra,root,-1,ready)
 }
 time%=practiceDuration
 const t=time%cycle
 const bind=bindWeight(time)
 const salute=cue(t,8.52,9.23,9.78,10.75)
 const bow=cue(t,9.12,9.47,9.56,10.03)
 const high=cue(t,.54,1.44,1.97,2.68)
 const middle=cue(t,2.82,3.43,4.11,4.66)
 const low=cue(t,4.72,5.52,6.52,7.39)
 const brace=high+middle+low
 let recoil=0,settle=0,kickX=0,kickY=0
 for(const [strike,dx,dy] of cuts){
  const d=t-strike
  kickX+=dx*shock(d-.055)
  kickY-=dy*shock(d-.055)
  recoil+=cue(d,0,.145,.19,.42)
  settle+=cue(d,.055,.245,.28,.56)
 }
 // Transfer to the forward foot, advance the rear foot, answer, then
 // withdraw. Both feet have fixed ground targets between their swings.
 // Open the stance to the sword side after the high blow. The
 // trailing boot follows only once the leading foot is planted.
 const lead=cue(t,1.94,2.4,4.55,5.04)
 const follow=cue(t,2.48,2.98,3.99,4.47)
 const cross=cue(t,1.99,2.78,4.13,4.99)
 const weight=cue(t,2.24,2.48,2.57,2.91)-cue(t,4.3,4.5,4.69,5.08)
 const step=cue(t,6.85,7.34,7.78,8.36)
 const advance=cue(t,6.692,7.44,7.64,8.448)
 const feint=time>=cycle?cue(t,2.12,2.61,2.67,3.17):0
 const counter=cue(t,7,7.51,7.51,8.009)
 const recoilBlade=cue(t,7.51,7.604,7.63,7.931)
 const x=7.42+.028*Math.sin(Math.min(t,recovery)*4*Math.PI/recovery)-.047*middle-.067*advance-.172*cross-.052*weight
 // Let the hips take the blow as the wrist yields. Keep the elbow back
 // behind the board even as the last low parry rises to head height.
 const n=1.64+.052*brace-.093*settle-.075*recoil-.049*(high+middle)-.069*cue(t,5.93,6.25,6.44,6.79)+.27*advance
 const floor=surfaceHeight(x,n)
 root.position.set(x,floor,-n)
 root.rotation.y=Math.PI
 root.updateMatrix()
 const lean=.056+.113*brace-.166*settle+.172*counter+.087*bow+.078*feint+.103*bind
 const twist=-.19-.146*cross+.089*weight+.16*brace+.12*recoil-.16*counter
 const roll=.087*weight-.072*high+.093*low+.046*recoil
 let lift=-.023-.044*Math.abs(weight)-.059*low-.04*settle-.063*advance
 const sides=[]
 for(const s of [-1,1]){
  const stride=s>0?lead:follow
  const footX=7.42-s*.18-.205*stride,footN=1.64-s*.205-.048*stride
  const planted=footN+(s>0?.673*smoothstep(step,.012,.988):0)
  const air=(s>0?.083*Math.sin(Math.PI*step):0)+.066*Math.sin(Math.PI*stride)
  const ankle=V(x-footX,.083+surfaceHeight(footX,planted)-floor+air,planted-n)
  const hip=V(.097*s,.84,0)
  lift=Math.min(lift,ankle.y+Math.sqrt(.772**2-(hip.x-ankle.x)**2-ankle.z**2)-hip.y)
  const pitch=air*(.74+(s>0&&step>0?(1-2*step)*(t<7.51?3.29:-3.29):.42))
  sides.push({s,hip,ankle,pitch,pivot:s*.16+.104*stride})
 }
 for(const side of sides){
  const {s,hip,ankle}=side
  hip.y+=lift
  side.knee=hinge(hip,ankle,.4,.375,V(.29*s,0,1))
  const shoulder=side.shoulder=V(s*.177,.357,0).applyEuler(new T.Euler(lean,twist,roll))
  shoulder.y+=1.04+lift
  if(s<0){
   const recover=cue(t,5.82,6.23,6.45,6.87)
   const depth=1.609-.21*advance-.135*brace+.044*low-.01*recover+.097*recoil
   const face=Math.max(depth-3.65,point.z+.002)
   const hand=side.hand=V(-.193-.165*cross-.208*bind+.204*high+.243*middle+.226*low-.096*recover-.103*advance,
    1.17-.165*salute+.336*high+.284*middle-.116*low+.264*recover+.052*recoil, -n-face-.082)
   // The grip yields first. As the point clears, let the board rock
   // about the wrist. Reserve the full swept radius before tipping it.
   const give=smoothstep(face-point.z,.002,.104)
   side.normal=V(1.04*kickX*give,kickY*give,1).normalize()
   side.boss=hand.clone().addScaledVector(side.normal,.082)
   side.wrist=hand
  }else{
   // Keep the second blade outside the passing point during a block.
   const ready=cue(t,.3,.89,6.64,7.54)
   const blade=V(.22+.19*brace,.76+.38*ready,.69-.36*ready).normalize()
   // Angle slightly inwards. Resolve the wrist from the boss target
   // using the same grip-to-tip offset as the trainee's blade.
   blade.lerp(V(-.155,.058+.12*recoilBlade,1).normalize(),counter).normalize()
   blade.lerp(V(.045,.996,.08),salute).normalize()
   // Offer the point from outside the heater, then draw it back
   // before the next cut. The feet hold their ground throughout.
   blade.lerp(V(.015,.234,1).normalize(),feint).normalize()
   side.rotation=new T.Quaternion().setFromUnitVectors(up,blade)
   side.wrist=V(.37+.084*brace,1.009+lift+.169*ready-.073*recoil,.253+.059*ready)
   side.wrist.lerp(V(.15,1.337,.361),salute)
   side.wrist.lerp(V(.403,1.323,.419),feint)
   const offset=V(.011,.018,.055).applyQuaternion(side.rotation)
   const contact=V(x-target.x,target.y-floor,-n-target.z-.052)
   contact.addScaledVector(blade,-.855-.09*recoilBlade).sub(offset)
   side.wrist.lerp(contact,counter)
   side.hand=offset.add(side.wrist)
   side.tip=side.hand.clone().addScaledVector(blade,.855)
   if(counter){
    // Turn the knuckles out and bring the guard below the point.
    // Hold the blunted tip on its original line through the rebound.
    const turn=cue(t,7.15,7.47,7.566,7.834)
    blade.y+=.141*counter
    blade.normalize()
    side.hand.copy(side.tip).addScaledVector(blade,-.855)
    side.rotation.setFromUnitVectors(up,blade)
    side.rotation.multiply(new T.Quaternion().setFromAxisAngle(up,1.65*turn))
    side.wrist.copy(side.hand).sub(V(.011,.018,.055).applyQuaternion(side.rotation))
   }
   crossSwords(time,root,side,-1)
  }
  const pole=s<0?V(-1,-.69+4.2*Math.max(0,side.wrist.y-1.215),-.875):V(.59,-1,-.37)
  const elbow=side.elbow=hinge(shoulder,side.wrist,Math.hypot(.071,.295,.025),
   s<0?Math.hypot(.018,.316,.098):Math.hypot(.06,.098,.233),pole)
  side.upper=elbow.clone().sub(shoulder).normalize()
  side.forearm=side.wrist.clone().sub(elbow).normalize()
 }
 return {sides,lift,lean,twist,roll,turn:-.065+.17*brace+.47*kickX,nod:.33*kickY+.208*bow-.084*high+.185*low+.094*settle}
}
