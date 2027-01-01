// Horse and rail landmarks are in the yard. Hands and arms are solved
// inside the scaled costume. Only the points need the scale correction.
const {PI,sin,cos,atan2}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const hold=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

export function prepareHandler(T,look,handler,ground){
  const {yaw,x,y,z,side,indoors,kind,id}=handler
  const {size,role}=look
  const c=cos(yaw),s=sin(yaw)
  const point=(u,h,v)=>[((u-x)*c-(v-z)*s)/size,(h-y)/size,((u-x)*s+(v-z)*c)/size]
  if(kind==='stable'){
    const rail=point(side*(1.159+.021*size),1.1025+.030*size,indoors?(side>0?.44:-.226):1.045)
    const coil=point(side*1.36,.98,indoors?(side>0?-.212:.343):.594)
    look.handler={...handler,rail,coil}
    if(!indoors){
      look.handler.mouth=new T.Vector3()
      look.handler.post=id==='coity'||id==='kidwelly'||id==='white-castle'
    }
  }else if(role==='groom'){
    const v=()=>new T.Vector3()
    look.handler={...handler,aim:v(),up:v(),normal:v(),across:v(),wrist:v(),shoulder:v(),
      axes:new T.Matrix4(),angles:new T.Euler(),local:new T.Matrix4().makeRotationY(-yaw)}
  }else{
    const staff=role==='pilgrim'?(ground?.(-.341,.327)??0):0
    look.handler={...handler,staff}
    look.grips[1]=role==='archer'||id==='pennard'
  }
}

// Outside, follow the poll down to the manger. At the near post some
// grooms check the fittings, others watch the lead slip through the ring.
// Each uses the actor's seeded clock, including when seeking to a still.
function atRail(h,t,size,cut,breath,dip,lift,left,right){
  const {mouth,post,x,y,z,yaw}=h
  const q=t%12.7,delay=.51*cut
  const watch=a=>hold(q+a-delay,8.28,8.99,10.15,10.92)*(1-.52*dip)
  const glance=watch(.174),check=watch(0)
  const settle=hold(q,4.14,4.67,4.96,5.82)*lift
  const nod=hold(q-delay,9.24,9.58,9.64,10.08)
  const pay=post?0:check
  // Rest the wrist after lifting clear of the timber. The loose end of
  // the lead follows the opposite palm as the groom inspects the bight.
  right[0]+=(post?.032:-.021)*settle
  right[1]-=(post?.036:.019)*settle
  right[3]+=.155*settle
  right[5]+=(post?.17:-.09)*settle
  left[1]+=.046*pay
  left[2]+=.021*pay
  left[3]-=.14*pay
  let bearing=.352-.17*dip,pitch=.102+.172*dip
  if(h.muzzle?.(mouth)){
    const dx=mouth.x-x,dz=mouth.z-z,c=cos(yaw),s=sin(yaw)
    const across=dx*c-dz*s,ahead=dx*s+dz*c
    bearing=atan2(across,ahead)
    pitch=atan2(1.59*size+y-mouth.y-.25+.16*dip,Math.hypot(across,ahead))
  }
  const pan=(post?.65:-.74)-bearing,lower=(post?.69:.85)-pitch
  const turn=.79*(bearing+pan*check)+.024*breath+.072*settle
  const look=.71*(pitch+lower*check)+.095*nod+.015*breath
  const gaze={
    yaw:(bearing+pan*glance-turn)/.36,down:(pitch+lower*glance-look)/.38,
    blink:hold(q,2.54,2.615,2.661,2.78)+hold(q-delay,8.18,8.26,8.29,8.41),
    focus:.19+.27*glance+.086*dip,lift:.084+.21*settle,smile:.033+.105*settle,speak:0
  }
  return {left,right,turn,dip:look,gaze,
    lean:.077+.071*dip+.02*breath+.051*check-.026*settle,
    twist:.153*turn-.042*dip-.044*pay,
    roll:.013*sin(.76*t)+.033*pay-.024*settle}
}

function brace({handler:h,size,cut},t,breath){
  const {side,yaw,indoors,rail,coil}=h
  const dip=h.feeding()
  const q=t%12.7
  // Lift vertically over the top arris before moving the hand away.
  // Keep the left bight outboard even at the two opposite indoor posts.
  const lift=hold(q,3.23,4.37,6.35,7.61)*(1-dip)
  const loose=lift*lift
  const slack=.5-.5*cos(1.68*t)
  const left=[coil[0]+.011*breath,coil[1]+(.098*dip+.029*slack)/size,
    coil[2]+.016*dip,.065+.056*slack,-side*PI/2-yaw,.025+.042*breath]
  const right=[rail[0]+(.048-.118*cut)*loose,rail[1]+(.141+.093*cut)*lift,rail[2]-.118*loose,
    .026-.475*loose,-1.35+(side<0?PI:0)-yaw-.486*loose,PI/2-1.12*loose]
  if(!indoors)return atRail(h,t,size,cut,breath,dip,lift,left,right)
  const check=hold(q,8.71,9.42,10.31,11.44)*(1-dip)
  const turn=side*(indoors?.302:.047)+.048*sin(.85*t)-.46*check+.112*lift
  return {left,right,turn,dip:.075+.181*dip+.431*check+.031*breath,
    lean:.082+.081*dip+.02*breath,twist:.116*turn-.045*dip,roll:.013*sin(.76*t)}
}

