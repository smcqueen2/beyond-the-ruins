import * as T from 'three'
import {below,track} from './pressure.js'
import {pupil,master} from './measure.js'
import {shoes} from './steps.js'
import {surfaceHeight} from './land.js'

const V=(...xyz)=>new T.Vector3(...xyz)
const up=V(0,1,0)
const {sin,cos,PI,hypot}=Math
const {smootherstep,clamp}=T.MathUtils
const windowAt=(t,a,b,c,d)=>smootherstep(t,a,b)*(1-smootherstep(t,c,d))
const blade=(az,el)=>V(sin(az)*cos(el),sin(el),cos(az)*cos(el))

// The first hand meets the painted board at different heights. The
// reply strikes the boss. Both contacts use the same time as the face,
// observers, blade vibration, practice controls and first-person view.
// Offsets lie in the plane of the heater, east and up in the yard.
export const cuts=[
 [1.54,-.086,.106],[5.78,.061,-.139],[6.35,.099,.129],
 [14.86,-.087,-.061],[17.03,.06,.113],[19.13,-.064,-.142]
]
const replies=[2.68,7.51,12.59]
// Contact begins and ends, crossing height, change of height, initial
// and final blade inclination from upright, then optional lateral travel.
// On the last bind Blue gives ground with the hands, carrying Red's
// blade down and out of the line between their faces.
const binds=[
 [3.67,3.96,1.676,-.14,1.016,1.091],
 [18.14,18.47,1.597,.12,1.073,.915],
 [21.1,21.49,1.749,-.329,.939,1.221,-.125]
]
export const openingHits=[
 ...cuts.map(([t])=>({t,kind:'heater'})),
 ...replies.map(t=>({t,kind:'buckler'})),
 ...binds.map(([t,end])=>({t,end,kind:'bind'}))
].sort((a,b)=>a.t-b.t)

// Off hands in the line of engagement, independently of the sword.
// Set the guard early. The forearm yields before the hips leave the line.
const small=track([
 [0,-.304,1.304,.387],[.55,-.262,1.419,.46],[1.117,-.34,1.364,.371],
 [1.67,-.372,1.217,.295],[2.137,-.297,1.248,.387],[2.58,-.35,1.495,.372],
 [2.68,-.344,1.503,.365],[2.822,-.328,1.448,.284],[3.257,-.414,1.238,.33],
 [3.73,-.434,1.197,.318],[4.367,-.31,1.296,.379],[4.991,-.261,1.443,.414],
 [5.739,-.372,1.272,.303],[6.08,-.331,1.24,.294],[6.548,-.396,1.187,.282],
 [7.029,-.355,1.288,.426],[7.403,-.317,1.487,.39],[7.51,-.31,1.496,.371],
 [7.649,-.273,1.431,.289],[8.178,-.331,1.268,.369],[8.927,-.378,1.116,.326],
 [9.845,-.357,1.144,.3],[10.517,-.307,1.214,.376],[11.38,-.26,1.367,.456],
 [11.936,-.302,1.31,.351],[12.438,-.333,1.138,.381],[12.59,-.344,1.137,.366],
 [12.73,-.311,1.127,.284],[13.31,-.37,1.318,.349],[13.732,-.281,1.363,.418],
 [14.061,-.259,1.573,.397],[14.308,-.304,1.539,.354],[14.915,-.365,1.249,.322],
 [15.471,-.298,1.293,.402],[16.128,-.237,1.467,.283],[16.694,-.302,1.344,.434],
 [17.18,-.382,1.18,.273],[17.798,-.384,1.364,.333],[18.293,-.439,1.273,.264],
 [18.774,-.358,1.289,.346],[19.251,-.343,1.311,.242],[20.15,-.283,1.263,.431],
 [20.63,-.363,1.36,.337],[21.265,-.421,1.151,.309],[21.95,-.325,1.268,.415],
 [22.493,-.287,1.401,.43],[23,-.304,1.304,.387]
])
const board=track([
 [0,-.193,1.17,.319],[.547,-.307,1.123,.384],[1.157,-.275,1.313,.439],
 [1.458,-.249,1.355,.371],[1.54,-.243,1.374,.348],[1.704,-.276,1.364,.264],
 [2.119,-.341,1.214,.391],[2.72,-.408,1.048,.222],[3.261,-.411,1.15,.299],
 [3.838,-.472,1.117,.249],[4.327,-.297,1.234,.374],[5.011,-.311,1.272,.432],
 [5.619,-.263,1.126,.396],[5.78,-.254,1.131,.359],[5.911,-.264,1.112,.298],
 [6.219,-.25,1.299,.366],[6.35,-.25,1.347,.355],[6.502,-.301,1.346,.27],
 [6.989,-.312,1.144,.397],[7.562,-.41,1.051,.247],[8.23,-.311,1.128,.374],
 [9.232,-.298,1.033,.257],[10.059,-.243,1.176,.33],[10.89,-.359,1.269,.357],
 [11.64,-.334,1.163,.419],[12.14,-.324,1.279,.34],[12.718,-.412,1.14,.21],
 [13.35,-.327,1.212,.371],[14.029,-.39,1.105,.267],[14.529,-.277,1.25,.422],
 [14.86,-.266,1.245,.35],[15.032,-.319,1.206,.26],[15.512,-.298,1.251,.401],
 [16.163,-.42,1.108,.225],[16.693,-.345,1.168,.39],[17.03,-.241,1.355,.348],
 [17.201,-.271,1.331,.264],[17.661,-.338,1.176,.397],[18.327,-.47,1.091,.222],
 [18.78,-.334,1.121,.381],[19.13,-.261,1.134,.345],[19.304,-.284,1.106,.259],
 [19.889,-.376,1.184,.321],[20.449,-.337,1.233,.417],[21.297,-.467,1.161,.23],
 [21.903,-.286,1.127,.384],[22.454,-.33,1.252,.362],[23,-.193,1.17,.319]
])

