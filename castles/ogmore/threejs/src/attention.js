import * as T from 'three'
import {openingHits,practiceDuration,pressureTime,pressureHits} from './drill.js'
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
 const extra=pressureTime(time),t=time%practiceDuration
 let track=0,brace=0,flinch=0,blink=0
 const shield=teacher?'heater':'buckler'
 for(const hit of extra<0?openingHits:pressureHits){
  const age=(extra<0?t:extra)-hit.t
  const bind=hit.kind==='bind',defending=bind||hit.kind===shield
  const weight=bind?.57:1
  brace=Math.max(brace,cue(age,-.39,-.105,.11,.52)*weight)
  track=Math.max(track,cue(age,-.64,-.46,-.07,.27)*(defending?.74:.23)*weight)
  if(defending)flinch=Math.max(flinch,cue(age,-.064,.012,.046,.176)*weight)
 }
 if(extra<0){
  // The instructor draws a guard, then cuts through empty space.
  // The pupil reads both movements without flinching at a false hit.
  if(!teacher)track=Math.max(track,.67*cue(t,13.73,13.95,14.27,14.61),.78*cue(t,15.59,15.88,16.17,16.48))
  const first=t-(teacher?8.65:9.06),second=t-(teacher?19.78:20.1)
  blink=cue(first,0,.062,.101,.22)+cue(second,0,.062,.101,.22)
 }else{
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
