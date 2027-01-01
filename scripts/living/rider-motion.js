// Invented silhouettes and individual beats for the two distinct casts.
// Keep the original person seeds, house colours and horse assignments.
// Head, shoulder cut, cloth, binding, beard, meeting phase (seconds).
const watchmen={
  'castell-y-bere':['mail','strap',0x573f2c,0xb49269,2,1.2],
  coity:['helm','mantle',0x344649,0xc19154,0,2.6],
  criccieth:['cone','collar',0x384554,0xb3a17f,1,4.4],
  flint:['cap','mantle',0x344363,0xc2a65c,0,2.1],
  grosmont:['linen','chain',0x65414c,0xddc9a1,3,3.8],
  harlech:['helm','mail',0x75372b,0xba8e52,0,1.75],
  llanblethian:['hood','collar',0x446050,0xb19056,3,2.9],
  ogmore:['helm','chain',0x693936,0xc39854,0,4.2],
  raglan:['ridge','mantle',0x612f42,0xd9b96a,1,1.5],
  rhuddlan:['mail','strap',0x243a52,0x955636,1,3.6],
  'white-castle':['helm','collar',0x434a36,0x9a7752,0,2.3]
}
const patrols={
  chepstow:['cap','strap',0x2a3b61,0xcdba88,2],
  coity:['mail','collar',0x694230,0x9b603a,1],
  denbigh:['ridge','mantle',0x612c3c,0xd8bd8b,3],
  dinefwr:['hood','mail',0x743126,0xc58e44,1],
  flint:['helm','collar',0x34496a,0xad764a,0],
  harlech:['cone','strap',0x423e39,0xad5437,2],
  kidwelly:['cap','mantle',0x74384c,0xcca251,3],
  llanblethian:['helm','mail',0x5d3529,0xad7954,0],
  rhuddlan:['helm','mantle',0x344560,0xb99a69,0],
  tenby:['ridge','collar',0x33455b,0xccaf76,1],
  'white-castle':['mail','strap',0x57392c,0xb7925e,2]
}

export function mounting(T,look,rider){
  const [head,cut,wool,binding,beard,phase=0]=(rider.patrol?patrols:watchmen)[rider.id]||watchmen.ogmore
  look.rider={...rider,phase}
  if(!look.mounted)return
  const hide=rider.patrol?0x563324:0x663726
  look.rider={...look.rider,head,cut,wool,binding,hide,palm:new T.Vector3()}
  look.visor=head==='helm'
  look.beard=beard
  if(beard===3)look.hair=0x65544b
}

const {sin,cos,min,max,abs}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(p,a,b,c,d)=>ease((p-a)/(b-a))-ease((p-c)/(d-c))

// Both people take the same scene seconds, independent of each one's
// breathing pace. Lead a turn with the eyes and let the listener nod.
function meeting(rider,time,aboard){
  const p=(time+rider.phase)%16.9
  const greet=t=>cue(t,.34,1.33,5.26,6.63)+cue(t,8.82,9.81,13.7,15.12)
  const listen=greet(p)
  const glance=greet(p+.18)
  const nod=aboard?cue(p,2.61,2.98,3.11,3.63)+cue(p,12.59,12.92,13.03,13.49):
    cue(p,4.46,4.82,4.9,5.41)+cue(p,10.28,10.65,10.73,11.11)
  const speech=aboard?cue(p,3.36,3.57,4.77,5.04)+cue(p,9.61,9.88,10.89,11.18):
    cue(p,1,1.46,2.84,3.14)+cue(p,11.27,11.52,12.95,13.42)
  const lead=rider.role==='groom'
  const heading=aboard?(lead?-.573:-.692):lead?.58:.46
  const pitch=aboard?(lead?.515:.425):lead?-.464:-.40
  // A brief look at the reins between replies. The attendant follows
  // the rider's glance a little later, then checks again before speaking.
  // Only the wrist angle and shoulder load change, never the grip point.
  const inspect=t=>aboard?cue(t,5.15,5.67,6.04,6.91):
    cue(t,5.49,5.96,6.31,6.95)+.68*cue(t,10.76,11.01,11.12,11.52)
  const chin=inspect(p),eyes=inspect(p+.16)
  const gather=aboard?cue(p,5.68,6.22,6.48,7.35):0
  const toward=aboard?-.135:heading-.068,below=aboard?.87:-.15
  // A downward turn is especially visible in profile. Bring the chin
  // almost to the eye line, leaving only the last few degrees to the eyes.
  const yawShare=aboard?.96:.91,downShare=aboard?.966:.76
  const gaze={
    yaw:heading*(glance-yawShare*listen)/.35,down:pitch*(glance-downShare*listen)/.35,
    focus:.12+.29*listen+.13*eyes,lift:.053+.215*speech+.097*nod,
    speak:speech*(.42+.27*sin(22*p)+.16*cos(11.85*p)),smile:.13*nod+.068*speech,
    blink:aboard?cue(p,4.96,5.03,5.07,5.19)+cue(p,12.99,13.08,13.14,13.27):
      cue(p,5.28,5.35,5.38,5.52)+cue(p,10.56,10.64,10.68,10.81)
  }
  function reins(pose){
    if(!chin&&!eyes)return
    const yaw=pose.turn+gaze.yaw*.35,down=pose.dip+gaze.down*.35
    pose.turn+=chin*(toward-pose.turn)*.81
    pose.dip+=chin*(below-pose.dip)*(aboard?.67:.79)
    gaze.yaw=(yaw+eyes*(toward-yaw)-pose.turn)/.35
    gaze.down=(down+eyes*(below-down)-pose.dip)/.35
  }
  return {gaze,listen,nod,speech,heading,pitch,yawShare,downShare,reins,gather}
}

