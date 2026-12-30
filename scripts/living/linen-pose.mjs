// The porter keeps both handles. Chepstow's server takes only the
// loose edge between thumb and forefinger, leaving the fruit in place.
const {sin,cos,PI,abs}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const mix=(a,b,u)=>a+(b-a)*u
const blink=t=>ease(1-abs(t%4.87-1.83)/.119)
const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))

// Offset from the palm to the seam between the two pads. Undo that
// offset in the same YXZ frame as the wrist solver in people.js.
export const pinch=[-.031,.026,.047]
function take([x,y,z],lift){
  const pitch=-.32+.34*lift,yaw=-.38+.11*lift,bank=-PI/2
  const u=pinch[1],v=-pinch[0]*cos(pitch)-pinch[2]*sin(pitch)
  const w=-pinch[0]*sin(pitch)+pinch[2]*cos(pitch)
  return [x-u*cos(yaw)-w*sin(yaw),y-v,z+u*sin(yaw)-w*cos(yaw),pitch,yaw,bank]
}

export function thumbPose(T,bones,open){
  const hand=bones[8],thumb=bones[10]
  const root=new T.Vector3(-.012,.029,-.035)
  thumb.quaternion.copy(hand.quaternion)
  thumb.rotateY(-open)
  thumb.position.copy(root).applyQuaternion(hand.quaternion).add(hand.position)
    .sub(root.applyQuaternion(thumb.quaternion))
}

export function servicePose(t,breath,visit){
  const phase=t%13.1
  const smooth=cue(phase,1.58,2.19,3.34,4.09)
  const signal=cue(phase,7.14,7.99,8.75,9.57)
  const wave=sin(t*1.12)
  // Straighten the apron, then motion someone through the passage.
  const pose={t,breath,open:.115+.022*wave,
    turn:.29*sin(t*.73)-.39*signal,dip:.088+.47*smooth+.018*breath,
    lean:.023+.09*smooth,twist:.072*wave-.17*signal,roll:.027*wave,
    left:[-.237+.128*smooth-.077*signal,.86+.194*smooth+.39*signal+.014*wave,
      .14+.061*smooth+.194*signal,1.09-.74*smooth-1.24*signal,.36+.57*smooth,.081],
    right:[.216-.108*smooth,.92+.177*smooth+.021*wave,.196+.021*smooth,
      .78-.47*smooth,-.47-.41*smooth,-.38],
    gaze:{yaw:.14*wave-.21*signal,down:.14+.36*smooth,focus:.12,lift:.14+.2*signal,
      blink:blink(t),smile:.09+.067*signal,speak:0}}
  if(visit?.site!=='chepstow'||!visit.glance)return pose
  const {t:local,glance,offer,reach,lift,corner}=visit
  const study=cue(local,-1.74,-1.15,.74,1.15)
  const agree=cue(local,1.17,1.36,1.41,1.62)
  const reply=cue(local,.79,1.03,1.46,1.66)
  pose.turn=mix(pose.turn,.192*study-.16*lift,glance)
  pose.dip=mix(pose.dip,.056+.655*study+.158*agree,glance)
  pose.lean=mix(pose.lean,.031+.073*offer+.099*reach+.023*agree,glance)
  pose.twist=mix(pose.twist,-.082*offer-.088*reach,glance)
  pose.roll=mix(pose.roll,-.047*reach,glance)
  pose.left=blend(pose.left,[-.205-.049*reply,1.014+.17*reply,.181+.086*reply,
    .52-.57*reply,.75,-.07],glance)
  pose.right=blend(pose.right,[.196,1.078+.021*offer,.256+.04*offer,-.17,-.38,-1.38],glance)
  if(reach){
    pose.right=blend(pose.right,take(corner,lift),reach)
    // Slide the index beneath the edge before the thumb comes down.
    pose.right[1]-=.009*sin(PI*reach)
  }
  pose.open=mix(pose.open,.19*(1-cue(local,-.745,-.67,.67,.745)),glance)
  const eyes=pose.gaze
  eyes.yaw=mix(eyes.yaw,.062*study-.055*lift,glance)
  eyes.down=mix(eyes.down,.042+.236*study-.128*agree,glance)
  eyes.focus+=.215*study
  eyes.smile+=.13*reply
  eyes.speak=reply*(.29+.12*sin(22*t)+.085*cos(14*t))
  return pose
}