function guard(t,blue){
 const [,x,y,z]=(blue?small:board)(t)
 const [,,,heading,,lean,twist,bank]=(blue?pupil:master)(t)
 const normal=V(-.11+.31*(heading+twist),.09-.27*lean+.31*bank,1).normalize()
 return {hand:V(x,y,z),normal}
}
function origin(path,t){
 const [,x,n]=path(t)
 return V(x,surfaceHeight(x,n),-n)
}
function across(v){return v.set(-v.x,v.y,-v.z)}
// Bake the hilt position through the braced guard. Outside contact,
// both weapons are independent of each other and the opposing shield.
function contact(t,blue){
 const {hand,normal}=guard(t,!blue)
 const centre=across(hand.addScaledVector(normal,blue?.085:.135))
 const other=origin(blue?master:pupil,t).sub(origin(blue?pupil:master,t))
 centre.add(blue?other:across(other))
 const axis=across(normal)
 if(blue){
  const [,dx,dy]=cuts.find(([at])=>at===t)
  const mark=V(dx,dy,0)
  centre.add(mark.addScaledVector(axis,-mark.dot(axis)))
 }
 return {centre,axis}
}
function hit(t,az,el,roll){
 const {centre}=contact(t,!replies.includes(t))
 return [t,...centre.addScaledVector(blade(az,el),-.855).toArray(),az,el,roll]
}

