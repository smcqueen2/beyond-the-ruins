// Both conversations at Coity share the walker's clock. Leave the
// gardener at the separate kitchen plot tending the beds throughout.
const {sin,cos,PI}=Math
const mix=(a,b,x)=>a+(b-a)*x
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

function answer(pose,{far,gardenerYaw,farNod}){
  if(!far)return
  // Turn from the merchant to the approaching porter. Keep the hoe
  // steady and draw the free palm away from the counter to reply.
  const turn=.86*gardenerYaw
  pose.turn=mix(pose.turn,turn,far)
  pose.dip=mix(pose.dip,.042+.187*farNod,far)
  pose.lean=mix(pose.lean,.026+.043*farNod,far)
  pose.twist=mix(pose.twist,.355*gardenerYaw,far)
  pose.roll=mix(pose.roll,-.023,far)
  const palm=[-.11+.1*farNod,1.176+.053*farNod,.328,.036,.882,-.096]
  pose.left=palm.map((u,i)=>mix(pose.left[i]??0,u,far))
  const eyes=pose.gaze
  if(!eyes)return
  eyes.yaw=mix(eyes.yaw,(gardenerYaw-turn)/.34,far)
  eyes.down=mix(eyes.down,.027-.17*farNod,far)
  eyes.smile=mix(eyes.smile,.19,far)
  eyes.lift=mix(eyes.lift,.26,far)
  eyes.speak=mix(eyes.speak,.08+.14*farNod,far)
}

export function visitRoots(look,pose,visit,lift){
  if(look.role==='gardener')return answer(pose,visit)
  if(!look.walking||look.role!=='porter')return
  const {shift,basket,glance,far,porterYaw,inspect,t}=visit
  // Lift with both wrists. Counter the small settling movement of
  // the pelvis at the ends of the walk without tilting the basket.
  for(const hand of [pose.left,pose.right]){
    for(let i=0;i<3;i++)hand[i]+=shift[i]
    hand[1]-=lift*basket
  }
  const attend=glance+far
  // First look at the carter, then at the plait held up for inspection.
  // At the other end of the walk meet the gardener's eyes.
  const turn=.874*porterYaw-.157*inspect
  pose.turn=pose.turn*(1-attend)+turn
  pose.dip=mix(pose.dip,.05+.262*inspect,attend)
  pose.twist+=.225*porterYaw
  pose.lean+=.049*basket
  pose.roll-=.03*glance
  const blink=ease(1-Math.abs(pose.t%5.17-1.69)/.124)
  const speak=ease((t+1.2)/.29)*ease((.52-t)/.24)
  pose.gaze={yaw:.344*porterYaw-.068*inspect+.108*(1-attend)*sin(1.07*pose.t),
    down:.062+.137*inspect,focus:.097+.22*inspect,lift:.081+.212*attend,
    smile:.057+.12*attend-.068*inspect,blink,speak:speak*(.25+.11*sin(4*PI*t)+.087*cos(22*t))}
}
