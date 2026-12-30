// The two people can enter the street view independently. Use the same
// elapsed-time sample for the offered basket, the apple and both looks.
const {atan2,hypot,min,sin,cos}=Math
const mix=(x,y,t)=>x+(y-x)*t
const blink=t=>{
  const w=Math.max(0,1-Math.abs(t%4.52-1.87)/.118)
  return w*w*(3-2*w)
}

// The same patch of fingers grips the apple through the wrist turn.
// Rotate the hand-local contact point (-55, 1, 49 mm) in YXZ order.
const bank=1.73
const dx=-.055*cos(bank)-.001*sin(bank),dy=-.055*sin(bank)+.001*cos(bank)
function take(x,y,z,lift){
  const pitch=.15-1.30*lift-.54*lift*(1-lift),yaw=.74-.56*lift
  const h=dy*cos(pitch)-.049*sin(pitch),d=dy*sin(pitch)+.049*cos(pitch)
  return [x-dx*cos(yaw)-d*sin(yaw),y-h,z+dx*sin(yaw)-d*cos(yaw),pitch,yaw,bank]
}

export function visitMarket(look,pose,visit,lift){
  const {shift,glance,inspect,apple,reach,far}=visit
  const visitor=look.role==='pilgrim'
  const attend=visitor?glance:glance+far
  // The grounded stride lowers the pelvis a few millimetres. Keep the
  // staff planted and the basket at the shared height during the reach.
  const settle=lift*min(1,2*glance)
  let yaw=visitor?visit.partnerYaw:visit.porterYaw
  let pitch=.047
  if(visitor){
    // Bend before lifting and stay over the basket until the apple has
    // settled again. The left hand stays on the pilgrim's staff.
    pose.lean=mix(pose.lean,.28,reach)
    pose.roll=mix(pose.roll,-.24,reach)
    pose.twist=mix(pose.twist,.04,reach)
    pose.left[1]-=settle
    if(reach){
      const [x,y,z]=visit.aim
      // The fingers curl down over the crown of the fruit. Keep the
      // wrist above the rim throughout the lift and release.
      const grip=take(x,y,z,apple)
      pose.right=grip.map((n,i)=>mix(pose.right[i]??0,n,reach))
      // Sweep above the fruit and only close over it at full extension.
      // Reverse the same path when the apple is back in the basket.
      if(reach<1)pose.right[1]+=.138*sin(Math.PI*reach)**.68
      const u=x-.122*reach,v=z-.128*reach
      yaw=mix(yaw,atan2(u,v),inspect)
      pitch=mix(pitch,atan2(1.642-.03*reach-y,hypot(u,v)),inspect)
    }
  }else if(look.role==='porter'){
    // Two palms support the same rigid basket, even at the other stop.
    for(let i=0;i<3;i++){
      pose.left[i]+=shift[i]
      pose.right[i]+=shift[i]
    }
    pose.left[1]-=settle
    pose.right[1]-=settle
    pose.twist+=.162*yaw
    pose.lean+=.048*visit.basket
    if(inspect){
      const [x,y,z]=visit.delta
      const u=shift[0]+x,v=pose.left[2]+.005+z
      yaw=mix(yaw,atan2(u,v),inspect)
      pitch=mix(pitch,atan2(1.64-pose.left[1]-.112-y,hypot(u,v)),inspect)
    }
  }else return
  const eyes=visitor?.07:.118
  const courtesy=Math.max(0,glance-reach)
  pose.turn=pose.turn*(1-attend)+.91*yaw
  pose.dip=mix(pose.dip,pitch*(1-eyes),attend)+.043*courtesy
  pose.gaze={yaw:.25*yaw+.112*(1-attend)*sin(1.13*pose.t),
    down:eyes*pitch*attend/.35+.062*(1-attend),focus:.1+.26*inspect,
    lift:.074+.25*glance-.074*inspect,blink:blink(pose.t),
    smile:.036+.132*glance-.08*inspect+.067*apple,
    speak:(visitor?apple:courtesy)*(.14+.087*sin(18*pose.t))}
}
