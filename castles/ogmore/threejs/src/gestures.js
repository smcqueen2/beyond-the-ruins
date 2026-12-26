import * as T from 'three'
import {hinge} from './joints.js'

const ease=T.MathUtils.smoothstep
export const cue=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))

// The same scene seconds drive the caller and the answering sentry.
// No timers or accumulated animation state when swapping a distant model.
export function signal(id,seconds){
 const gate=seconds%16.2,wall=seconds%24
 switch(id){
  case 'guard':return cue(gate,.08,.72,1.27,1.98)
  case 'lookout':return cue(gate,1.12,1.84,2.51,3.26)
  case 'archer':return cue(wall,15.76,16.46,17.05,17.76)
  case 'sentry':return cue(wall,17.08,17.8,18.52,19.23)
  default:return 0
 }
}

const shoulder=new T.Vector3(-.177,1.397,0)
const joint=new T.Vector3(-.248,1.102,.025)
const fingers=new T.Vector3(-.23,.786,.123)
const axis=new T.Vector3(1,0,0)
const rotation=new T.Euler()

export function armPose(){
 const upper=new T.Quaternion(),lower=new T.Quaternion()
 const elbow=new T.Vector3(),hand=new T.Vector3(),base=new T.Vector3()
 const armShift=new T.Vector3(),sleeveShift=new T.Vector3(),bend=new T.Quaternion()
 function solve(arc,lift,sway,raise,clock,curl=0,twist=0){
  // Rotate the upper arm at the shoulder and then the forearm at the
  // moving elbow. The fingers inherit both transforms.
  const flex=curl+.105+.075*Math.cos(clock*2.35)
  const wave=raise*Math.sin(clock*6.1)
  upper.setFromEuler(rotation.set(-arc*1.47+.055-1.22*raise,0,-.39*raise,'ZXY'))
  lower.copy(upper).multiply(bend.setFromAxisAngle(axis,-flex-1.29*raise+.092*wave))
  base.copy(shoulder)
  base.x+=sway
  base.y+=lift
  base.z+=.177*Math.sin(twist)
  armShift.copy(shoulder).applyQuaternion(upper).negate().add(base)
  elbow.copy(joint).applyQuaternion(upper).add(armShift)
  sleeveShift.copy(joint).applyQuaternion(lower).negate().add(elbow)
  hand.copy(fingers).applyQuaternion(lower).add(sleeveShift)
 }
 // Rotate the existing sleeve onto a two-link solution, preserving its
 // twist as the hand leaves the walking arc to check the bowstring.
 function touch(target,weight){
  const goal=hand.clone().lerp(target,weight)
  goal.z+=.17*Math.sin(weight*Math.PI)
  const pole=elbow.clone().sub(base).lerp(new T.Vector3(-.51,-1,-.46),weight)
  const jointAt=hinge(base,goal,shoulder.distanceTo(joint),joint.distanceTo(fingers),pole)
  const align=(bone,from,to)=>bone.premultiply(bend.setFromUnitVectors(from.normalize(),to.normalize()))
  align(upper,elbow.clone().sub(base),jointAt.clone().sub(base))
  align(lower,hand.clone().sub(elbow),goal.clone().sub(jointAt))
  armShift.copy(shoulder).applyQuaternion(upper).negate().add(base)
  sleeveShift.copy(joint).applyQuaternion(lower).negate().add(jointAt)
  elbow.copy(jointAt)
  hand.copy(goal)
 }
 return {upper,lower,armShift,sleeveShift,elbow,hand,base,solve,touch}
}
