import {axis,span,plan} from './model.js'

// A short acceleration, level travelling speed and a matching brake.
export function distanceFraction(phase,seconds){
 const ramp=Math.min(.84,seconds*.23)
 const near=Math.min(phase,seconds-phase)
 const d=Math.max(0,near)
 const f=(d<ramp?d*d/(2*ramp):d-ramp/2)/(seconds-ramp)
 return phase<seconds/2?f:1-f
}

// Pass behind the lesson and the widest part of the moving shot.
// Keep the length, heading and step times of the original walk.
export const walkerPath={frame:{x:2.62,y:2.2},end:{x:3.30,y:9.81},seconds:9.8,rest:2.9,offset:0}
export function progress(time,seconds,rest){
 const leg=seconds+rest,u=time%(2*leg)
 const f=distanceFraction(u%leg,seconds)
 return u<leg?f:1-f
}

// Distances refer to the same gate and curtain frames as castle.js.
// Keep the two beats on bay 7 either side of the flanking turret.
const gate=axis(plan.gate)[0].sub(0,0,-Math.PI/2)
export const sentry={frame:gate.sub(.45,1.08),end:gate.sub(.45,-1.08),floor:9.239,
 id:'guard',seconds:3.6,rest:4.5,offset:3.35,coat:0x85442b,scale:1}

function curtain(id,bay,from,to,seconds,rest,offset,coat,scale,bow){
 const [wall,length]=span(plan.ward[bay],plan.ward[bay+1])
 const at=f=>wall.sub((f-.5)*length,-.75)
 // Plank tops are 5 mm above the stone coping. Face the ditch at turns.
 return {id,frame:at(from),end:at(to),floor:13.625+bay*.003,seconds,rest,offset,
  coat,scale,bow,outward:1,bay}
}
export const ramparts=[
 {id:'lookout',frame:gate.sub(-1.15,0),end:gate.sub(1.15,0),floor:16.5485,
  seconds:3.9,rest:4.8,offset:5.95,coat:0x435f74,scale:.975,outward:-1},
 curtain('archer',8,.17,.79,7.8,4.2,3.9,0x4d6540,.956,true),
 curtain('bowman',7,.10,.52,10.7,5.4,9.8,0x865f2e,1.015,true),
 curtain('sentry',7,.84,.946,3.45,5.6,8.5,0x623035,1.035,false)
]
