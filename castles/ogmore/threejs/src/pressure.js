import * as T from 'three'
import {surfaceHeight} from './land.js'

export const pressureHits=[{t:1.74,kind:'buckler'},{t:3.3,kind:'bind'},{t:5.24,kind:'heater'}]
const V=(...v)=>new T.Vector3(...v)
const up=V(0,1,0)
const {sin,cos,PI,hypot}=Math
const {smoothstep,lerp}=T.MathUtils

// Fit a cubic spline through the marks with continuous acceleration.
// In particular a change of direction in one component should not
// stop every joint on that frame. Both guard endpoints have zero speed.
export function track(keys){
 const last=keys.length-1
 const slopes=keys.map(row=>row.map(()=>0))
 const ratio=[0]
 for(let i=1;i<last;i++){
  const a=keys[i-1],b=keys[i],c=keys[i+1]
  const l=b[0]-a[0],r=c[0]-b[0],pivot=2*(l+r)-r*ratio[i-1]
  ratio[i]=l/pivot
  for(let j=1;j<b.length;j++)
   slopes[i][j]=(3*(r*(b[j]-a[j])/l+l*(c[j]-b[j])/r)-r*slopes[i-1][j])/pivot
 }
 for(let i=last-1;i>0;i--)
  for(let j=1;j<slopes[i].length;j++)slopes[i][j]-=ratio[i]*slopes[i+1][j]
 return t=>{
  let i=0
  while(i+1<last&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0]
  const f=T.MathUtils.clamp((t-a[0])/dt,0,1),g=1-f
  return a.map((v,j)=>lerp(v,b[j],f*f*(3-2*f))+f*g*dt*(g*slopes[i][j]-f*slopes[i+1][j]))
 }
}

// Round a reach limit from below, before the leg locks. The knee
// stays flexed and the pelvis keeps travelling through the step.
export function below(x,limit,width){
 if(!width)return Math.min(x,limit)
 const d=Math.max(0,1-Math.abs(x-limit)/width)
 return Math.min(x,limit)-width*d*d*d*(4-d)/16
}
const ease=u=>u*u*u*(10+u*(6*u-15))
const slide=(t,a,b)=>ease(T.MathUtils.clamp((t-a)/(b-a),0,1))
const carry=(t,a,b,c,d)=>slide(t,a,b)*(1-slide(t,c,d))