// The grip and sword arc have separate tangents. Azimuth and elevation
// continue through the vertical, allowing a cut to turn over the head.
// Last column rolls the fist about the weapon's long axis.
let blueSword,redSword
function swordTrack(blue){
 if(blue)return blueSword??=track([
  [0,.328,1.12,.346,-.26,.708,.21],
  [.481,.341,1.223,.349,.218,1.071,.02],
  [.958,.397,1.576,.148,.289,2.356,-.21],
  [1.233,.421,1.622,.291,.381,1.763,.34],
  hit(1.54,-.098,-.055,1.46),
  [1.755,.218,1.232,.463,-.236,-.34,1.731],
  [2.141,.397,1.138,.357,.394,.248,.829],
  [2.668,.44,1.07,.193,.706,.624,.316],
  [3.172,.374,1.379,.26,.517,1.459,.016],
  [3.648,.059,1.366,.426,.03,.61,.056],
  [4,.091,1.284,.295,.087,.488,.35],
  [4.421,.324,1.107,.326,.559,-.18,.894],
  [4.986,.379,1.395,.226,.533,1.164,.13],
  [5.356,.513,1.202,.16,1.403,.461,.314],
  hit(5.78,-.05,-.219,1.625),
  [6.1,.266,1.208,.468,.506,.462,.503],
  hit(6.35,.017,.204,1.934),
  [6.572,.264,1.267,.387,-.094,-.229,1.682],
  [7.038,.355,1.236,.401,.323,.593,.283],
  [7.57,.459,1.125,.22,.618,.554,-.14],
  [8.287,.343,1.062,.355,.274,.261,.223],
  [8.941,.27,1.124,.39,-.238,.78,.316],
  [9.493,.208,1.283,.381,-.195,1.212,.158],
  [10.005,.153,1.421,.34,.034,1.543,-.041],
  [10.369,.181,1.398,.339,.099,1.451,-.115],
  [11.123,.303,1.167,.424,.132,.397,.41],
  [11.788,.398,1.289,.288,.354,.972,.082],
  [12.664,.411,1.408,.201,.544,1.232,.03],
  [13.269,.28,1.289,.443,-.054,.213,.646],
  [13.975,.356,1.254,.267,.291,.764,.059],
  [14.441,.457,1.022,.192,1.119,-.106,.629],
  hit(14.86,-.135,.391,1.667),
  [15.179,.223,1.084,.484,-.267,.394,1.291],
  [15.513,.369,1.307,.282,.337,.924,.219],
  [16.139,.48,1.145,.189,.828,.426,.521],
  [16.548,.461,1.548,.219,.548,1.891,.187],
  [16.743,.383,1.623,.309,.335,1.39,.608],
  hit(17.03,-.09,.067,2.142),
  [17.227,.257,1.317,.393,.031,-.248,1.863],
  [17.672,.394,1.384,.329,.421,1.172,.373],
  [18.162,.076,1.302,.423,.094,.534,.056],
  [18.479,.096,1.366,.405,.094,.661,.279],
  [18.832,.389,1.433,.314,.794,.508,1.116],
  hit(19.13,-.135,-.453,2.074),
  [19.399,.231,1.125,.39,-.093,-.548,2.146],
  [19.995,.327,1.144,.348,.287,.293,.624],
  [20.577,.429,1.438,.245,.474,1.341,.077],
  [21.069,.082,1.395,.389,.053,.699,.081],
  [21.5,.081,1.283,.407,.128,.486,.014],
  [22.054,.387,1.203,.362,.478,.267,.519],
  [22.58,.343,1.288,.342,.236,.969,.029],
  [23,.328,1.12,.346,-.26,.708,.21]
 ])
 return redSword??=track([
  [0,.379,1.009,.267,.309,.807,.21],
  [.586,.345,1.186,.393,-.138,.778,.3],
  [1.218,.39,1.341,.285,.457,1.031,.036],
  [1.753,.471,1.167,.186,.831,.542,.34],
  [2.188,.432,1.521,.177,.351,2.201,.032],
  [2.341,.337,1.578,.306,.146,1.713,.448],
  hit(2.68,-.115,-.046,2.071),
  [2.893,.29,1.248,.448,-.193,-.24,1.715],
  [3.288,.362,1.417,.322,.452,1.317,.091],
  [3.661,.086,1.284,.423,.042,.529,-.011],
  [3.969,.083,1.189,.368,.079,.469,.163],
  [4.473,.416,1.393,.229,.546,1.327,.27],
  [4.979,.3,1.277,.43,.114,.352,.36],
  [5.704,.484,1.187,.229,.593,.937,.196],
  [6.194,.384,1.109,.35,.246,.351,.517],
  [6.651,.427,1.239,.267,.428,.887,-.03],
  [7.132,.374,1.593,.204,-.168,2.253,-.1],
  [7.233,.289,1.604,.241,0,1.319,.577],
  hit(7.51,.037,-.093,2.216),
  [7.748,.356,1.267,.446,.261,-.287,1.669],
  [8.221,.404,1.113,.34,.509,.541,.362],
  [8.746,.234,1.291,.414,-.128,1.242,.17],
  [9.242,.146,1.387,.346,.022,1.565,0],
  [9.632,.167,1.351,.36,.103,1.497,.021],
  [10.294,.292,1.128,.411,-.183,.423,.441],
  [10.99,.416,1.25,.308,.251,.914,.141],
  [11.699,.389,1.336,.317,.308,1.093,.115],
  [12.189,.531,1.094,.164,1.473,.434,.381],
  hit(12.59,-.043,.052,2.029),
  [12.826,.238,1.172,.442,-.143,.154,1.948],
  [13.345,.352,1.39,.271,.4,1.318,.207],
  [13.693,.371,1.58,.204,.19,2.046,.059],
  [14.014,.253,1.488,.393,-.014,.416,1.392],
  [14.333,.412,1.482,.243,.354,1.204,.193],
  [14.974,.471,1.177,.241,.567,.621,.212],
  [15.558,.473,1.549,.147,.434,2.294,-.189],
  [15.794,.47,1.633,.289,.424,1.712,.516],
  [16.113,.176,1.277,.528,-.241,-.235,2.363],
  [16.344,.172,1.012,.427,-.244,-.654,1.771],
  [16.694,.393,1.108,.292,.616,.179,.503],
  [17.097,.445,1.272,.309,.396,.796,.219],
  [17.646,.355,1.487,.172,.561,1.561,-.047],
  [18.12,.088,1.226,.413,.036,.513,.078],
  [18.528,.086,1.379,.419,.047,.678,-.068],
  [18.954,.411,1.424,.232,.564,1.149,.125],
  [19.468,.376,1.166,.367,.199,.443,.354],
  [20.025,.289,1.209,.329,-.01,.506,.213],
  [20.579,.354,1.341,.223,.472,1.248,.04],
  [21.114,.093,1.379,.401,.082,.613,.114],
  [21.514,.113,1.26,.4,.075,.473,.036],
  [22.048,.313,1.101,.39,.217,.202,.524],
  [22.661,.421,1.232,.273,.423,1.035,.078],
  [23,.379,1.009,.267,.309,.807,.21]
 ])
}
// On the three quickest descending cuts, take some speed out of the
// swing as the point meets the shield. Let the hand follow through
// over a longer release so the blade does not race down the board.
// The shield, feet and rebound still use scene time.
const hardCuts=[1.54,17.03],hardReplies=[2.68]
function swingTime(t,blue){
 for(const at of blue?hardCuts:hardReplies){
  const age=t-at,x=age/(age<0?.19:.38)
  // Match speed and acceleration at both ends. The last factor has
  // the same slope either side of contact, where swingTime(t) = t.
  if(Math.abs(x)<1)return t-.34*age*(1-x*x)**3*(1+age/.38)
 }
 return t
}
function weapon(t,blue,root,local){
 const [,x,y,z,az,el,roll]=swordTrack(blue)(swingTime(t,blue))
 const hand=V(x,y,z)
 const axis=blade(az,el)
 // Only offset along the normal as the point makes contact. Retain
 // tangential travel across the board through the moment of impact.
 for(const h of openingHits){
  const age=t-h.t
  if(Math.abs(age)>.254||h.kind!==(blue?'heater':'buckler'))continue
  const {hand:board,normal}=guard(t,!blue)
  // A long approach and a shorter rebound. Start letting the elbow
  // bend before the fight reaches the end of its range.
  const clearance=.084+.176*(1-smootherstep(age,-.091,.052))
  const distance=(blue?.085:.135)+clearance*age*age/(.019+age*age)
  const goal=across(board.addScaledVector(normal,distance))
  const other=origin(blue?master:pupil,t).sub(root.position)
  goal.add(blue?other:across(other))
  const n=across(normal)
  const delta=goal.sub(hand).addScaledVector(axis,-.855).dot(n)
  hand.addScaledVector(n,delta*windowAt(age,-.195,-.017,.049,.254))
 }
 const rotation=new T.Quaternion().setFromUnitVectors(up,local(axis))
 let pronation=roll
 local(hand)
 let join=0,bindRoll=0
 for(const [a,b,h,fall,start,end,slide=0] of binds){
  // Start turning the fist before the hands converge. The instructor
  // leads the turn. Both return to the authored bevel during contact
  // and finish unwinding before the next shield approach.
  const wide=windowAt(t,a-.62,a,b,b+.44)
  if(!wide)continue
  join=windowAt(t,a-.32,a,b,b+.343)
  // Extra local roll in radians. The weapon uses negative pronation.
  bindRoll=(roll-PI)*(wide-join)*(blue?.45:.66)
  if(!join)break
  const f=smootherstep(t,a,b),angle=start+(end-start)*f
  // Slide across the bevel, widening the gap between the hands on
  // release. Follow the midpoint as the fighters pass one another.
  const p=origin(pupil,t),m=origin(master,t)
  const reach=.456+.033*f
  const edge=.032-.014*(reach-.075)/.78
  const target=p.lerp(m,.5).add(V(slide*f+(blue?1:-1)*(edge+.0006),h+fall*f,0))
  const turn=new T.Quaternion().setFromAxisAngle(up,(blue?0:PI)-root.rotation.y)
  turn.multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),angle))
  target.sub(root.position).applyAxisAngle(up,-root.rotation.y)
  hand.lerp(target.addScaledVector(up.clone().applyQuaternion(turn),-reach),join)
  // Both knuckle lines turn up under the crossed swords. Keep the
  // blade's bevel in its plane even as the hands turn underneath it.
  rotation.slerp(turn,join)
  pronation+=join*(PI-pronation)
  break
 }
 rotation.multiply(new T.Quaternion().setFromAxisAngle(up,-pronation))
 return {wrist:hand.sub(V(.011,.018,.055).applyQuaternion(rotation)),rotation,join,bindRoll}
}

