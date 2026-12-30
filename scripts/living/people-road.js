import {arrivalBeat} from './passenger-motion.mjs'
import {tug} from './draught-cues.mjs'

// Wagon hosts and carters retain their original scale and role seeds.
// Clothes, props and imagined exchanges belong to this journey only.
// The walking porters and the market keep their own kit.
const team={
  // Head, neckline, coat, trim, felt, beard, hands holding a grip, clock.
  coity:['turned','facing',0x91422d,0x405662,0x464b45,1,'L',3.7],
  flint:['coif','lace',0x395142,0x9b6c39,0x653923,3,'R',2.8],
  kenfig:['bare','strap',0x986323,0x753632,0x7b3732,0,'',8.7],
  ogmore:['felt','facing',0x43584a,0x9b733d,0x693630,2,'',4.7],
  rhuddlan:['hood','hood',0x354f66,0x693643,0x805442,1,'LR',3.1],
  skenfrith:['cap','lace',0x783329,0x8e6b36,0x404f59,2,'L',0],
  tenby:['bare','strap',0x3b5364,0x834131,0x57463a,3,'',2.9],
  chepstow:['band','facing',0x924328,0x354866,0x533440,2,''],
  denbigh:['fillet','kerchief',0x345a53,0x79313e,0x74353a,0,'R'],
  kidwelly:['turned','strap',0x613244,0x34507b,0x354877,0,''],
  laugharne:['plaits','lace',0x335844,0xa97d42,0x503736,0,'L'],
  raglan:['veil','mantle',0x592e41,0xab783a,0x743648,0,'LR']
}
const {PI,cos,sin}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(p,a,b,c,d)=>ease((p-a)/(b-a))-ease((p-c)/(d-c))

export function outfit(T,look,road){
  const {id}=road
  const [hat,neck,coat,trim,felt,beard,hold,phase]=team[id]
  const rolled=id==='coity'||id==='tenby'||id==='skenfrith'
  const apron=id==='flint'||id==='skenfrith'
  Object.assign(look,{hat,coat,trim,felt,beard,apron,grips:[hold.includes('L'),hold.includes('R')]})
  if(beard===3)look.hair=0x75604d
  if(id==='kenfig')look.hair=0x69351a
  const goods={position:new T.Vector3(),rotation:new T.Quaternion()}
  const point=new T.Vector3(),rotation=new T.Quaternion(),angle=new T.Euler()
  // Attach both hands in one moving object frame before solving the
  // elbows. Lengths are relative to the costume, including the stylus.
  function place(x,y,z,pitch=0,yaw=0,roll=0){
    goods.position.set(x,y,z)
    goods.rotation.setFromEuler(angle.set(pitch,yaw,roll,'YXZ'))
  }
  function palm(x,y,z,pitch=0,yaw=0,roll=0){
    point.set(x,y,z).applyQuaternion(goods.rotation).add(goods.position)
    rotation.setFromEuler(angle.set(pitch,yaw,roll,'YXZ')).premultiply(goods.rotation)
    angle.setFromQuaternion(rotation,'YXZ')
    return [point.x,point.y,point.z,angle.x,angle.y,angle.z]
  }
  // For touches on the vehicle use the physical point on the tilted
  // frame, scaled back into the actor's coordinates. Both functions
  // read the horse's present pose, including when entering a close view.
  function touch(target,offset,pitch,yaw,roll){
    target(point)
    const x=point.x-road.x,z=point.z-road.z,c=cos(road.yaw),s=sin(road.yaw)
    return [(x*c-z*s)/look.size,(point.y-road.y)/look.size+offset,(x*s+z*c)/look.size,pitch,yaw,roll]
  }
  look.road={...road,neck,rolled,phase,goods,place,palm,touch}
}

function attention(t,yaw,down,study,speech,smile){
  const p=t%8.19
  return {yaw,down,focus:.099+.237*study,lift:.099+.18*speech+.1*smile,
    blink:cue(p,1.51,1.59,1.664,1.81)+cue(p,6.56,6.64,6.71,6.859),
    smile,speak:speech*(.42+.245*sin(22*t)+.16*cos(14*t))}
}