// Ward east, north, body heading, hip lift, lean, twist, roll, gaze and
// nod. The instructor passes forward, the pupil retreats and counters.
// Shoulders load before each extension and settle after the feet plant.
const teacher=track([
 [0,7.42,1.64,0,-.023,.056,-.19,0,-.065,0],
 [.47,7.51,1.723,.08,-.091,.095,.06,.082,-.04,.024],
 [1.06,7.323,1.872,.157,-.042,.017,.243,-.072,.007,-.091],
 [1.31,7.304,1.934,.125,-.067,.012,.302,-.142,-.008,-.114],
 [1.78,7.38,2.04,-.114,-.121,.235,-.322,.12,-.124,.09],
 [2.06,7.434,2.135,-.19,-.084,.127,-.14,.047,-.21,.02],
 [2.55,7.418,2.092,-.065,-.06,.036,.146,-.072,-.066,-.097],
 [3,7.346,2.017,.105,-.085,.032,.24,-.11,-.045,-.114],
 [3.32,7.423,2.125,-.084,-.092,.178,-.32,.04,-.105,-.035],
 [3.51,7.438,2.095,-.131,-.147,.24,-.17,.123,-.18,.068],
 [3.95,7.246,1.948,.028,-.076,.082,.084,-.054,-.026,-.069],
 [4.36,7.26,1.901,.047,-.094,-.037,.245,-.08,.09,-.137],
 [4.98,7.143,1.711,-.065,-.113,.112,.152,.081,-.154,.148],
 [5.24,7.214,1.715,.061,-.135,.195,.211,.12,-.126,.24],
 [5.48,7.198,1.599,.074,-.1,-.033,.302,.06,-.082,.112],
 [6.14,7.251,1.584,.12,-.054,.117,.04,-.064,-.008,.069],
 [6.58,7.32,1.666,.064,-.091,.096,-.093,.054,-.1,.043],
 [7.24,7.514,1.725,-.086,-.048,.043,-.239,.082,-.064,-.025],
 [8,7.42,1.64,0,-.023,.056,-.19,0,-.065,0]
])
const student=track([
 [0,7.551,3.735,-.926,.002,.038,.265,-.048,-.19,.03],
 [.36,7.48,3.776,-.745,-.062,.084,.289,-.082,-.107,.046],
 [.96,7.622,3.601,-.39,-.09,.153,.277,.097,-.046,-.06],
 [1.38,7.573,3.69,-.147,-.055,.023,.235,.023,-.228,-.125],
 [1.73,7.518,3.755,-.03,-.099,.148,.292,-.149,-.215,-.058],
 [1.96,7.472,3.887,.034,-.163,-.026,.395,-.094,-.098,.017],
 [2.32,7.485,3.936,-.23,-.052,.035,.217,.022,-.119,-.025],
 [2.84,7.516,3.891,-.348,-.094,.12,-.116,.081,-.079,-.111],
 [3.33,7.553,3.809,-.206,-.071,.166,-.137,.164,-.141,-.08],
 [3.66,7.491,3.751,-.241,-.114,.202,-.15,.117,-.2,.048],
 [4.03,7.342,3.679,-.296,-.069,.108,-.14,-.028,-.024,-.108],
 [4.44,7.372,3.613,-.207,-.043,.001,.33,-.129,-.093,.017],
 [4.85,7.274,3.584,-.045,-.095,.153,.347,-.168,-.049,.209],
 [5.27,7.364,3.457,-.302,-.165,.309,-.289,.104,-.043,.216],
 [5.56,7.415,3.429,-.364,-.12,.192,-.183,.15,-.133,.074],
 [6.07,7.396,3.472,-.094,-.066,.023,.275,-.042,-.067,-.042],
 [6.58,7.313,3.727,-.243,-.102,.128,.296,-.059,.009,.046],
 [7.16,7.56,3.669,-.366,-.061,.087,.143,.073,-.067,.035],
 [8,7.551,3.735,-.926,.002,.038,.265,-.048,-.19,.03]
])
export function pressureTrack(t){
 const [,x,n]=teacher(t)
 return {x,n}
}
export function pressureWaist(t){
 const [,,,yaw,lift]=student(t)
 return {yaw,lift}
}

// Each foot travels between independent world-space marks only during
// its swing. A final step without a mark returns to the captured stance.
const pass=[
 [[1.14,1.64,7.593,2.372,-.11],[3.4,3.91,7.387,2.135,.014],[4.72,5.163,7.367,1.836,.03],[6.43,6.89]],
 [[.49,1.04,7.19,1.86,.15],[3.96,4.5,7.037,1.514,.257],[6.98,7.46]]
]
const yieldSteps=[
 [[1.08,1.63,7.335,4.071,-.267],[3.59,4.07,7.152,3.844,-.358],[5.38,5.81,7.115,3.593,-.39],[6.24,6.66]],
 [[.38,.89,7.78,3.411,-.014],[1.84,2.31,7.68,3.706,.069],[2.88,3.36,7.633,3.488,.119],[4.61,5.19,7.535,3.089,-.014],[5.86,6.2,7.493,3.358,.03],[6.72,7.23]]
]
function stride(t,root,base,side,steps){
 const first=side.ankle.clone().applyMatrix4(base.matrix)
 const angle=base.rotation.y+side.pivot
 let x=first.x,n=-first.z,pivot=angle,air=0,pitch=0
 for(const [a,b,east=first.x,north=-first.z,yaw] of steps){
  if(t<a)break
  const f=slide(t,a,b)
  const along=(east-x)*sin(pivot)-(north-n)*cos(pivot)
  const length=hypot(east-x,north-n)
  // Roll the toe off the gravel before each swing, then present the
  // heel. Reverse the roll on a retreat. Both settle flat on contact.
  air=(.039+Math.min(.033,length*.064))*sin(f*PI)
  pitch=air*(.65+3.53*(1-2*f)*T.MathUtils.clamp(along/.228,-1,1))
  x=lerp(x,east,f)
  n=lerp(n,north,f)
  pivot=lerp(pivot,yaw===undefined?angle:yaw+(base.rotation.y>2?PI:0),f)
 }
 const ankle=V(x-root.position.x,.083+surfaceHeight(x,n)-root.position.y+air,-n-root.position.z)
 ankle.applyAxisAngle(up,-root.rotation.y)
 return {s:side.s,pitch,hip:V(.097*side.s,.84,0),ankle,pivot:pivot-root.rotation.y}
}