// The camera, contact sampling and each level of detail call this exact
// pose independently. No previous-frame state or contact-triggered timers.
export function exchange(t,root,blue,hinge){
 const path=blue?pupil:master
 const [,x,n,heading,rise]=path(t)
 const phase=windowAt(t,0,.39,22.59,23)
 const [,,,,,lean,twist,roll]=path(t-phase*(blue?.037:.046))
 const [,,,,,,,,gaze,nod]=path(t+phase*(blue?.061:.074))
 root.position.set(x,surfaceHeight(x,n),-n)
 root.rotation.y=heading+(blue?0:PI)
 root.scale.setScalar(1)
 root.updateMatrix()
 const local=v=>v.applyAxisAngle(up,-heading)
 const sides=shoes(t,root,blue)
 let lift=rise
 for(const {hip,ankle} of sides){
  const limit=Math.sqrt(.764**2-(ankle.x-hip.x)**2-ankle.z**2)
  lift=below(lift,ankle.y+limit-hip.y,.054)
 }
 const chest=new T.Euler(lean-.025,twist,roll)
 const shield=guard(t,blue)
 const grip=weapon(t,blue,root,local)
 for(const side of sides){
  const {s,hip,ankle}=side
  hip.y+=lift
  side.knee=hinge(hip,ankle,.4,.375,V((blue?.14:.29)*s,0,1))
  const shoulder=side.shoulder=V(s*.177,.357,0).applyEuler(chest)
  shoulder.y+=1.04+lift
  const wrist=side.wrist=s>0?grip.wrist:local(shield.hand)
  const upper=hypot(.071,.295,.025),lower=s<0?hypot(.018,.316,.098):hypot(.06,.098,.233)
  wrist.sub(shoulder)
  const range=below(-below(-wrist.length(),-.15,.042),upper+lower-.01,.044)
  wrist.setLength(range).add(shoulder)
  // Aim the point of the elbow away from the ribs. Bring it forward
  // between the guards to hold the crossed blades without locking.
  const pole=s>0?V(.84+grip.join*.47,-1,-.43+grip.join*.62):V(-.91,-1,-.51)
  const elbow=side.elbow=hinge(shoulder,wrist,upper,lower,pole)
  side.upper=elbow.clone().sub(shoulder).normalize()
  side.forearm=wrist.clone().sub(elbow).normalize()
  if(s<0){
   side.normal=local(shield.normal)
   side.hand=wrist
   side.boss=wrist.clone().addScaledVector(side.normal,.082)
  }else{
   side.rotation=grip.rotation
   side.bindRoll=grip.bindRoll
   side.hand=V(.011,.018,.055).applyQuaternion(side.rotation).add(wrist)
   side.tip=side.hand.clone().addScaledVector(up.clone().applyQuaternion(side.rotation),.855)
  }
 }
 return {sides,lift,lean,twist,roll,turn:gaze-heading,nod}
}
