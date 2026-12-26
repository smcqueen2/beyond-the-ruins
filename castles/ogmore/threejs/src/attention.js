import * as T from 'three'
import {cuts,cycle,practiceDuration,pressureTime,pressureHits} from './drill.js'
import {cue} from './gestures.js'

// Both people share the same scratch root. Save the world points
// before the next pose, even when just one rig has loaded.
export function landmarks(root,pose,breathing){
 const {lift,lean,twist,roll,nod,turn,sides}=pose
 const brow=new T.Vector3(0,.47,0).applyEuler(new T.Euler(lean-.025,twist,roll))
 brow.y+=1.04+lift+breathing
 brow.add(new T.Vector3(0,.176,.1).applyEuler(new T.Euler(nod,turn,roll*.36)))
 return {brow:brow.applyMatrix4(root.matrix),hand:sides[1].hand.clone().applyMatrix4(root.matrix)}
}

// Read the other person's face in guard. Pick up the sword hand before
// a cut, then recover eye contact. The head is already following the
// exchange, so solve only the remaining angle at the eyes.
export function attention(face,teacher,time,{brow,hand}){
 const extra=pressureTime(time),t=time%practiceDuration%cycle
 let track=0,brace=0,flinch=0,blink=0
 function strike(age,defending,weight=1){
  brace=Math.max(brace,cue(age,-.39,-.105,.11,.52)*weight)
  track=Math.max(track,cue(age,-.64,-.46,-.07,.27)*(defending?.74:.23)*weight)
  if(defending)flinch=Math.max(flinch,cue(age,-.064,.012,.046,.176)*weight)
 }
 if(extra<0){
  for(const [at] of cuts)strike(t-at,teacher)
  strike(t-7.51,!teacher)
  // The second approach includes a feint. Don't lose sight of it.
  if(time%practiceDuration>=cycle&&!teacher)track=Math.max(track,.67*cue(t,2.13,2.37,2.75,3.07))
  const rest=t-(teacher?8.38:8.81)
  blink=cue(rest,0,.062,.101,.22)
 }else{
  strike(extra-pressureHits[0].t,!teacher)
  strike(extra-pressureHits[1].t,true,.57)
  strike(extra-pressureHits[2].t,teacher)
  const rest=extra-(teacher?6.26:6.58)
  blink=cue(rest,0,.067,.105,.214)
 }
 const target=face.worldToLocal(brow.clone().lerp(hand,track))
 target.y-=.176
 target.z-=.1
 // The authored eye morphs displace the irises by about 6 mm across
 // and 3 mm vertically. Limit excursions near the edge of the lids.
 const yaw=.88*Math.tanh(Math.atan2(target.x,target.z)/.39)
 const down=.88*Math.tanh(-Math.atan2(target.y,Math.hypot(target.x,target.z))/.22)
 return {yaw,down,blink:Math.max(blink,.68*flinch),focus:.21+.48*brace,lift:.17*track*(1-brace)}
}
