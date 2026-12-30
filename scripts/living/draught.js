import {tug} from './draught-cues.mjs'

// All working teams reuse the same strap rig. Cheek leather,
// collar facing and metalwork respond to local cloth and cargo colours.
// No badge is a claim about a period, coat of arms or owner's colours.
const teams={
  // Leather, hame facing, keeper metal, number of pairs of bosses.
  coity:    [0x5b3920,0x7a4334,0xb59354,1],
  flint:    [0x3f271a,0x436356,0xa38e66,2],
  kenfig:   [0x704126,0x864430,0xd2a958,3],
  ogmore:   [0x402a21,0x384f63,0x918579,2],
  rhuddlan: [0x412d22,0x444b52,0x8d8b85,1],
  skenfrith:[0x523724,0x815034,0xa9a197,1],
  tenby:    [0x644327,0x53687d,0xc9955c,2],
  chepstow: [0x583120,0x334969,0xd9b376,3],
  denbigh:  [0x492726,0x763649,0xb69d6a,2],
  kidwelly: [0x52321b,0x733343,0xd5a965,3],
  laugharne:[0x583621,0x365c47,0xc8ae79,2],
  raglan:   [0x44281d,0x6c2b42,0xe4ba60,4]
}
export function teamFor(site){return teams[site]||teams.coity}

const hide=-.33,metal=-1.3
const {min,max,sin,cos,PI}=Math
const sides=[-1,1]

// Thread the loop on the upright leather tag above the shaft. The bit
// ring sits on the moving poll. The fold hangs outside the wood, ready
// to pay out on a turn. Fold and return share a translating joint.
function sideRein(m,{poll,body,neck,frame},s,skin,alloy){
  const title=s<0?'Far draught rein':'Near draught rein'
  const cheek=m.bone(title+' cheek',s*.223,1.295,1.001)
  const bottom=m.bone(title+' fold',.536*s,.89,-.433,frame)
  const lead=[
    [.1*s,1.414,1.207,1,poll],
    [.223*s,1.295,1.001,1,cheek],
    [.322*s,1.264,.834,1,body],
    [.365*s,1.267,.659,1,body],
    [.351*s,1.279,.431,1,body],
    [.326*s,1.30,.088,1,body],
    [.391*s,1.182,-.167,1,body],
    [.458*s,1.12,-.355,1,frame]
  ]
  const fold=[
    [.516*s,1.092,-.389],
    [.536*s,.906,-.389,1,bottom],
    [.536*s,.88,-.403,1,bottom],
    [.536*s,.871,-.433,1,bottom],
    [.536*s,.88,-.463,1,bottom],
    [.536*s,.906,-.477,1,bottom],
    [.516*s,1.092,-.477],
    [.491*s,1.126,-.441],
    [.458*s,1.12,-.374]
  ]
  // Reuse the mounted turnback around the same 32 mm brass bit ring.
  m.cord(poll,skin,[[.091*s,1.414,1.214],[.09*s,1.414,1.201],
    [.108*s,1.414,1.195],[.125*s,1.389,1.164,1,poll,cheek,.21]],.005,.011,hide,4)
  const ring=[]
  for(let i=0;i<=6;i++){
    const a=i*PI/3
    ring.push([.457*s,1.097+.025*cos(a),-.356+.024*sin(a)])
  }
  m.cord(frame,alloy,ring,.006,.006,metal,4)
  // Small metal guide (terret) seated just above the back strap.
  // Thread the leather through its centre before dropping to the shaft.
  const eye=[],n=m.lite?7:10
  for(let i=0;i<=n;i++){
    const a=i*2*PI/n
    eye.push([s*(.326+.026*sin(a)),1.30-.031*cos(a),.088+.006*sin(a)])
  }
  m.cord(body,alloy,eye,.0055,.0055,metal,4,[0,0,1])
  m.oval(body,alloy,.322*s,1.261,.088,.011,.013,.015,metal,0,4)
  // Each span uses the neighbouring transforms as skin weights. Short
  // blends ease the bend over the collar rather than adding more bones.
  const path=[]
  for(let i=0;i<lead.length;i++){
    const a=lead[i],b=lead[i+1]
    path.push(a)
    if(m.lite||!b)continue
    const prev=lead[i-1]||a,next=lead[i+2]||b,p=[]
    for(let k=0;k<3;k++)p.push((9*(a[k]+b[k])-prev[k]-next[k])/16)
    path.push([...p,1,a[4],b[4],.5])
  }
  m.cord(frame,skin,[...path,...fold],.006,.011,hide,m.lite?4:6)
  if(!m.lite){
    m.oval(poll,alloy,.113*s,1.407,1.19,.005,.007,.007,metal,0,4)
    m.oval(frame,alloy,.473*s,1.121,-.39,.007,.009,.009,metal,0,4)
  }

  // Use actual metre lengths in horse space, including breathing and
  // frame tilt. Keep the outermost leather clear of the collar on turns.
  const points=lead.map(()=>body.position.clone())
  const bite=points[0],bend=points[1],lower=points[2],tab=points[points.length-1]
  return ()=>{
    bite.set(.1*s,1.414-1.771,1.207-.998)
      .applyQuaternion(poll.quaternion).add(poll.position)
      .applyQuaternion(neck.quaternion).add(neck.position)
      .multiply(body.scale).applyQuaternion(body.quaternion).add(body.position)
    for(let i=2;i<lead.length-1;i++){
      const [x,y,z]=lead[i]
      points[i].set(x,y-1.062,z).multiply(body.scale)
        .applyQuaternion(body.quaternion).add(body.position)
    }
    tab.fromArray(lead[lead.length-1]).applyQuaternion(frame.quaternion).add(frame.position)
    bend.lerpVectors(bite,lower,.54)
    bend.x+=.014*s
    bend.y-=.026
    cheek.position.copy(bend)
    let paid=0
    for(let j=1;j<points.length;j++)paid+=points[j].distanceTo(points[j-1])
    // Two equal returning strands, each displaced laterally by 20 mm.
    const span=max(.055,min(.318,(2.14-paid)*.5))
    bottom.position.y=1.092-Math.sqrt(span*span-.02*.02)-.016
    return paid
  }
}