function smooth({handler:h,size,broad,cut,seed},t,breath){
  const {aim,up,normal,across,wrist,shoulder,axes,angles,local}=h
  h.cheek(aim,up,normal)
  aim.set(aim.x-h.x,aim.y-h.y,aim.z-h.z).applyMatrix4(local).divideScalar(size)
  up.transformDirection(local)
  normal.transformDirection(local)
  across.crossVectors(up,normal).normalize()
  up.crossVectors(normal,across)
  // The fingertips follow the leather upwards. A thumb by the buckle,
  // a long stroke or a shorter double rub according to the groom.
  const k=seed%3
  const stroke=k===0?.015*sin(2.3*t):k===1?.026*sin(2.88*t):.014*sin(4.79*t)+.009*cos(2.11*t)
  aim.addScaledVector(up,stroke).addScaledVector(normal,-.008+.15*stroke)
  axes.makeBasis(normal,across,up)
  // Predict the wrist in a forward lean, including the hand offset.
  // Begin to release before the straight-arm limit of the hinge.
  wrist.set(.013,0,-.064).applyMatrix4(axes).add(aim)
  angles.set(.24,-.32,.017,'XYZ')
  shoulder.set(.18*broad,.381,0).applyEuler(angles).add(across.set(-.013*sin(.73*t),1+.003*breath,0))
  const reach=wrist.distanceTo(shoulder)
  const lift=ease((.766-reach)/.255)
  const follow=ease((.819-reach)/.224)
  angles.setFromRotationMatrix(axes,'YXZ')
  const wave=sin(t*1.17)
  const mix=(a,b)=>a+(b-a)*lift
  const right=[mix(.181+.041*wave,aim.x),mix(1.112+.14*cut+.044*breath,aim.y),
    mix(.246+.045*wave,aim.z),mix(-.16-.16*wave,angles.x),mix(-.35,angles.y),mix(-.17,angles.z)]
  const left=[-.239-.018*breath,1.018+.08*follow+.031*wave,.208+.054*follow,.09,.184,-.041*wave]
  const check=hold(t%14.3,7.4,8.6,9.35,10.12)*(1-follow)
  return {left,right,lean:.026+.214*follow+.01*breath,twist:-.043-.277*follow,
    roll:.017*follow+.014*wave*(1-follow),turn:.83*atan2(aim.x,aim.z)-.34*check+.029*wave,
    dip:.61*atan2(1.61-aim.y,aim.z)+.411*check+.028*breath}
}

function inspect({role,handler:h},t,breath){
  const q=t%13.4,raise=hold(q,.69,2.34,4.75,6.05),offer=hold(q,7.42,8.51,10.82,12.71)
  const wave=sin(t*1.61)
  const lean=.024+.08*offer+.014*breath
  const roll=.023*wave,twist=-.04-.18*offer
  let left,right,turn=.17+.07*sin(.91*t),dip=.13+.026*breath
  if(role==='pilgrim'){
    left=[-.341,1.13+h.staff,.327]
    right=[.233+.132*raise-.233*offer,1.025+.391*raise+.198*offer,.211+.239*raise+.302*offer,
      .414-.987*raise-.495*offer,-.55+.988*raise+.308*offer,-.49*offer]
    turn+=.31*raise-.325*offer
    dip-=.085*raise
  }else if(role==='archer'){
    // Hold the inward-facing string clear of the raised hasp.
    left=[-.38,1.095+.017*wave,.321,.038*breath]
    right=[.18-.14*raise+.038*offer,1.038+.281*raise+.164*offer,.239+.117*raise+.235*offer,
      .186-.29*raise-.347*offer,-.32-.28*raise+.68*offer,.148*raise+.109*wave]
    turn-=.115*raise-.19*offer
    dip+=.276*raise+.081*offer
  }else{
    const jug=h.id==='pennard'
    const x=-.026*raise+.036*offer+.018*wave
    const y=(jug?1.114:1.038)+.118*raise+.052*offer+.014*breath
    const z=.321+.057*raise+.112*offer
    left=jug?[x-.022,y-.096,z,0,0,PI/2]:[x-.089,y,z,0,0,PI/2]
    right=jug?[x+.164,y+.046,z]:[x+.089,y,z,0,0,-PI/2]
    turn-=.16*raise+.34*offer
    dip+=.42*raise+.142*offer
  }
  return {left,right,turn,dip,lean,twist,roll}
}

export function handling(look,t,breath){
  if(look.handler.kind==='stable')return brace(look,t,breath)
  return look.role==='groom'?smooth(look,t,breath):inspect(look,t,breath)
}
