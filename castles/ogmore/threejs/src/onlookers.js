import {MathUtils} from 'three'
import {openingHits,instructorTrack,practiceDuration,pressureTime,pressureHits} from './drill.js'
import {cue} from './gestures.js'
import {progress} from './patrols.js'

// Two clear lanes between the practice pair, south range and lodging.
// Each crosses the yard once per round, starting at a different beat.
// The green archer arrives from the lodging as the spearman turns in.
const leg=practiceDuration/2
export const observers=[
 {id:'usher',portrait:'guard',frame:{x:3.42,y:-2.52},end:{x:9.83,y:-.72},
  seconds:7.24,rest:leg-7.24,offset:0,outward:1,scale:1.028,coat:0xac7836},
 {id:'yeoman',portrait:'archer',bow:true,frame:{x:12.04,y:6.17},end:{x:11.42,y:2.74},
  seconds:5.29,rest:leg-5.29,offset:practiceDuration-2.04,outward:-1,scale:.937,coat:0x386852}
]

const {lerp,smoothstep}=MathUtils
// Break the seven-step turn with both boots planted. Leave the head
// facing the pair while they recover. Derive spin from the actual turn
// so the hanging cloth settles before the last steps.
export function turnToWatch(route,phase,back){
 const rest=phase-route.seconds,split=(back?4:3)/7
 const delay=route.bow?2.49:.39
 const first=rest<delay+1.65
 const a=first?delay:route.rest-2.14,d=first?1.65:1.94
 const k=first?split:1-split
 const p=MathUtils.clamp((rest-a)/d,0,1)
 const q=(first?0:split)+k*smoothstep(p,0,1)
 return {q,rate:k*6*p*(1-p)/d}
}

export function attend(route,root,time){
 const t=time%practiceDuration,extra=pressureTime(t),late=extra>=0
 const bow=route.bow
 const peer=observers[bow?0:1]
 const u=progress(time+peer.offset,peer.seconds,peer.rest)
 const bearing=(x,n)=>{
  const a=Math.atan2(x-root.position.x,-n-root.position.z)-root.rotation.y
  // Break eye contact when the subject goes behind the shoulder.
  const side=Math.cos(a)
  return Math.atan2(Math.sin(a),Math.max(.28,side))*smoothstep(side,-.85,-.16)
 }
 const fellow=bearing(lerp(peer.frame.x,peer.end.x,u),lerp(peer.frame.y,peer.end.y,u))
 let watch=bearing(7.47,2.67)
 const exchange=bow?cue(t,7.74,8.33,9.07,9.71):cue(t,8.08,8.83,9.45,10.27)
 const answer=bow?cue(t,7.64,8.33,8.65,9.38):cue(t,8.56,9.21,9.52,10.24)
 const dip=bow?cue(t,8.53,8.88,8.94,9.29):cue(t,9.02,9.38,9.42,9.87)
 // Lead with the eyes, then follow the descending blade. A sharp
 // catch briefly checks the shoulders before attention returns.
 let check=0,hit=0,reply=late?cue(extra,3.5,4.08,4.16,4.86):0
 for(const contact of late?pressureHits:openingHits){
  const d=(late?extra:t)-contact.t
  const age=d-(bow?.19:.09)
  check=Math.max(check,cue(age,-.67,-.11,.08,.5))
  hit=Math.max(hit,cue(age,0,.105,.13,.35))
  if(!late&&contact.kind==='buckler')reply=Math.max(reply,cue(d,-.84,-.1,.17,.56))
 }
 if(!late){
  // Follow the instructor's feint and missed cut without a recoil.
  const look=Math.max(reply,cue(t,13.84,14.11,14.31,14.78),cue(t,15.72,16.07,16.27,16.7))
  if(look){
   const {x,n}=instructorTrack(t)
   watch=lerp(watch,bearing(x,n),look)
   check=Math.max(check,look)
  }
 }
 const attention=.51+.42*Math.min(1,check+reply+exchange)
 const aim=lerp(watch,fellow,exchange)
 const facing=smoothstep(Math.cos(Math.atan2(7.47-root.position.x,-2.67-root.position.z)-root.rotation.y),-.37,.58)
 return {
  answer,
  turn:aim*attention,nod:.192*dip+facing*(.134*hit+.086*reply),
  lean:.091*dip+facing*(.066*check-.122*hit+.041*reply),
  twist:.24*aim*attention,
  crouch:.031*dip+facing*(.046*hit+.028*reply),
  brace:bow?0:cue(t,4.52,5.57,6.55,7.37),
  check:bow?cue(t,22.84,23.52,24.34,25.12):0
 }
}