// Hand marks relative to the waist, in lane axes. Wrist angles travel
// over the head for the opening cut and below the waist for the riposte.
// Fit the grip through the contact itself. A moving shield supplies
// the normal constraint on approach and release, but it never drags
// the wrist across the face of the board. Build after terrain setup.
function mark(sign,az,el){
 const t=pressureHits[sign<0?0:2].t
 const [,x,n,heading]=(sign>0?student:teacher)(t)
 const [,u,v]=(sign>0?teacher:student)(t)
 const {hand,normal}=shield(t,-sign,p=>p)
 hand.addScaledVector(normal,sign<0?.135:.085).applyAxisAngle(up,PI)
 hand.add(V(sign*(u-x),surfaceHeight(u,v)-surfaceHeight(x,n),sign*(n-v)))
 const blade=V(sin(az)*cos(el),sin(el),cos(az)*cos(el))
 const q=new T.Quaternion().setFromUnitVectors(up,blade.clone().applyAxisAngle(up,-heading))
 const offset=V(.011,.018,.055).applyQuaternion(q).applyAxisAngle(up,heading)
 return [t,...hand.addScaledVector(blade,-.855).sub(offset).toArray(),az,el]
}
let overhead,riposte
function highCut(){
 return overhead??=track([
  [0,.37,.986,.253,.309,.807],
  [.66,.388,1.312,.359,.175,1.25],
  [1.19,.336,1.653,.135,-.177,2.381],
  [1.415,.267,1.722,.279,-.159,1.913],
  mark(-1,-.084,-.063),
  [1.98,.345,1.39,.349,.151,.144],
  [2.35,.454,1.215,.321,.585,.659],
  [2.84,.354,1.425,.253,.647,1.396],
  [3.3,.082,1.366,.343,.026,.626],
  [3.84,.128,1.296,.39,.057,.432],
  [4.28,.444,1.126,.341,.745,.108],
  [4.99,.382,1.321,.198,.247,1.619],
  [5.38,.423,1.408,.156,.458,1.268],
  [6.08,.355,1.094,.428,.243,.354],
  [6.94,.325,1.19,.345,-.093,.846],
  [8,.37,.986,.253,.309,.807]
 ])
}
function lowCut(){
 return riposte??=track([
  [0,.286,1.01,.236,-.404,.429],
  [.78,.345,1.267,.384,.124,1.182],
  [1.48,.423,1.091,.315,.404,.637],
  [1.91,.409,1.033,.188,.632,.178],
  [2.57,.343,1.255,.346,.454,.788],
  [3.03,.218,1.473,.282,.179,1.68],
  [3.35,.034,1.304,.349,.106,.638],
  [3.81,.023,1.342,.377,.052,.577],
  [4.31,.337,1.582,.185,.504,1.726],
  [4.736,.498,1.152,.147,1.214,.551],
  [4.893,.466,1.082,.206,1.061,.278],
  mark(1,-.065,-.052),
  [5.571,.345,1.062,.309,.138,-.31],
  [6.16,.439,1.178,.282,.534,.961],
  [6.87,.309,1.119,.352,.282,1.11],
  [7.75,.16,1.025,.266,-.611,.552]
 ])
}

