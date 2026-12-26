import * as T from 'three'
import {surfaceHeight} from './land.js'
import {pressureTime,practiceDuration,cycle,bindWeight,crossSwords,cuts,shock} from './drill.js'
import {cue} from './gestures.js'
import {pressure} from './pressure.js'

export const partner={id:'partner',coat:0x88352a}
const V=(...p)=>new T.Vector3(...p)
const up=V(0,1,0)
const {smoothstep}=T.MathUtils

// Incoming weight, then the torso, then the free arm. Tangents use
// the marks on both sides of a beat so passing a mark never forces
// a stop. Settle only at the authored beginning and end of a phrase.
function phrase(keys){
 const last=keys.length-1
 const speed=keys.map((a,i)=>a.map((_,j)=>!i||i===last?0:
  (keys[i+1][j]-keys[i-1][j])/(keys[i+1][0]-keys[i-1][0])))
 return t=>{
  let i=0
  while(i+1<last&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0]
  const f=T.MathUtils.clamp((t-a[0])/dt,0,1),g=1-f
  return a.map((v,k)=>v+(b[k]-v)*f*f*(3-2*f)+dt*f*g*(g*speed[i][k]-f*speed[i+1][k]))
 }
}

// Pelvis in ward coordinates, height, lean, winding and bank. The
// instructor pushes off the loaded leg before the other foot moves.
// Continue the recoil into the step instead of returning to centre.
const body=phrase([
 [0,7.42,1.64,-.023,.056,-.19,0],
 [.36,7.462,1.687,-.067,.093,-.282,.045],
 [.91,7.394,1.631,-.055,.063,-.125,-.054],
 [1.36,7.45,1.657,-.088,.153,.037,-.105],
 [1.57,7.46,1.677,-.063,.178,-.022,-.048],
 [1.83,7.402,1.555,-.104,-.005,.138,.052],
 [2.12,7.357,1.543,-.109,.05,-.085,.076],
 [2.52,7.203,1.542,-.067,.117,-.291,.104],
 [2.92,7.182,1.608,-.052,.078,-.27,-.035],
 [3.31,7.16,1.625,-.08,.096,-.186,-.088],
 [3.601,7.211,1.685,-.059,.171,-.051,-.012],
 [3.86,7.24,1.556,-.101,.032,.056,.089],
 [4.19,7.245,1.524,-.085,.042,-.164,.04],
 [4.61,7.46,1.755,-.105,.164,-.359,-.077],
 [4.94,7.479,1.732,-.049,.046,-.245,-.045],
 [5.36,7.401,1.624,-.082,.085,-.136,.046],
 [5.76,7.445,1.692,-.126,.206,.041,.112],
 [5.99,7.397,1.602,-.154,.114,.166,.158],
 [6.318,7.411,1.601,-.113,.151,-.062,-.027],
 [6.56,7.486,1.542,-.147,-.019,.177,.042],
 [6.94,7.503,1.799,-.094,.081,.093,-.047],
 [7.31,7.383,1.901,-.123,.161,-.201,-.093],
 [7.555,7.331,1.926,-.099,.245,-.361,-.025],
 [7.78,7.414,1.898,-.121,.103,-.272,.073],
 [8.09,7.507,1.789,-.087,-.054,.032,.117],
 [8.45,7.396,1.572,-.105,.121,-.265,-.059],
 [8.87,7.348,1.584,-.064,.068,-.294,-.075],
 [9.23,7.417,1.647,-.035,.041,-.135,.011],
 [9.61,7.463,1.729,-.064,.169,-.097,.03],
 [10.07,7.43,1.659,-.048,.079,-.202,.018],
 [10.58,7.375,1.572,-.08,.011,-.329,-.043],
 [11.12,7.395,1.621,-.055,.122,-.265,-.028],
 [11.5,7.42,1.64,-.023,.056,-.19,0]
])

// Sword-side guard. Wrist and point follow different arcs around
// the heater. Let the blade trail the arm as the body changes lead.
const watch=phrase([
 [0,.37,1.009,.253,.22,.76,.69],
 [.48,.325,1.061,.216,.15,.98,.54],
 [.99,.454,1.233,.289,.342,.94,.22],
 [1.47,.412,1.129,.372,.138,.92,.365],
 [1.915,.38,1.087,.242,.31,.96,.113],
 [2.38,.338,1.054,.273,.073,.95,.45],
 [2.86,.397,1.143,.344,-.1,.87,.549],
 [3.5,.437,1.084,.285,.346,.91,.36],
 [3.983,.326,1.159,.346,.074,.907,.153],
 [4.49,.432,1.126,.209,.263,.851,.61],
 [4.991,.378,1.049,.349,-.059,.904,.455],
 [5.428,.405,1.105,.299,.236,.952,.216],
 [5.891,.459,1.194,.287,.314,.856,.472],
 [6.31,.442,1.145,.227,.475,.796,.38],
 [6.785,.387,1.224,.33,.222,1.01,.129],
 [7.163,.355,1.196,.266,.203,.937,.471],
 [7.642,.405,1.262,.311,.177,.839,.486],
 [8.135,.286,1.039,.395,-.134,.469,.869],
 [8.683,.38,.992,.239,.07,.724,.594],
 [9.264,.15,1.349,.361,.045,.996,.08],
 [9.651,.163,1.306,.382,.089,.985,.036],
 [10.234,.321,1.14,.268,.311,.832,.48],
 [10.852,.29,.949,.298,.103,.603,.819],
 [11.5,.37,1.009,.253,.22,.76,.69]
])