export function draught(m,bones,site){
  const {body,frame,poll,neck,ears}=bones
  const [skin,facing,alloy,count]=teamFor(site)
  const far=sideRein(m,bones,-1,skin,alloy)
  const near=sideRein(m,bones,1,skin,alloy)
  // One reusable grip rig. Only the carter at Skenfrith holds a loop.
  const keeper=bones.keeper=m.bone('Shaft keeper',.56,1.165,-.211,frame)
  if(site==='skenfrith')m.cord(keeper,skin,[[.455,1.107,-.352,1,frame],[.539,1.102,-.242],
    [.56,1.102,-.211],[.56,1.228,-.211],[.539,1.229,-.242],
    [.455,1.12,-.352,1,frame]],.013,.014,hide,6)
  for(const s of sides){
    // Seat small domed studs on the outer face of the hame.
    for(let j=0;j<count;j++){
      const a=1.34-.215*j
      const x=.273*1.092*sin(a)*(1-.092*cos(a))
      m.oval(body,alloy,s*(x+.013),1.264+.332*cos(a),.705-.14*cos(a),
        .016,.022,.011,metal,0,m.lite?4:6)
    }
    if(!m.lite)m.cord(poll,facing,[[.138*s,1.681,1.09],[.144*s,1.729,1.065],
      [.14*s,1.759,1.048],[.124*s,1.791,1.019]],.003,.008,hide,4)
  }
  return (seconds,idle)=>{
    const p=seconds%14.2
    const feel=site==='skenfrith'?tug(p)*idle:0
    if(site==='skenfrith'){
      ears[1].rotation.y+=.47*tug((p+.47)%14.2)*idle
      neck.rotation.y+=.107*feel
      poll.rotation.y+=.042*feel
      poll.rotation.x-=.036*feel
    }
    far()
    const paid=near()
    keeper.position.y=1.165+min(.009,max(-.009,.068*(paid-1.744)+.004*feel))
  }
}
