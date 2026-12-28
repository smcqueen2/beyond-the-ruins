import {workshopTime,blows,cuttingEdge,guilds} from './guilds.mjs'

// All dimensions in metres. Reach is the centre of the right grip to
// the centre of the striking face, measured along the mallet handle.
const tools={
  mason:{length:.207,grip:.111,reach:.246,face:.066,radius:.059},
  cooper:{length:.192,grip:.101,reach:.218,face:.06,radius:.048},
  carpenter:{length:.224,grip:.12,reach:.232,face:.071,radius:.047}
}
const {PI,cos,sin,atan2,acos,max,min}=Math
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const pulse=(p,a,b,c,d)=>ease((p-a)/(b-a))-ease((p-c)/(d-c))
// The mallet is turned within the right fist. Its striking surface
// remains square to the chisel as the forearm rises behind it.
export const gripTurn=.64

export function equip(look,{site,dy=0}={}){
  const {role,cut,fringe}=look
  site??=Object.keys(guilds).find(id=>guilds[id].role===role)
  const fine=site==='grosmont'
  const peg=role==='carpenter'&&site!=='pennard'
  const drift=role==='cooper'||peg
  const kit=fine?{length:.177,grip:.092,reach:.208,face:.054,radius:.045}:tools[role]
  look.artisan={...kit,site,dy,fine,peg,drift}
  look.size=1
  look.step=0
  look.broad=role==='mason'?1.023+cut*.055:.962+.078*fringe
  look.apron=role!=='carpenter'||fringe>.78
  look.grips=[true,true]
}

// Unit Y of a YXZ hand frame. The left hand holds the upright chisel.
// The same axis runs along the handle of the mallet in the right fist.
function up(pitch,yaw,bank){
  const s=sin(bank),c=cos(bank)
  return [-s*cos(yaw)+c*sin(pitch)*sin(yaw),c*cos(pitch),
    s*sin(yaw)+c*sin(pitch)*cos(yaw)]
}

// The wrist winds up slowly, accelerates to contact, then springs back.
// Use the same scene clock as the chips, including on pause and replay.
function swing(p,cut){
  let height=.24,follow=0
  for(let j=0;j<blows.length;j++){
    const d=p-blows[j],rise=j===1?.455:.682
    const strength=(j===1?.53:j===2?.93:.8)*(.86+.22*cut)
    if(d>=-rise&&d<=0){
      const u=(d+rise)/(rise-.237)
      height=d<-.237?.24+(strength-.24)*ease(u):strength*(1-(1+d/.237)**2)
    }else if(d>0&&d<.213){
      const u=d/.213
      height=.24*(1-(1-u)**3)+.074*sin(PI*u)**2
    }
    follow+=pulse(d,-.236,.028,.112,.358)
  }
  return {height,follow}
}

export function making({artisan,role,fringe,cut,phase},time,t){
  const {site,dy,length,grip,reach,face,fine,drift}=artisan
  const p=workshopTime(site,time)
  const {height,follow}=swing(p,cut)
  const read=pulse(p,2.38,2.97,3.23,3.75)
  const inspect=pulse(p,4.96,5.71,6.17,6.78)
  const lift=pulse(p,5.43,6.02,6.47,7.33)
  const aside=pulse(p,5.99,6.43,6.73,7.35)
  const rest=pulse(p,4.83,5.79,7.19,7.95)+.61*read
  const bias=sin(phase)
  const slant=drift?.057:fine?.209:.135
  const yaw=.52+.109*fringe+.133*inspect
  const bank=slant+.033*bias+.036*read-.141*lift
  const pitch=-.068-.105*slant-.027*cut-.18*lift
  const axis=up(pitch,yaw,bank)
  const x=cuttingEdge[0]-.055*lift,y=cuttingEdge[1]+dy+.059*lift
  const z=cuttingEdge[2]+.478-.037*lift
  const left=[x+grip*axis[0],y+grip*axis[1],z+grip*axis[2],pitch,yaw,bank]

  // At impact the normal of the flat striking face is exactly opposite
  // the tool axis. Solve the grip from this condition. The cap lands in
  // the middle of the face even for different mallets and chisel angles.
  const bearing=-.14+.035*bias,cs=cos(bearing),sn=sin(bearing)
  const turn=acos(axis[0]*cs-axis[2]*sn)
  const rake=atan2(axis[0]*sn+axis[2]*cs,axis[1])
  const stick=up(rake,bearing,turn)
  const distance=length+face
  const rise=height*(fine?.81:1)
  const right=[
    x+axis[0]*distance-stick[0]*reach+.152*rise+.087*rise**2+.287*rest,
    y+axis[1]*distance-stick[1]*reach+.092*rise-.169*rest,
    z+axis[2]*distance-stick[2]*reach+.035*rise-.053*rest,
    rake-.13*rise+.195*rest,bearing+.188*rise-.14*rest,
    turn-rise-.55*rest
  ]
  const load=role==='mason'?.172:role==='carpenter'?.114:.092
  const breath=sin(1.41*t)
  const bend=load+.11*follow+.106*read+.098*inspect+.017*breath
  const lean=.207+.079*cut+.069*read+.058*follow+.083*inspect-.12*aside-.062*rise
  const twist=-.094+.078*bias+.081*rise-.062*follow+.085*inspect
  const roll=.032*bias-.043*rise+.026*follow+.013*sin(t*.73)
  const look=(bias>0?.78:-.74),eye=pulse(p,5.86,6.3,6.62,7.2)
  const dip=.702-.117*rise+.054*read-.577*aside+.021*breath+.056*follow
  const blink=t%4.68
  return {left,right,bend,lean,twist,roll,dip,turn:-.184+look*aside+.046*rise-.065*inspect,
    gaze:{yaw:-.11+.57*look*eye+1.7*look*(eye-aside)+.147*rise,
      down:.812-.692*eye-.127*rise+.076*read,
      blink:pulse(blink,2.64,2.7,2.75,2.88),smile:.025+.13*aside,
      lift:.046+.197*aside+.121*rise,focus:.256+.106*read-.17*aside,speak:.08*inspect}}
}
