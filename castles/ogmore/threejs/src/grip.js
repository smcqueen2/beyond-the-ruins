import * as T from 'three'

// Offline fit to the two sword arms. Each row contains one second of
// cubic B-spline controls, alternating elbow swivel and axial grip roll
// in milliradians at 8 Hz. Edge-on blade binds carry zero roll correction.
// End controls return the bones to their starting pose on a loop or seek.
import controls from './grip-controls.json'
const up=new T.Vector3(0,1,0)
const arm=Math.hypot(.071,.295,.025),forearm=Math.hypot(.06,.098,.233)

// Call once on the final sword side, with time wrapped into the practice
// loop. Neither the hand nor tip moves. Refit the wrist behind the handle
// and transport the existing elbow plane before applying the swivel.
export function fitGrip(t,blue,side,hinge){
 const values=controls[blue?0:1]
 const u=8*t,i=Math.floor(u),f=u-i,m=1-f
 const basis=[m*m*m,4-6*f*f+3*f*f*f,1+3*f+3*f*f-3*f*f*f,f*f*f]
 let swivel=0,roll=0
 for(let k=0;k<4;k++){
  const n=2*(i+k-1)
  if(n<0||n+1>=values.length)continue
  swivel+=values[n]*basis[k]
  roll+=values[n+1]*basis[k]
 }
 // Apply the bind turn after the reach limit and the offline fit. This
 // preserves the solved hand and tip paths and leaves the sampled angles
 // used by the authoring tool unchanged.
 const radians=roll/6000+(side.bindRoll??0)
 if(!swivel&&!radians)return
 const {shoulder,elbow,wrist,hand,rotation}=side
 const old=wrist.clone().sub(shoulder).normalize()
 const pole=elbow.clone().sub(shoulder)
 pole.addScaledVector(old,-pole.dot(old))
 if(pole.lengthSq()<1e-10)return
 const q=new T.Quaternion().setFromAxisAngle(up,radians).premultiply(rotation)
 const next=hand.clone().sub(new T.Vector3(.011,.018,.055).applyQuaternion(q))
 const line=next.clone().sub(shoulder),reach=line.length()
 if(reach>=arm+forearm-.001||reach<=Math.abs(arm-forearm)+.001)return
 line.divideScalar(reach)
 rotation.copy(q)
 wrist.copy(next)
 pole.applyQuaternion(q.setFromUnitVectors(old,line))
 pole.applyAxisAngle(line,swivel/6000)
 elbow.copy(hinge(shoulder,wrist,arm,forearm,pole))
 side.upper.subVectors(elbow,shoulder).normalize()
 side.forearm.subVectors(wrist,elbow).normalize()
}