const present=t=>cue(t,-1.19,-.58,.39,1.03)

// Turn from the buyer towards the porter. The merchant's existing fruit
// stays on the upward-facing right palm. Draw the pointing hand back to
// clear the sample and return it to the ongoing bargain after the reply.
export function showSample(pose,visit){
  const {far,stallTime:t,merchantYaw}=visit
  if(!far)return
  const raise=present(t),word=cue(t,-.69,-.52,-.31,-.09)
  const turn=.86*merchantYaw
  pose.turn=mix(pose.turn,turn,far)
  pose.dip=mix(pose.dip,.039+.052*word,far)
  pose.lean=mix(pose.lean,.021+.044*raise,far)
  pose.twist=mix(pose.twist,.47*merchantYaw,far)
  pose.roll=mix(pose.roll,-.025*raise,far)
  pose.right=blend(pose.right,[.129-.087*raise,1.132+.215*raise,.281+.143*raise,
    .025-.096*raise,-.483-.152*raise,-1.514],far)
  pose.left=blend(pose.left,[-.224,1.038+.06*raise,.225,.24,.51,.16],far)
  const eyes=pose.gaze
  if(!eyes)return
  eyes.yaw=mix(eyes.yaw,(merchantYaw-turn)/.34,far)
  eyes.down=mix(eyes.down,-.062-.126*word,far)
  eyes.focus=mix(eyes.focus,.203,far)
  eyes.lift=mix(eyes.lift,.14+.088*word,far)
  eyes.smile=mix(eyes.smile,.111+.064*word,far)
  eyes.speak=mix(eyes.speak,word*(.24+.112*sin(21*t)+.058*cos(13*t)),far)
}

export function offerPears(pose,visit,lift){
  const {t,glance,offer,reach,far,shift}=visit
  for(const hand of [pose.left,pose.right]){
    for(let i=0;i<3;i++)hand[i]+=shift[i]
    hand[1]-=lift*offer
  }
  const speak=cue(t,-1.62,-1.39,-.9,-.65)
  const nod=cue(t,1.41,1.65,1.73,1.99)
  const study=cue(t,-.93,-.42,.48,.94)
  pose.turn=mix(pose.turn,-.165*study,glance)
  pose.dip=mix(pose.dip,.027+.49*study+.11*nod,glance)
  pose.lean+=.073*offer+.023*reach
  pose.gaze={yaw:.099*sin(pose.t)*(1-glance)-.086*study,down:.06+.342*study,
    focus:.117+.21*study,lift:.081+.16*glance,smile:.049+.124*nod+.079*speak,
    blink:blink(pose.t),speak:speak*(.24+.123*sin(19*pose.t)+.077*cos(13*pose.t))}
  if(!far)return
  // Follow the raised fruit just to the left of the seller, then look
  // up and nod once. Neither supporting wrist leaves the basket.
  const raised=present(visit.stallTime),reply=cue(visit.stallTime,.016,.224,.303,.604)
  const aim=visit.porterYaw-.124*raised
  pose.turn=mix(pose.turn,.86*aim,far)
  pose.twist=mix(pose.twist,.29*aim,far)
  pose.dip=mix(pose.dip,.035+.063*raised+.164*reply,far)
  pose.gaze.yaw=mix(pose.gaze.yaw,.14*aim/.34,far)
  pose.gaze.down=mix(pose.gaze.down,.059-.19*reply,far)
  pose.gaze.smile+=.113*reply
}
