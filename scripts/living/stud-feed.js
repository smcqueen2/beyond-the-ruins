// The crib in trade-yard.js sits at x = -.899, z = .871. Its top
// rails are just over 1 m high. Use the yard's metres for the guide
// and adjust the reach for the height of each standing pony.
const {PI,cos,sin,min,max}=Math
function ease(t){return t<=0?0:t>=1?1:t*t*(3-2*t)}
function visit(t,start,end,inTime,outTime){
  return ease((t-start)/inTime)*ease((end-t)/outTime)
}

// A translating joint follows the snap below the cheek piece. A line
// tied to this joint can hang in gravity even when the head turns.
function track({body,neck,poll},bit){
  const offset=bit.position.clone().sub(body.position).sub(neck.position).sub(poll.position)
  return ()=>bit.position.copy(offset).applyQuaternion(poll.quaternion).add(poll.position)
    .applyQuaternion(neck.quaternion).add(neck.position)
    .multiply(body.scale).applyQuaternion(body.quaternion).add(body.position)
}

export function packLead(m,bones){
  const {grip,poll}=bones
  const {x,y,z}=grip.position,side=Math.sign(x)
  const bit=m.bone('Halter end',.113*side,1.407,1.257)
  const loop=m.bone('Lead bight',0,-.28,0,grip)
  const start=bit.position
  const path=[]
  const n=m.lite?10:16
  for(let j=0;j<=n;j++){
    const t=j/n,f=1-t,bow=sin(t*PI)
    path.push([start.x*f+x*t+side*.036*bow,start.y*f+y*t-.094*bow,
      start.z*f+z*t+.054*bow,1,bit,grip,t])
  }
  // The slack hangs from the opposite side of the palm and is paid
  // out through the grip as the horse looks away from the handler.
  const turns=m.lite?9:16
  for(let i=1;i<=turns;i++){
    const t=i/turns,a=PI*t,f=sin(a)
    path.push([x+.033*side*f,y-.28*f,z+.052*sin(2*a),1,grip,loop,f])
  }
  m.cord(bit,0xa37e4c,path,.0095,.0095,.21,m.lite?4:6)
  if(!m.lite){
    const twist=path.map(([x,y,z,...rest],i)=>[x+.008*cos(i*2),y+.008*sin(i*2),z+.006*cos(i*2),...rest])
    m.cord(bit,0xc39a60,twist,.003,.003,.15,3)
  }
  m.oval(poll,0x8f6a3e,start.x,start.y,start.z,.016,.018,.022,.21,0,m.lite?4:8)
  m.oval(grip,0x997346,x,y,z,.013,.018,.019,.21,0,m.lite?4:6)
  bones.follow=track(bones,bit)
  bones.pay=()=>{loop.position.y=-min(.55,max(.085,(1.55-start.distanceTo(grip.position))*.5))}
}

// A sliding rope runs through an iron eye above the side rail. The
// cheek end translates, so the line doesn't wind around the muzzle
// when turning. The free bight at the palm pays out during the reach.
function line(m,{body,neck,poll,grip},scale,side){
  const {bone,cord,oval,lite}=m
  const x=1.159*side/scale.x,y=(side<0?1.235:1.204)/scale.y,z=(side<0?.324:.793)/scale.z
  const ring=bone('Rail eye',x,y,z)
  const bit=bone('Halter end',.113*side,1.407,1.257)
  const loop=bone('Lead bight',0,-.33,0,grip)
  const iron=0x575144,rope=0x9c7345
  const path=Array.from({length:15},(_,i)=>[x,y+.042*cos(i*PI/7),z+.042*sin(i*PI/7)])
  cord(ring,iron,path,.008,.008,-1.3,5)
  cord(ring,iron,[[x,1.082/scale.y,z],[x,y-.042,z]],.013,.013,-1.3,5)
  oval(ring,iron,x,1.104/scale.y,z,.029,.009,.026,-1.3,0,6)
  const start=bit.position.clone(),h=grip.position
  const points=[]
  for(let j=0;j<=12;j++){
    const t=j/12,f=1-t
    points.push([start.x*f+x*t,start.y*f+(y-.028)*t-(side<0?.021:.049)*sin(PI*t),
      start.z*f+z*t+.065*sin(PI*t),1,bit,ring,t])
  }
  for(let j=1;j<=9;j++){
    const t=j/9,f=1-t
    points.push([x*f+h.x*t+side*.112*sin(PI*t),(y-.028)*f+h.y*t-.024*sin(PI*t),
      z*f+h.z*t,1,ring,grip,t])
  }
  for(let j=1;j<=16;j++){
    const a=j*PI/16,f=sin(a)
    points.push([h.x+side*.018*f,h.y-.33*f,h.z+.044*sin(2*a),1,grip,loop,f])
  }
  cord(bit,rope,points,.009,.009,.19,lite?4:6)
  if(!lite){
    const twine=points.map(([x,y,z,...rest],i)=>[x,y+.008*sin(i*2),z+.008*cos(i*2),...rest])
    cord(bit,0xc59860,twine,.003,.003,.13,4)
  }
  oval(poll,rope,start.x,start.y,start.z,.016,.018,.022,.21)
  oval(grip,rope,h.x,h.y,h.z,.014,.019,.019,.21)
  const follow=track({body,neck,poll},bit)
  return ()=>{
    follow()
    const reach=bit.position.distanceTo(ring.position)
    loop.position.y=-min(.645,max(.092,(2.22-reach)*.5))
  }
}