function shield(t,sign,local,stem){
 const high=carry(t,1.09,1.57,1.93,2.46),low=carry(t,4.62,5.02,5.54,6.17)
 const open=carry(t,2.49,3.19,3.97,4.46)
 const guard=sign>0?V(-.32-.111*open-.046*low,1.263+.163*open,.395-.102*open):
  V(-.28-.166*open-.045*high,1.233-.158*open-.126*high,.357-.085*open)
 const w=sign>0?high:low
 const recoil=sign>0?carry(t,1.74,1.855,1.91,2.196):carry(t,5.24,5.375,5.42,5.764)
 const hand=local(guard.lerp(sign>0?V(-.302,1.497-.054*recoil,.354-.069*recoil):
  V(-.326,1.066-.032*recoil,.376-.064*recoil),w))
 const normal=local(V(-.252,.087,1).lerp(sign>0?V(-.071,.171+.074*recoil,1):V(.054,-.061,1),w)).normalize()
 // On a free arm the board trails the turn of the shoulder. Set the
 // guard against the oncoming blade before impact.
 if(stem){
  const {lift,bank,twist,lean}=stem
  const free=1-w
  hand.addScaledVector(V(.22*twist-.12*bank,.48*(lift+.08)-.14*bank,.21*lean-.15*twist),free)
  normal.addScaledVector(V(.38*twist,-.47*lean+.36*bank,0),free).normalize()
 }
 return {hand,normal}
}

function weapon(t,root,sign,local){
 const [,east,y,z,az,el]=(sign>0?lowCut():highCut())(t)
 const wrist=local(V(east,y,z))
 const blade=local(V(sin(az)*cos(el),sin(el),cos(az)*cos(el)))
 const rotation=new T.Quaternion().setFromUnitVectors(up,blade)
 const offset=()=>V(.011,.018,.055).applyQuaternion(rotation)
 const relative=v=>v.sub(root.position).applyAxisAngle(up,-root.rotation.y)
 // Solve from the moving face of the opposing shield during the cut.
 // Stop clear of the domed buckler and the painted face of the heater.
 const strike=pressureHits[sign<0?0:2].t
 const age=t-strike,hit=carry(age,-.139,-.013,.015,.18)
 if(hit){
  const [,x,n]=(sign<0?student:teacher)(t)
  const {hand,normal}=shield(t,-sign,v=>v)
  const target=hand.addScaledVector(normal,(sign<0?.135:.085)+.077*age*age/(.007+age*age))
  target.applyAxisAngle(up,sign<0?0:PI).add(V(x,surfaceHeight(x,n),-n))
  const correction=relative(target).addScaledVector(blade,-.855).sub(offset()).sub(wrist)
  const axis=local(V(-normal.x,normal.y,-normal.z))
  wrist.addScaledVector(axis,correction.dot(axis)*hit)
 }
 // Catch the two edges in the same vertical plane and run the contact
 // down both blades while the pair step across the yard.
 const bind=sign>0?carry(t,2.84,3.3,3.84,4.335):carry(t,2.77,3.3,3.84,4.277)
 if(bind){
  const f=smoothstep(t,3.3,3.84)
  const reach=.499-.052*f
  const edge=.032-.014*(reach-.075)/.78
  const target=V(7.472-.143*f+sign*(edge+.0006),surfaceHeight(7.4,2.886)+1.661-.154*f,-2.944+.137*f)
  const q=new T.Quaternion().setFromAxisAngle(up,(sign>0?0:PI)-root.rotation.y)
  q.multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),.98+.133*f))
  rotation.slerp(q,bind)
  wrist.lerp(relative(target).addScaledVector(up.clone().applyQuaternion(q),-reach).sub(offset()),bind)
 }
 // Turn the knuckles over as the cut comes down and carry the opposite
 // edge into the bind. Preserve the hand and tip as the wrist turns.
 const turn=sign<0?1.96*carry(t,1.047,1.623,1.977,2.416):1.9*carry(t,4.867,5.213,5.49,5.89)
 const pronation=turn+PI*(sign>0?carry(t,2.593,3.3,3.91,4.68):carry(t,2.441,3.27,3.84,4.51))
 wrist.add(offset())
 rotation.multiply(new T.Quaternion().setFromAxisAngle(up,-pronation))
 wrist.sub(offset())
 return {wrist,rotation}
}