function carter({road:r},time,t,breath,visit){
  const {id,phase,goods,palm,place}=r
  const p=(time+phase)%14.2
  const weigh=cue(p,.7,2.37,4.76,6.41),offer=cue(p,7.33,8.53,10.72,12.29)
  const eyes=cue(p,.48,1.86,4.63,5.94)
  const nod=cue(p,8.77,9.12,9.2,9.52)+.79*cue(p,9.61,9.83,9.95,10.19)
  const pitch=sin(t*.78),wave=sin(t*1.34)
  const x=.018*wave,y=1.037+.012*breath,z=.345+.017*pitch
  let left,right,lean=.018+.051*weigh+.027*offer,roll=.028*pitch,twist=.033*wave
  let turn=.079*pitch,dip=.153+.286*weigh+.093*nod
  if(id==='coity'){
    // The left hand lifts the dry braid. The other takes the weight
    // further out under the larger bulb as the bunch rolls over.
    const meeting=visit?.site==='coity'?visit:null
    const inspect=meeting?.inspect||0
    const heft=inspect*cue(p,2.47,2.94,3.09,3.57)
    place(x-.014+.054*inspect,y-.041+.123*weigh+.089*offer+.019*inspect+.043*heft,
      z+.064*weigh+.013*inspect,-.148-.12*weigh-.094*offer+.067*heft,
      -.171+.3*weigh+.19*offer+.162*inspect,.04+.086*weigh-.114*offer-.11*heft)
    left=palm(-.03,.267,0,0,.372)
    right=palm(.046,-.017,0,0,-.534,-PI/2)
    turn-=.16*offer
    twist-=.105*offer
    const poised=meeting?.turn?cue(p,4.09,4.34,5.015,5.99):0
    if(meeting?.glance||poised){
      // Check the weight in both hands, compare it to the basket,
      // then catch the porter's eye and answer as the load goes down.
      const {glance,partnerYaw}=meeting
      const alert=Math.max(glance,poised)
      const compare=inspect*(1-cue(p,3.88,4.31,5.21,5.46))
      const reply=glance*cue(p,4.42,4.57,4.83,5.01)
      const agree=glance*cue(p,4.39,4.65,4.73,5.03)
      turn=turn*(1-glance)+(.94*partnerYaw+.159*compare)*(1-.76*heft)
      dip=dip*(1-alert)+.039*alert+.486*compare+.092*heft+.16*agree
      twist+=.153*partnerYaw
      lean+=.037*inspect+.027*agree
      const down=(.175+.464*eyes)*(1-alert)+.49*compare
      return {left,right,goods,lean,twist,roll,turn,dip,
        gaze:attention(t,.13*turn,down,compare,reply,.048+.114*agree)}
    }
  }else if(id==='flint'){
    place(x-.038+.058*offer,y+.173*weigh+.079*offer,z+.097*weigh+.037*offer,
      -.141*weigh,.133-.41*weigh+.254*offer,.086*weigh*wave)
    left=palm(-.028,-.017,0,0,.496,PI/2)
    right=palm(.126,.117,0,0,-.179)
    turn+=.523*offer
    twist+=.117*offer
    dip-=.119*weigh
  }else if(id==='rhuddlan'){
    // The archer checks the two ends against the length of the timber.
    // Keep the bow well away from the shaft while raising the staple.
    place(.218-.109*weigh+.052*offer,y-.111+.329*weigh+.143*offer,
      z-.074+.129*weigh+.088*offer,.112-.382*weigh,-.46+.51*weigh,-.24+.39*weigh)
    left=[-.293,1.094+.018*wave,.258,.037*breath]
    right=palm(0,.074,0,0,.036-.31*weigh-.13*offer)
    turn+=.143*weigh+.81*offer
    dip-=.127*weigh
    twist+=.163*offer
  }else if(id==='skenfrith'){
    const pull=tug(p)
    place(.154+.032*wave,y+.138+.142*weigh-.067*pull,z-.057+.134*weigh,0,-.058)
    right=palm(0,-.017,0,0,-.263,-PI/2)
    left=r.keeper?r.touch(r.keeper,0,0,-.72+.091*pull,0):[-.36,1.144,.345,0,-.72]
    turn+=.22*weigh-(.83+.157*wave)*pull
    twist-=.13+.076*pull
    dip-=.208*pull+.124*weigh
    lean+=.063*pull
  }else{
    // Short rolls, wrapped wool and the wedge have different centres of
    // gravity. Turn the exposed end of each towards the open court.
    if(id==='kenfig'){
      place(x-.026,y-.023+.098*weigh+.17*offer,z+.045*offer,.03,
        -.31+.123*weigh,.16+.079*weigh-.346*offer)
      turn+=.629*offer-.28*weigh
      lean-=.067*offer
      roll-=.039*offer
    }else if(id==='ogmore'){
      place(x+.024,y-.018+.09*weigh+.058*offer,z+.059*weigh,
        -.202*weigh+.093*offer,.182-.371*weigh,.044+.066*wave)
      turn+=.198*weigh-.406*offer
      twist-=.123*offer
      lean-=.05
    }else{
      place(x,y+.164*weigh+.056*offer,z+.062*weigh,
        .064+.202*weigh*wave,-.16+.391*weigh,-.186*weigh+.161*offer)
      turn+=.212*weigh+.34*offer
      twist+=.107*offer
      dip+=.112*offer
    }
    left=palm(-.123,-.017,0,0,.251,PI/2)
    right=palm(.123,-.017,0,0,-.251,-PI/2)
  }
  return {left,right,goods,lean,twist,roll,turn,dip,
    gaze:attention(t,.13*turn,.175+.464*eyes,eyes,.55*offer,.048+.051*offer)}
}

