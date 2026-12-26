import {CatmullRomCurve3,Vector3} from 'three'
import {axis,clamp,plan} from './model.js'

// Camera marks and sightlines in the site plan's east, north, elevation
// coordinates. Only the guide uses them. Gallery photographs can still
// be taken from the original raised viewpoints.
const marks={
 entrance:[[-17.8,-19.82],[-3.4,-6.65,17.2],70],
 ward:[[5.8,7.1],[-2.3,6.65,16.6],76],
 hall:[[5.2,10.6],[3.25,23.3,11.97],63],
 cellar:[[6.35,6.8],[15.35,9.1,11.66],64],
 south:[[6.5,-4.2],[13.45,-7.25,11.45],66],
 defences:[[-6.65,-26.2],[8.1,-14.2,11.35],58],
 turret:[[-24.6,-5.75],[-14.32,5.05,16.3],68],
 stones:[[-34.6,9.35],[-39.45,18.7,5.22],54]
}
const itinerary=Object.keys(marks)

// Pass to the watchman's left (towards the keep). Follow the same
// planks coming back out of the ward. The outside path to the river
// leaves through the stockade opening instead of cutting through it.
const crossing=[[-14,-16.54],[-10,-13.02],[-7.4,-10.23],[-4.72,-7.6],
 [-1.5,-5.22],[.85,-3.57]]
const lanes=[
 [...crossing,[2.4,-2.04],[3.92,.34],[4.39,3.18],[4.81,5.12]],
 [[5.86,8.45]],
 [[5.84,9.12]],
 [[4.99,5.81],[4.37,3.37],[3.91,.5],[2.25,-1.97],[2,-3.9],[3.8,-4.92]],
 [[3.89,-4.81],...crossing.slice().reverse(),[-16.96,-19.63],[-17.05,-21.96],[-13.3,-24.56]],
 [[-12.84,-23.53],[-17.49,-20.81],[-19.4,-16.39],[-22.7,-10.68]],
 [[-22.7,-10.68],[-19.4,-16.39],[-18.34,-20.29],[-21.15,-27.34],
  [-30,-43.5],[-33.7,-48.65],[-37.65,-48.62],[-42.4,-41.14],[-47.43,-33.84],
  [-50.22,-26],[-51,-20],[-49.1,-14.83],[-44.83,-7.31],[-40.48,-2.68],
  [-36.82,4.22],[-36.1,8.65]]
]
const [deck,span]=axis(plan.bridge)
const eyeLevel=1.62,pace=1.48,ramp=.82
const smooth=t=>{const p=clamp(t);return p*p*(3-2*p)}
const mix=(a,b,t)=>a+(b-a)*t
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
function gaze({eye:[x,y,z],aim:[a,b,c]}){
 return {yaw:Math.atan2(b-y,a-x),pitch:Math.atan2(c-z,Math.hypot(b-y,a-x))}
}

export function walkStop(key,height,aspect=1){
 const mark=marks[key==='ruins'?'entrance':key]
 if(!mark)return null
 const [[x,y],aim,fov]=mark
 const eye=[x,y,height(x,y)+eyeLevel]
 // Leave the feature above the controls in a tall phone viewport.
 // Use the same sightline at both ends of a walk and when jumping.
 const [a,b,c]=aim,r=Math.hypot(a-x,b-y)
 const z=Math.max(eye[2]-.24*r,c-.24*r*smooth((1-aspect)/.44))
 return {eye,aim:[a,b,z],fov}
}

// The ditch terrain continues *under* the lifting span. Follow the
// wooden approach, level deck and gate paving, then step down to earth.
function floor(x,y,height,bridge){
 const z=height(x,y)
 if(!bridge)return z
 const u=(x-deck.x)*deck.c+(y-deck.y)*deck.s
 const across=(y-deck.y)*deck.c-(x-deck.x)*deck.s
 if(u< -span/2||u>11.2||Math.abs(across)>1.4)return z
 return mix(9.243+Math.min(0,u+3)*.113,z,smooth((u-10.28)/.92))
}

/** Adjacent stops only. Sample in walking seconds, independent of the
 * renderer and household clocks. A change of speed need only affect dt. */
export function walkRoute(fromKey,toKey,height,aspect=1){
 const a=itinerary.indexOf(fromKey),b=itinerary.indexOf(toKey)
 if(a<0||b<0||Math.abs(a-b)!==1)return null
 const leg=Math.min(a,b),bridge=leg===0||leg===4
 const start=walkStop(fromKey,height,aspect),end=walkStop(toKey,height,aspect)
 const points=[marks[fromKey][0],...(a<b?lanes[leg]:lanes[leg].slice().reverse()),marks[toKey][0]]
 const curve=new CatmullRomCurve3(points.map(([x,y])=>new Vector3(x,y,0)))
 curve.arcLengthDivisions=points.length*48
 const length=curve.getLength()
 const at=d=>curve.getPointAt(clamp(d/length))
 const ground=p=>floor(p.x,p.y,height,bridge)
 const look=d=>bearing(at(d-.55),at(d+1.22))
 const first=gaze(start),last=gaze(end)
 const depart=turn(first.yaw,look(0)),arrive=turn(look(length),last.yaw)
 // Allow enough time to turn round on the spot before stepping away,
 // and to look up at the next feature as the last step comes to rest.
 const opening=.72+Math.abs(depart)*.6,closing=.84+Math.abs(arrive)*.6
 const delay=Math.max(0,opening-.94),travel=length/pace+ramp
 const seconds=delay+travel+Math.max(0,closing-1.22)
 const advance=t=>t<ramp?t*t/(2*ramp):t-ramp/2
 function sample(t){
  if(t<=0)return start
  if(t>=seconds)return end
  const u=Math.max(0,Math.min(t-delay,travel))
  const d=u<travel/2?pace*advance(u):length-pace*advance(travel-u)
  const foot=at(d),heading=look(d)
  const stride=Math.PI*d/.74,weight=smooth(Math.min(u,travel-u)/ramp)
  const sway=.018*Math.sin(stride)*weight
  // Smooth the terrain between footfalls. Keep the horizon level.
  const z=.5*ground(foot)+.25*(ground(at(d-.48))+ground(at(d+.48)))
  const eye=[foot.x-sway*Math.sin(heading),foot.y+sway*Math.cos(heading),
   mix(ground(foot),z,weight)+eyeLevel-.014*Math.cos(2*stride)*weight]
  const leaving=1-smooth(t/opening),settling=1-smooth((seconds-t)/closing)
  let yaw=heading-depart*leaving+arrive*settling
  let pitch=mix(mix(-.047,first.pitch,leaving),last.pitch,settling)
  // A glance into the training yard on emerging from the passage.
  // Outside, glance left over the water as the path bends.
  if(a===0){
   const glance=smooth((length-d-2)/3)*smooth((d-length+10)/3.6)
   yaw-=.87*glance
   pitch-=.045*glance
  }
  if(a===6){
   const glance=smooth((length-d-9)/6)*smooth((d-length+25)/5)
   yaw+=.65*glance
  }
  const aim=[eye[0]+8*Math.cos(yaw),eye[1]+8*Math.sin(yaw),eye[2]+8*Math.tan(pitch)]
  return {eye,aim,fov:mix(mix(65,start.fov,leaving),end.fov,settling)}
 }
 return {seconds,sample,bridge}
}