export function pressure(t,root,sign,start){
 const {pose,base,hinge}=start
 const path=sign>0?student:teacher
 const [,x,n,heading,rise]=path(t)
 // The hips start the turn. The chest follows the weight transfer
 // while the head already looks towards the next line of attack.
 const lag=carry(t,0,.26,7.67,8)
 const [,,,,,pitch,twist,roll]=path(t-(sign>0?.044:.058)*lag)
 const [,,,,,,,,gaze,nod]=path(t+(sign>0?.079:.057)*lag)
 const yaw=sign>0?0:PI
 const blend=carry(t,0,.739,7.079,8)
 root.position.set(x,surfaceHeight(x,n),-n)
 root.rotation.y=heading+yaw
 root.scale.setScalar(1)
 root.updateMatrix()
 const local=v=>v.applyAxisAngle(up,-heading)
 const steps=sign>0?yieldSteps:pass
 const sides=pose.sides.map((side,i)=>stride(t,root,base,side,steps[i]))
 let lift=rise
 for(const {hip,ankle} of sides)
  lift=below(lift,ankle.y+Math.sqrt((.773-.009*blend)**2-(hip.x-ankle.x)**2-ankle.z**2)-hip.y,sign>0?.047:.05*blend)
 const lean=lerp(pose.lean,pitch,blend),bank=lerp(pose.roll,roll,blend)
 const chest=new T.Euler(lean,twist,bank,sign>0?'ZXY':'XYZ')
 for(const side of sides){
  const {s,hip,ankle}=side
  const ref=pose.sides[s<0?0:1]
  hip.y+=lift
  side.knee=hinge(hip,ankle,.4,.375,V((sign>0?.14:.29)*s,0,1))
  const shoulder=side.shoulder=V(s*.177,.357,0).applyEuler(chest)
  shoulder.y+=1.04+lift
  const target=s<0?shield(t,sign,local,{lift,bank,twist,lean}):weapon(t,root,sign,local)
  const wrist=side.wrist=ref.wrist.clone().lerp(s<0?target.hand:target.wrist,blend)
  const upper=hypot(.071,.295,.025),lower=s<0?hypot(.018,.316,.098):hypot(.06,.098,.233)
  wrist.sub(shoulder)
  wrist.setLength(below(-below(-wrist.length(),-.137,.03),upper+lower-.003-.005*blend,.04*blend)).add(shoulder)
  const pole=ref.elbow.clone().sub(ref.shoulder).normalize().lerp(V(s*.72,-1,-.573),blend)
  if(s>0)pole.addScaledVector(V(1,0,1),.94*carry(t,2.97,3.228,3.906,4.179))
  const elbow=side.elbow=hinge(shoulder,wrist,upper,lower,pole)
  side.upper=elbow.clone().sub(shoulder).normalize()
  side.forearm=wrist.clone().sub(elbow).normalize()
  if(s<0){
   side.hand=wrist
   side.normal=ref.normal.clone().lerp(target.normal,blend).normalize()
   side.boss=wrist.clone().addScaledVector(side.normal,.082)
  }else{
   side.rotation=ref.rotation.clone().slerp(target.rotation,blend)
   side.hand=V(.011,.018,.055).applyQuaternion(side.rotation).add(wrist)
   side.tip=side.hand.clone().addScaledVector(up.clone().applyQuaternion(side.rotation),.855)
  }
 }
 return {sides,lift,lean,twist,roll:bank,turn:gaze-heading,nod}
}
