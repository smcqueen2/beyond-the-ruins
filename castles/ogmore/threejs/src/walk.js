import {CubicBezierCurve3,Vector3} from 'three'
import {clamp} from './model.js'

// Site coordinates are east, north and elevation in metres. Keep the first
// camera matched across the ruin reveal. The others can hang above the site.
const marks={
 entrance:[[-17.8,-19.82],[-3.4,-6.65,17.2],70],
 ward:[[12.3,0,19.5],[-4.7,4.2,19.1],74,-.15],
 hall:[[7.45,3.1,14.6],[3.4,25.6,12.1],50,.08],
 cellar:[[2.5,4.9,13.7],[16.6,9.6,11.6],59,.1],
 south:[[3.7,3.15,16.3],[13.7,-8.3,11.8],54,.1],
 defences:[[-7.8,-29.8,12.1],[9.55,-16.7,9.6],60,.09],
 turret:[[-31,-4.6,15.8],[-13.4,5.6,15.7],64,-.08],
 stones:[[-32.3,6,10.8],[-40.8,22,4.6],55,.1]
}
const itinerary=Object.keys(marks)

// Each shot has a duration, two spatial Bézier handles and a pitch offset
// in degrees at the crest. Pan separately from movement so the subject can
// stay in view as the camera tracks sideways or pulls back over a wall.
const shots=[
 [11,[-8,-17,30],[10.8,-11,29],-28],    // crane up over the gate, turn to the keep
 [7,[11.6,3.9,19],[10.5,5.4,15.6],-8],  // round the yard to reveal the hall
 [6,[6.2,5.9,13],[4.1,6.7,12.4],-3],    // drop towards the timber lodging
 [6,[2.1,4.1,14.3],[2.9,3.4,15.6],-5],  // swing past the cart to the south range
 [10,[5.8,-9,26],[4.3,-25,27],-30],     // pull out over the curtain and ditch
 [11,[-16,-32,27],[-31,-19,26],-16],    // arc across the approach to the turret
 [8,[-33.4,-.6,20.1],[-35.3,3.9,16],-19] // drift down the bank to the crossing
]
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
function gaze({eye:[x,y,z],aim:[a,b,c]}){
 const r=Math.hypot(b-y,a-x)
 return {yaw:Math.atan2(b-y,a-x),pitch:Math.atan2(c-z,r),r}
}

export function walkStop(key,height,aspect=1){
 const mark=marks[key==='ruins'?'entrance':key]
 if(!mark)return null
 const [[x,y,h],aim,fov,lower=.24]=mark
 const eye=[x,y,h??height(x,y)+1.62]
 // Leave the subject above the reading pane on tall phones.
 const [a,b,c]=aim,r=Math.hypot(a-x,b-y)
 // Stay inside the orbit pitch limit so controls cannot shift the camera on arrival.
 const z=Math.min(eye[2]+.27*r,c-lower*r*ease(clamp((1-aspect)/.44)))
 return {eye,aim:[a,b,z],fov}
}

// Use one timeline in both directions. A speed change affects elapsed time
// only. Easing the whole shot brings movement, pan and lens to rest together.
export function walkRoute(fromKey,toKey,height,aspect=1){
 const a=itinerary.indexOf(fromKey),b=itinerary.indexOf(toKey)
 if(a<0||b<0||Math.abs(a-b)!==1)return null
 const leg=Math.min(a,b),[seconds,p,q,tilt]=shots[leg]
 const start=walkStop(itinerary[leg],height,aspect),end=walkStop(itinerary[leg+1],height,aspect)
 const curve=new CubicBezierCurve3(...[start.eye,p,q,end.eye].map(x=>new Vector3(...x)))
 const first=gaze(start),last=gaze(end),delta=last.yaw-first.yaw
 const pan=Math.atan2(Math.sin(delta),Math.cos(delta))
 function sample(t){
  if(t<=0)return a<b?start:end
  if(t>=seconds)return a<b?end:start
  const u=ease(a<b?t/seconds:1-t/seconds)
  const eye=curve.getPoint(u).toArray()
  const yaw=first.yaw+pan*u
  const pitch=mix(first.pitch,last.pitch,u)+4*u*(1-u)*tilt*Math.PI/180
  const r=mix(first.r,last.r,u)
  const aim=[eye[0]+r*Math.cos(yaw),eye[1]+r*Math.sin(yaw),eye[2]+r*Math.tan(pitch)]
  return {eye,aim,fov:mix(start.fov,end.fov,u)}
 }
 return {seconds,sample,bridge:leg===0||leg===4}
}
