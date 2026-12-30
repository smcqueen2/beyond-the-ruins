import * as T from 'three'
import {fitGrip} from './grip.js'
import {pressure,pressureHits,pressureWaist} from './pressure.js'
import {exchange,openingHits,cuts} from './exchange.js'
import {pupil,master} from './measure.js'
export {instructorTrack} from './measure.js'
export {pressureHits,pressureTrack} from './pressure.js'
export {openingHits,cuts}

export const practice={id:'drill',coat:0x2f5973}
export const cycle=11.5
export const practiceDuration=2*cycle+8
export function pressureTime(time){
 const t=practiceTime(time)-2*cycle
 return t<0?-1:t
}

// All three exchanges now have independent timing in scene seconds.
export function practiceTime(time){
 const t=time%practiceDuration
 return t<0?t+practiceDuration:t
}

export function shock(age){
 if(age<=0||age>=.46)return 0
 return Math.sin(age*32)*Math.exp(-age*8)*(1-T.MathUtils.smoothstep(age,.31,.46))
}

const events=[...openingHits,...pressureHits.map(hit=>({...hit,t:2*cycle+hit.t}))]
export function bladeSpring(time,reply){
 const beat=practiceTime(time)
 for(const {t,kind} of events){
  const age=beat-t
  if(age<0||age>.46)continue
  if(kind==='bind')return .41*shock(age)
  if(kind===(reply?'buckler':'heater'))return shock(age)*.63+shock(age*2.45)*.47
 }
 return 0
}

// Seek directly to the contact, including the moving blade crossings.
export function nextContact(elapsed){
 const offset=practiceTime(elapsed)
 return elapsed-offset+(events.find(hit=>hit.t>offset+.001)?.t??practiceDuration+events[0].t)
}

function waist(time,blue){
 const t=practiceTime(time)
 if(t>=2*cycle)return pressureWaist(t-2*cycle,blue)
 const [,,,yaw,lift]=(blue?pupil:master)(t)
 return {yaw,lift}
}
export function practicePath(t,blue=true){
 const a=waist(t-.05,blue),b=waist(t+.05,blue)
 return {angle:(blue?0:Math.PI)+(a.yaw+b.yaw)*.5,spin:10*(b.yaw-a.yaw),stride:8*(b.lift-a.lift)}
}

const ready=[]
export function unfitted(time,root,hinge,blue){
 const t=practiceTime(time)
 if(t<2*cycle)return exchange(t,root,blue,hinge)
 const index=blue?0:1
 if(!ready[index]){
  const base=new T.Object3D()
  ready[index]={base,hinge,pose:exchange(0,base,blue,hinge)}
 }
 return pressure(t-2*cycle,root,blue?1:-1,ready[index])
}

export function performer(time,root,hinge,blue){
 const pose=unfitted(time,root,hinge,blue)
 fitGrip(practiceTime(time),blue,pose.sides[1],hinge)
 return pose
}

export function exercise(time,root,hinge){
 return performer(time,root,hinge,true)
}