export function answer({rider},pose,time){
  const {gaze,listen,nod,speech,heading,pitch,reins}=meeting(rider,time,false)
  pose.turn=heading*.91*listen+pose.turn*(1-listen)+.017*sin(pose.t)
  pose.dip=pitch*.76*listen+.124*nod+pose.dip*(1-listen)
  reins(pose)
  pose.twist=.22*pose.turn
  pose.lean=.018*pose.breath+.023*speech
  pose.gaze=gaze
  // Leave the spear and bow in their left-hand frames and the coil on
  // its existing anchor. The free hand indicates the yard in the reply.
  const h=pose.right
  h[0]+=.045*speech
  h[1]+=.075*speech
  h[3]-=.121*speech
}

export function watch({rider:r,visor,cut},time,t,route){
  const walk=ease(abs(route?.speed||0)/.46)
  const bend=r.turn||0
  const wave=sin(t*1.17)
  const look=sin(.61*t+.43*cos(.35*t))
  let turn=.211*look+.64*bend*walk,dip=.076+.048*wave
  let lean=.054+.034*walk+.016*cos(.98*t),twist=.23*turn,roll=.011*wave
  let gaze,reins,gather=0,check=0
  if(!r.patrol){
    const m=meeting(r,time,true)
    const {listen,nod,pitch,heading}=m
    turn=turn*(1-listen)+heading*listen*(visor?.975:m.yawShare)+.021*wave
    dip=dip*(1-listen)+(visor?.263:pitch*m.downShare)*listen+(visor?.087:.063)*nod+.014*wave
    lean+=listen*(.062+.026*cut)+.024*nod
    twist=.31*turn
    roll+=.021*listen
    gaze=m.gaze
    reins=m.reins
    gather=m.gather
    check=.055*nod+.093*gather
  }else{
    // Scan towards the bend, then lift the chin at a halt. No extra
    // clock or stored pose is needed on a seek or a change of detail.
    turn+=.146*(1-walk)*sin(.94*t)
    dip-=.032*(1-walk)
    roll-=.064*bend*walk
    check=.083*bend*walk
    if(route?.attention){
      const target=route.attention,w=min(1,max(0,target.weight))
      turn+=w*(max(-.55,min(.55,target.turn))-turn)
      dip+=w*(max(-.19,min(.24,target.dip))-dip)
      // Keep the ordinary blink and breathing rhythm while glancing
      // beyond the edge of the natural head turn.
      gaze={yaw:w*(target.turn-turn)/.34,down:w*(target.dip-dip)/.35,
        focus:.24+.31*w,lift:.096+.14*w,speak:0,smile:.021,
        blink:cue(t%6.75,3.42,3.48,3.54,3.67)}
    }
  }
  function hand(s){
    const p=r.palm.set(.062*s,.33,.34)
    r.grip?.(s,p)
    return [p.x,p.y+.767,p.z,-.17+.027*wave+s*check,
      -s*(.38+.023*look),s*.045+.029*sin(t*1.41+s)]
  }
  const pose={left:hand(-1),right:hand(1),turn,dip,lean,twist,roll,gaze,gather}
  reins?.(pose)
  return pose
}