// Gentle one-sided contact blend. Reach the exact plane at a cut,
// but carry velocity through the instant when the wrist yields.
function takeUp(gap,t){
 if(gap<=0)return 0
 return gap*gap/(gap+.111*(1-.93*cue(t,3.66,3.932,4.317,4.62))*(1-smoothstep(gap,.06,.43)))
}
function easeLift(height,cap,width){
 const u=Math.max(0,width-Math.abs(cap-height))
 return Math.min(cap,height)-u*u/(4*width)
}

// Centre of the board in the yard and height above paving. Take
// the high blow, sweep down, then recover to the opposite edge.
const parry=phrase([
 [0,7.613,1.17],[.35,7.618,1.113],[.817,7.534,1.274],
 [1.24,7.46,1.423],[1.537,7.429,1.507],[1.78,7.46,1.552],
 [2.128,7.545,1.36],[2.591,7.53,1.153],[2.984,7.51,1.207],
 [3.275,7.363,1.35],[3.595,7.293,1.451],[3.839,7.32,1.49],
 [4.25,7.38,1.32],[4.67,7.642,1.202],[5.07,7.611,1.254],
 [5.427,7.482,1.113],[5.756,7.409,1.052],[5.96,7.426,1.148],
 [6.327,7.488,1.321],[6.47,7.505,1.369],[6.84,7.699,1.231],
 [7.21,7.576,1.21],[7.64,7.636,1.105],[8.044,7.678,1.233],
 [8.433,7.49,1.163],[9.02,7.538,1.076],[9.56,7.689,1.023],
 [10.047,7.607,1.093],[10.572,7.498,1.213],[11.095,7.562,1.104],
 [11.5,7.613,1.17]
])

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
 const second=time>=cycle
 const bow=cue(t,9.12,9.47,9.56,10.03)
 const high=cue(t,.54,1.44,1.97,2.68)
 const middle=cue(t,2.82,3.43,4.11,4.66)
 const low=cue(t,4.72,5.52,6.52,7.39)
 const brace=high+middle+low
 let recoil=0,settle=0,kickX=0,kickY=0
 for(const [strike,dx,dy] of cuts){
  const d=t-strike
  kickX+=dx*shock(d-.045)*smoothstep(d,.045,.13)
  kickY-=dy*shock(d-.045)*smoothstep(d,.045,.13)
  recoil+=cue(d,0,.145,.19,.42)
  settle+=cue(d,.055,.245,.28,.56)
 }
 // Transfer to the forward foot, advance the rear foot, answer, then
 // withdraw. Both feet have fixed ground targets between their swings.
 // Open the stance to the sword side after the high blow. The
 // trailing boot follows only once the leading foot is planted.
 const lead=cue(t,1.94,2.4,4.55,5.04)
 const follow=cue(t,2.48,2.98,3.99,4.47)
 const step=cue(t,6.758,7.455,7.742,8.41)
 const advance=cue(t,6.692,7.44,7.64,8.448)
 const feint=second?cue(t,2.12,2.61,2.67,3.17):0
 const counter=cue(t,7.07,7.51,7.51,8.147)
 const recoilBlade=cue(t,7.51,7.636,7.666,7.968)
 // Second time through, cover the return from the feint by taking
 // the sword into a high hanging guard instead of dropping the point.
 const hanging=second?cue(t,3.762,4.65,4.73,5.746):0
 const [,east,north,rise,pitchBody,coil,bank]=body(t)
 const x=east+.033*hanging
 const n=north+.021*feint-.045*hanging
 const floor=surfaceHeight(x,n)
 root.position.set(x,floor,-n)
 root.rotation.y=Math.PI
 root.updateMatrix()
 // Crouch behind the incoming line. The heater takes the force first,
 // then the sword shoulder swings round and the head follows the board.
 const load=cue(t,.874,1.371,1.52,1.892)+cue(t,3.031,3.5,3.574,3.89)
  +cue(t,5.241,5.665,5.782,6.054)+cue(t,6.017,6.248,6.32,6.591)
 const lean=pitchBody+.073*feint+.062*bind-.054*hanging
  +.096*load-.092*settle
 const twist=coil-.19*feint-.083*bind+.187*hanging+.12*load+.132*settle
 const roll=bank-.063*feint-.112*hanging-.069*load+.067*settle
 let lift=rise-.011*feint-.019*bind-.057*hanging
 const softness=.003+.037*cue(t,0,.36,11.117,cycle)
 const sides=[]
 for(const s of [-1,1]){
  const stride=s>0?lead:follow
  const footX=7.42-s*.18-.205*stride,footN=1.64-s*.205-.048*stride
  const planted=footN+(s>0?.673*smoothstep(step,.012,.988):0)
  const air=(s>0?.083*Math.sin(Math.PI*step):0)+.066*Math.sin(Math.PI*stride)
  const ankle=V(x-footX,.083+surfaceHeight(footX,planted)-floor+air,planted-n)
  const hip=V(.097*s,.84,0)
  lift=easeLift(lift,ankle.y+Math.sqrt(.772**2-(hip.x-ankle.x)**2-ankle.z**2)-hip.y,softness)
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
   const face=point.z+.002+takeUp(depth-3.65-point.z-.002,t)
   const [,centre,height]=parry(t)
   const hand=side.hand=V(x-centre-.274*bind-.059*hanging,
    height-.051*feint+.07*hanging,-n-face-.082)
   // The grip yields first. As the point clears, let the board rock
   // about the wrist. Reserve the full swept radius before tipping it.
   const give=smoothstep(face-point.z,.002,.198)
   side.normal=V((1.88*kickX-.36*(twist+.19))*give,(1.71*kickY+.41*(lean-.056))*give,1).normalize()
   side.boss=hand.clone().addScaledVector(side.normal,.082)
   side.wrist=hand
  }else{
   // Keep the second blade outside the passing point during a block.
   const [,a,b,c,u,v,z]=watch(t)
   const blade=V(u,v,z).normalize()
   blade.lerp(V(.014,.238,1).normalize(),feint)
   blade.lerp(V(-.235,.327,.919).normalize(),hanging)
   blade.lerp(V(-.155,.058+.12*recoilBlade,1).normalize(),counter).normalize()
   side.rotation=new T.Quaternion().setFromUnitVectors(up,blade)
   side.wrist=V(a,b+lift,c)
   side.wrist.lerp(V(.403,1.323,.419),feint)
   side.wrist.lerp(V(.438,1.53,.27),hanging)
   side.rotation.multiply(new T.Quaternion().setFromAxisAngle(up,1.45*hanging+1.15*feint))
   const offset=V(.011,.018,.055).applyQuaternion(side.rotation)
   const contact=V(x-target.x,target.y-floor,-n-target.z-.052)
   contact.addScaledVector(blade,-.855-.09*recoilBlade).sub(offset)
   side.wrist.lerp(contact,counter)
   side.hand=offset.add(side.wrist)
   side.tip=side.hand.clone().addScaledVector(blade,.855)
   if(counter){
    // Turn the knuckles out and bring the guard below the point.
    // Hold the blunted tip on its original line through the rebound.
    const turn=cue(t,7.211,7.527,7.551,7.952)
    // Glance down the dome while the grip continues forward. On
    // the second pass use the other edge, escaping to the outside.
    const age=t-7.51
    const slide=Math.sin(6.1*age)*cue(age,-.224,-.056,.112,.442)
    const sweep=V((second?.138:-.133)*slide,-.087*slide,0)
    side.tip.add(sweep)
    blade.addScaledVector(sweep,.86)
    blade.y+=.196*counter
    blade.normalize()
    side.hand.copy(side.tip).addScaledVector(blade,-.855)
    side.rotation.setFromUnitVectors(up,blade)
    side.rotation.multiply(new T.Quaternion().setFromAxisAngle(up,1.773*turn))
    side.wrist.copy(side.hand).sub(V(.011,.018,.055).applyQuaternion(side.rotation))
   }
   // Fold at the elbow before the arm straightens on the way out.
   const reach=side.wrist.clone().sub(shoulder)
   const range=reach.length()
   if(range>.511){
    side.wrist.copy(shoulder).add(reach.setLength(.511+.04*Math.tanh((range-.511)/.04)))
    side.hand.copy(side.wrist).add(V(.011,.018,.055).applyQuaternion(side.rotation))
    side.tip.copy(side.hand).addScaledVector(blade,.855)
   }
   crossSwords(time,root,side,-1)
  }
  const turn=side.wrist.y-1.215
  const fold=Math.max(0,turn)+Math.max(0,.04-Math.abs(turn))**2/.16
  const pole=s<0?V(-1,-.69+4.2*fold,-.875):V(.59,-1,-.37)
  const elbow=side.elbow=hinge(shoulder,side.wrist,Math.hypot(.071,.295,.025),
   s<0?Math.hypot(.018,.316,.098):Math.hypot(.06,.098,.233),pole)
  side.upper=elbow.clone().sub(shoulder).normalize()
  side.forearm=side.wrist.clone().sub(elbow).normalize()
 }
 return {sides,lift,lean,twist,roll,turn:-.065+.176*brace+.34*kickX+.26*(twist+.19),nod:.27*kickY+.18*bow-.084*high+.185*low+.146*settle-.076*load+.16*roll}
}