// A few bent stems follow the bottom lip after the horse draws back.
// At rest the stems are drawn entirely inside the closed lips.
function hay(m,{jaw}){
  const stems=m.bone('Hay stems',0,-.25,.144,jaw)
  for(let i=0;i<(m.lite?3:7);i++){
    const x=.057*sin(13*i+1),z=.094+.033*cos(i*9)
    m.cord(stems,i%2?0xc29e58:0xe3c077,[[x*.36,1.391,1.362],
      [x,1.394+.022*sin(i*3),1.362+z*.54,.87],
      [x*2.18,1.356+.039*sin(i*6),1.362+z,.16]],.0035,.0026,.14,3)
  }
  return stems
}

export function stallFeeding(T,m,bones,scale,side,seed){
  const {neck,poll,jaw,ears,nostrils}=bones
  const rope=line(m,bones,scale,side),stems=hay(m,bones)
  bones.mouth=stems
  const target=new T.Quaternion(),aim=new T.Euler()
  const cycle=16.4+(seed%47)*.083,span=3.1+((seed>>>9)%19)*.104
  const phase=((seed>>>13)%211)*cycle/211
  const rate=5.31+(seed%23)*.066
  const pitch=.348+(1.198-1.118/scale.y)/.97
  const turn=-1.11-.024*sin(seed)
  return (time,idle)=>{
    const t=(time+phase)%cycle
    const down=idle*visit(t,.61,4.6+span,2.03,1.96)
    const listening=idle*visit(t,.12,5.25+span,.44,1.19)
    const gather=idle*visit(t,2.49,2.74+span,.24,.49)
    const chew=idle*visit(t,2.57,6.79+span,.32,1.31)
    const rhythm=t*rate+.39*sin(2.31*t)
    const bite=.5+.5*sin(rhythm)
    const pull=.018*sin(3.87*t)+.013*cos(rhythm)
    if(down){
      // Yaw first so the crest bends into the turn without twisting the
      // shoulder. The poll opens in opposition to the descending neck.
      aim.set(pitch+pull,turn+.022*sin(1.9*t),.013*sin(t),'YXZ')
      neck.quaternion.slerp(target.setFromEuler(aim),down)
      poll.rotation.x+=down*(-.504-.73*pull-.032*sin(t*2.86)-poll.rotation.x)
      poll.rotation.y+=down*(-.118+.044*cos(t*2.51)-poll.rotation.y)
      poll.rotation.z+=down*(.066*sin(t*2.4)-poll.rotation.z)
    }
    if(listening){
      ears[0].rotation.y-=.39*listening
      ears[0].rotation.x+=.15*listening
      ears[1].rotation.y+=.22*down
      ears[1].rotation.x-=.17*down
    }
    if(chew){
      jaw.rotation.x+=.031*bite*chew
      jaw.position.x+=.006*sin(rhythm-.97)*chew
      for(let i=0;i<2;i++)nostrils[i].scale.z+=.091*gather*(1-bite)
    }
    // The short pieces in the rack spring back as the same tuft pulls
    // free of the pressed hay. Signed time keeps random seeks reversible.
    const take=span+2.17
    bones.tug=t-take
    const tuft=idle*visit(t,take,span+5.94,.37,2.58)
    stems.scale.setScalar(.001+tuft*(.91+.09*bite))
    stems.rotation.x=.21*chew*cos(rhythm+.65)
    rope()
    return down
  }
}