function welcome({road:r},time,t,breath){
  const {id,goods,place,palm}=r
  const p=arrivalBeat(id,time)
  const check=cue(p,1.61,2.48,4.17,5.63),reply=cue(p,10.34,10.69,11.48,11.82)
  const nod=cue(p,5.28,5.65,5.75,6.21)+cue(p,10.12,10.48,10.59,11.07)
  const listen=cue(p,7.61,8.67,11.97,13.43)
  const wave=sin(1.18*t),sway=cos(.83*t)
  const y=1.087+.009*breath,z=.331+.012*wave
  let left,right,turn=.045*wave,lean=.051+.048*nod,twist=.027*sway,roll=.02*wave
  let dip=.024+.082*nod,study=check
  if(id==='kidwelly'){
    // The greeting arrives from the open window. Turn the empty palm
    // outwards and bring it back over the heart in acknowledgement.
    const salute=cue(p,2.57,3.43,4.63,5.55)
    const chest=cue(p,4.65,5.74,7.09,8.46)+cue(p,9.27,10.07,11.92,13.05)
    left=r.rail?r.touch(r.rail,.018,0,-.093,-PI/2):[-.311,1.472,.547,0,-.451,-PI/2]
    right=[.204+.11*salute-.181*chest,y-.104+.489*salute+.31*chest,
      .237+.107*salute-.01*chest,.37-1.61*salute-.587*chest,
      -.23+.38*salute-.84*chest,.051+.978*salute-.057*chest]
    dip-=.286*check
    study=0
    turn-=.061
    lean+=.041
  }else if(id==='laugharne'){
    place(-.204+.041*check,y+.028+.124*check+.064*listen,z+.062*check,
      -.056+.174*check,.388+.38*wave,-.08-.206*check)
    left=palm(0,.061,0,0,-.119)
    right=[.143+.193*reply,y-.077+.23*reply+.078*check,.245+.135*reply,
      .305-.53*reply,-.611+.983*reply,-.17-.99*reply]
    dip+=.244*check
    turn-=.139*check-.094*reply
    roll+=.031*check
  }else if(id==='chepstow'){
    place(-.092+.054*check,y+.094+.077*check,z+.073+.012*check,.177,.256,-.011)
    left=palm(0,-.017,0,0,.067,PI/2)
    const smooth=.054*sin(3.62*t)*check
    right=palm(.141-.118*check+.156*reply,.101-.033*check+.138*reply,
      smooth+.105*reply,-.163+.013*reply,-.896+.744*reply,1.31+.26*check-2.15*reply)
    turn+=.149*reply-.125*check
    dip+=.46*check
  }else if(id==='denbigh'){
    // The tip of the stylus, 105 mm below its grip, arrives at the
    // wax surface exactly. Lift it before looking towards the speaker.
    place(-.054,y+.119+.048*check,z+.07+.017*check,.144,-.185,.035*wave)
    left=palm(0,-.017,0,0,.287,PI/2)
    const a=.54+.029*wave,b=-.66
    const x=.006+.042*sin(4.7*t),h=.018+.074*(1-check)
    right=palm(x+.105*sin(a)*cos(b),h+.105*cos(a),
      .018*wave-.105*sin(a)*sin(b),0,b,-a)
    dip+=.209+.223*check-.211*listen
    turn-=.105*(1-listen)
    lean+=.042*check
  }else{
    place(-.094+.014*wave,y+.173+.104*check+.078*listen,z+.069+.021*check,
      -.064*check,.968+.067*wave,-.171-.118*check+.063*listen)
    left=palm(-.152,.05,0,0,-.622)
    right=palm(.152,.05,0,-.241,-1.12)
    dip+=.303*check
    turn+=.173*check
    roll+=.043*check
  }
  // Ease the eyes up before the nod, then meet the passenger's gaze.
  // Height and distance to the two benches differ by several inches.
  const high=id==='laugharne'||id==='raglan'?.262:.365
  const away=id==='kidwelly'?.037:id==='chepstow'?-.06:0
  dip-=high*listen
  turn+=away*listen
  return {left,right,goods,lean,twist,roll,turn,dip,
    gaze:attention(t,.11*turn,.513*study-.085*listen,study,reply,.041+.13*listen+.093*nod)}
}

export function roadside(look,time,t,breath,visit){
  return look.road.kind==='carriage'?welcome(look,time,t,breath):carter(look,time,t,breath,visit)
}
