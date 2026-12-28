import {sculpt} from './stud-mesh.js'

const {PI,cos,sin,atan2,acos,hypot,abs,max,min,floor}=Math
const tau=2*PI
const clamp=x=>max(0,min(1,x))
const soft=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,u)=>a+(b-a)*u
const sides=[-1,1]
const stream=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)

// Breast, mantle, wing coverts, flight feathers, tail and legs.
// The bird's build and the movement cycle are independent of detail level.
const hens=[
  [0x915638,0xc48a49,0x864428,0x573527,0x332627,0x9b7745],
  [0xc4ac87,0xb2956c,0xb5996c,0x4e4740,0x332f2b,0xaa8644],
  [0x473e39,0x8f613e,0x3d3837,0x332a28,0x242725,0x8c7555],
  [0xa37540,0xdfad66,0xaf763f,0x6e422c,0x603521,0xbd883c],
  [0x645952,0xbcb5a2,0x585450,0x48443d,0x2c2b29,0x957a52],
  [0xded4bc,0xe5d4b3,0xd8cdb6,0xb7ad99,0xb1a48f,0xb68847]
]
const males=[
  [0x302c29,0xbd6823,0x933e18,0x343736,0x213431,0xb08242],
  [0x43352e,0xcb9b53,0x805032,0x3b3835,0x24302c,0xa17a41],
  [0x70321d,0x9a411d,0x75321f,0x382f2a,0x242728,0xa78345]
]

// An arched vane with a narrow quill and a rounded or tapering tip.
// The cross section turns with the shaft in the plane of the feather.
function feather(T,m,bone,start,end,bow,width,tint,wing,point,barred=false){
  const [x,y,z]=start,dx=end[0]-x,dy=end[1]-y,dz=end[2]-z
  const ink=new T.Color(tint),warm=new T.Color(0xe1ca99),tone=new T.Color()
  m.grid(bow>.08?m.lite?6:11:m.lite?3:6,4,(_,u,v,s,c)=>{
    const slope=dy+4*bow*(1-2*u)
    const l=hypot(dz,slope)
    const span=width*max(0,sin(PI*u))**(point?.66:.32)*(point?1.38-.88*u:1)
    const side=span*s,depth=span*(.186*c+.132*s*s+.052)
    const sideX=wing?0:.51,sideY=wing?1:x<0?-.86:.86
    const cross=sideY*side+sideX*depth
    const shade=(.92-.23*s*s+.18*u)*(barred&&u>.62&&u<.81?1.24:1)
    tone.copy(ink).lerp(warm,barred&&u>.84?.23:(.006+.013*abs(c))*(1-s*s))
    m.vertex(x+dx*u+(sideX*side-sideY*depth),y+dy*u+4*bow*u*(1-u)-dz/l*cross,z+dz*u+slope/l*cross,
      tone,shade,.86,v*.21,u*.73,bone)
  })
}

function cover(T,m,joints,palette,male,barred,random){
  const {body,wings,tail}=joints
  const [breast,mantle,wing,flight,plume]=palette
  const {grid,vertex,oval,lite}=m
  const base=new T.Color(breast),dark=new T.Color(flight),tone=new T.Color(),gold=new T.Color(mantle)
  // Vent to breast. The back dips before the saddle and the crop
  // curves up into the neck. Darken the down underneath the folded wing.
  const shape=[
    [-.166,.233,.233,0],[-.149,.263,.184,.044],[-.123,.28,.143,.07],
    [-.086,.29,.117,.086],[-.035,.293,.103,.097],[.016,.302,.109,.099],
    [.054,.318,.12,.094],[.09,.326,.142,.083],[.12,.307,.167,.069],
    [.14,.282,.193,.047],[.152,.261,.222,.028],[.155,.244,.244,0]
  ]
  grid(shape.length-1,lite?10:18,(i,t,u,s,c)=>{
    const [z,top,bottom,w]=shape[i]
    const down=.007*sin(7*i+11*c)*sin(4*c)
    tone.copy(base).lerp(dark,max(0,-.55*c)).lerp(gold,max(0,c*.64)*soft((z+.15)/.23))
    vertex(w*s*(1+down),mix(bottom,top,.5+.5*c),z,tone,.82+.23*c+.062*cos(8*i+12*c),.86,u*2,t,body)
  },true)
  oval(tail,wing,0,.257,-.132,.066,.056,.066,.86,.56,lite?6:10)
  for(const [k,sign] of sides.entries()){
    const b=wings[k]
    oval(body,breast,.043*sign,.135,-.013,.037,.055,.052,.91,.42,lite?6:10,.74)
    // Convex leading edge and layered primary and covert rows.
    grid(7,lite?6:12,(_,u,v,s,c)=>{
      const a=PI*(u-.5),r=cos(a),d=sin(a)
      const x=(.084+.006*r-.033*d*d)*sign+.017*s*r
      vertex(x,.224+.063*r*c+.016*d,-.036+.143*d,lite&&u<.28?flight:wing,.74+.25*c+.071*d,.93,v,1-u,b)
    },true)
    for(let row=0;row<(lite?1:2);row++){
      const n=row?7:lite?5:8
      for(let i=0;i<n;i++){
        const q=i/(n-1),h=q*(1-q)
        const x=(.089+.105*h)*sign,y=.187+.082*q+.003*(random()-.5)
        const z=row?.074:.041
        const reach=(row?.128+.008*q:.198+.017*q)+.016*random()
        const tone=row||lite||i>=5?wing:flight
        feather(T,m,b,[x*(row?.91:.89),y,z],[x*(row?1.12:.80),y-.016+.006*q,z-reach],
          row?.009:.006,.017+random()*.005,tone,true,false,barred)
      }
    }
    // Fan the rectrices up behind the saddle. Longer sickles on
    // the cockerel curve down over the stiffer, shorter inner fan.
    const num=lite?3:5
    for(let i=0;i<num;i++){
      const q=i/(num-1)
      feather(T,m,tail,[sign*.024,.23,-.098],
        [sign*(.011+.054*q),.361-.089*q+(male?.049:0)+random()*.007,-.254-.016*q+(male?-.02:0)],
        .024,.025+random()*.009,plume,false,false,barred)
    }
    if(male)for(let i=0;i<(lite?2:4);i++){
      const q=i/3
      feather(T,m,tail,[sign*(.009+.019*q),.25,-.108],
        [sign*(.037+.048*q),.267-.077*q,-.35+.04*q],
        .168-.064*q,.025-.003*q,i%2?flight:plume,false,true)
    }
    for(let i=0;i<(lite?2:5);i++){
      const q=(i+.5)/(lite?2:5)
      feather(T,m,tail,[sign*.036*q,.265,-.054],
        [sign*(.022+.061*q),.284-.049*q,-.211+.023*q],
        .038,.023,male?mantle:wing,false,true)
    }
  }
}

function face(T,m,joints,palette,male,random){
  const {neck,head,wattle,eyes}=joints
  const [breast,mantle]=palette
  const {grid,vertex,cord,oval,lite}=m
  const red=male?0xab261a:0xa33425
  const dye=new T.Color(mantle),ink=new T.Color(),chest=new T.Color(breast)
  // Hackles overlap the crop. The crown and jaw follow the separate
  // head joint, preserving the eye line while the neck folds to peck.
  const collar=[
    [.221,.081,.063,.063],[.242,.079,.084,.082],[.269,.079,.081,.081],
    [.297,.083,.068,.068],[.319,.091,.054,.059],[.346,.111,.045,.049],
    [.366,.127,.04,.042],[.383,.134,.031,.032],[.395,.138,.006,.016]
  ]
  grid(collar.length-1,lite?12:22,(i,t,u,s,c)=>{
    const [y,z,w,d]=collar[i],barb=.5+.5*cos(u*tau*9+2*t)
    ink.copy(dye).lerp(chest,(1-soft((t-.2)/.65))*(male?.2:.84))
    const k=soft((t-.475)/.5)
    vertex(s*w,y,z+d*c,ink,.72+.28*barb+.12*t,.89,u*1.5,t,neck,head,k)
  })
  for(const side of sides)for(let i=0;i<(lite?3:7);i++){
    const q=(i+.5)/(lite?3:7),a=PI*q
    const ux=side*sin(a),uz=cos(a)
    const sweep=male?.024:.006
    cord(neck,mantle,[[.035*ux,.354,.116+.034*uz,.32],[.058*ux,.316,.092+.061*uz,.89],
      [.081*ux,.273,.079+.083*uz,1],[.084*ux,.247-sweep*(.3+q),.078+.086*uz-.018*q,.025]],
      lite?.021:.014,.004,.88,lite?4:6,[uz,0,-ux])
  }
  // Back of skull, cheeks, brow and bill root.
  const skull=[
    [.336,.134,0,0],[.344,.137,.023,.031],[.351,.137,.032,.046],
    [.366,.14,.039,.052],[.383,.139,.038,.046],[.395,.138,.031,.036],
    [.404,.135,.02,.024],[.407,.134,0,0]
  ]
  grid(skull.length-1,lite?10:16,(i,t,u,s,c)=>{
    const [y,z,w,d]=skull[i]
    vertex(w*s,y,z+d*c,mantle,.82+.18*t,.82,u,t,head)
  })
  const h=(male?.049:.022)*(.87+.25*random())
  const points=(male?5:3)+floor(2*random()),lean=.007*(random()-.5)
  grid(points*(lite?2:5),lite?4:6,(i,t,u,s,c)=>{
    const edge=sin(t*PI)**.58
    const tooth=(.5-.5*cos(points*t*tau))**.44
    const crest=h*edge*(.55+.42*tooth+.096*sin(t*13.4))+.011
    const fraction=.5+.5*c
    vertex(.0075*s*edge+lean*fraction,.391+crest*fraction-.012*(2*t-1)**2,
      .076+.103*t-.014*fraction,red,.73+.30*fraction,.22,u,t,head)
  },true)
  for(const sign of sides){
    oval(head,red,sign*.029,.369,.155,.012,.021,.029,.16,-.11,lite?6:8)
    oval(head,0x82311e,sign*.038,.378,.156,.004,.010,.011,.12,0,6)
    oval(eyes,0xc99734,sign*.041,.378,.156,.003,.0079,.008,-.36,0,lite?6:10)
    oval(eyes,0x151110,sign*.043,.378,.157,.0028,.005,.005,-.95,0,lite?6:10)
    if(!lite){
      oval(eyes,0xe8dcbd,sign*.045,.38,.159,.001,.0015,.0015,-.6,0,6)
      oval(head,0xc68660,sign*.036,.359,.139,.0035,.008,.006,.06,0,6)
    }
    const drop=male?.028:.014
    oval(wattle,red,sign*.009,.35-drop*.61,.169,.007,drop,.014,.11,.28,lite?6:10)
  }
  // Upper mandible, dark gape and a shorter lower mandible.
  cord(head,0xb78332,[[0,.372,.164,1.26],[0,.371,.184,1],[0,.365,.201,.59],[0,.356,.219,.036]],.015,.011,.09,lite?6:8)
  cord(head,0xa56b2a,[[0,.357,.164],[0,.356,.183,.89],[0,.356,.213,.049]],.014,.005,.18)
  if(!lite)for(const sign of sides){
    oval(head,0x563928,sign*.011,.373,.19,.002,.002,.004,.06,.41,6)
    cord(head,0x4e2e1e,[[sign*.014,.36,.178],[sign*.011,.36,.194],[sign*.002,.357,.212,.14]],.0011)
  }
}

function legs(m,{body,feet,hocks},tint,male){
  const {cord,lite,oval}=m
  for(const [k,sign] of sides.entries()){
    const foot=feet[k],hock=hocks[k]
    const x=sign*.038
    cord(foot,tint,[[x,.008,.004,1.3],[x,.025,-.004,.88,foot,hock,.23],
      [x,.069,-.026,.84,foot,hock,.81],[x,.085,-.034,1.33,hock],
      [x,.093,-.032,1.21,hock],[x,.127,-.016,1.31,hock,body,.54],[x,.152,.013,1.58,body]],
      .0064,.0061,.14,lite?5:7)
    if(male)cord(foot,0x91714d,[[x,.032,-.011,1,foot,hock,.33],[x,.037,-.027,.035,foot,hock,.33]],.004)
    if(!lite)oval(foot,tint,x,.008,.004,.011,.006,.014,.27,0,6)
    for(const toe of [-1,0,1,2]){
      const dx=toe===2?sign*.005:.028*toe
      const dz=toe===2?-.028:toe===0?.052:.034
      cord(foot,tint,[[x,.008,.004,1.35],[x+dx*.42,.005,.004+dz*.42,1.02],
        [x+dx*.86,.005,.004+dz*.86,.77],[x+dx,.002,.004+dz,.028]],
        .0042,.0035,.08,lite?4:5)
    }
  }
}

// One contact draw for the group. Five terrain samples at each bird
// define the local slope for the fading body patch and the two feet.
function contacts(T,root,count){
  const g=new T.BufferGeometry(),indices=[]
  const size=3*count*13
  const xyz=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
  for(let j=0;j<size;j+=13)for(let i=1;i<=12;i++)indices.push(j,j+1+i%12,j+i)
  g.setAttribute('position',xyz);g.setAttribute('color',rgba);g.setIndex(indices)
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,color:0x090604})
  const mesh=new T.Mesh(g,material)
  mesh.name='Flock contacts'
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),1.55)
  root.add(mesh)
  let j=0
  return {
    begin(){j=0},
    add(x,y,z,w,d,c,s,a,b,opacity){
      for(let i=0;i<=12;i++){
        const u=i?w*cos(i*PI/6):0,v=i?d*sin(i*PI/6):0
        const dx=u*c+v*s,dz=v*c-u*s
        xyz.setXYZ(j,x+dx,y+a*dx+b*dz+.003,z+dz)
        rgba.setXYZW(j++,1,1,1,i?0:opacity)
      }
    },
    end(){xyz.needsUpdate=rgba.needsUpdate=true}
  }
}

function bird(T,m,name,male,palette,barred,seed,ox,oz,radius,ground,patch,grain){
  const {bone}=m
  const origin=bone(name)
  const body=bone('Breast',0,.21,0,origin)
  const neck=bone('Hackles',0,.035,.086,body)
  const head=bone('Head',0,.125,.052,neck)
  const eyes=bone('Eyes',0,.008,.018,head)
  const wattle=bone('Wattles',0,-.02,.031,head)
  const tail=bone('Tail',0,.04,-.103,body)
  const wings=sides.map(s=>bone('Wing',s*.07,.035,.061,body))
  const feet=sides.map(s=>bone('Foot',s*.038,.008,.004,origin))
  const hocks=sides.map(s=>bone('Hock',s*.038,.085,-.034,origin))
  const joints={body,neck,head,eyes,wattle,tail,wings,feet,hocks}
  const random=stream(seed)
  cover(T,m,joints,palette,male,barred,random)
  face(T,m,joints,palette,male,stream(seed+1021))
  legs(m,joints,palette[5],male)

  const path=stream(seed+1932)
  const size=(male?1.115:.896)+.09*path()
  const duration=5.31+1.08*path()+(male?.74:0)
  const delay=path()*5
  const stagger=seed%2?.013:-.012
  const angle=path()*tau,dir=path()>.5?1:-1
  const corners=5,turn=tau/corners*dir
  const length=hypot(.125,.052),incline=atan2(.052,.125)
  const bill=1.09,billY=.014*cos(bill)+.081*sin(bill)
  // Two terrain samples locate the point to peck as the head drops.
  // Lay the grain at the same reach, allowing for the bird's breathing.
  function beak(x,y,z,s,c,rise,pitch){
    const ny=rise+.035*cos(pitch)-.086*sin(pitch)
    const nz=.035*sin(pitch)+.086*cos(pitch)
    let reach=.222,delta
    for(let j=0;j<2;j++){
      const level=(ground(x+reach*size*s,z+reach*size*c)-y)/size
      delta=billY+level+.002-ny
      reach=nz+Math.sqrt(max(0,length*length-delta*delta))+.081*cos(bill)-.014*sin(bill)
    }
    return {reach:reach*size,bend:acos(max(-1,min(1,delta/length)))-incline}
  }
  const stops=[]
  for(let i=0;i<corners;i++){
    const a=angle+turn*i
    const x=ox+sin(a)*radius,z=oz+cos(a)*radius,yaw=a-turn/2+dir*PI/2
    stops.push({x,z,yaw})
    const {reach}=beak(x,ground(x,z),z,sin(yaw),cos(yaw),.174,.465)
    grain(x+reach*sin(yaw),z+reach*cos(yaw),path)
  }
  const advance=k=>soft((k-1.21)/4.08)
  const pivot=k=>soft(k/2.62)
  function peck(u,at){
    return soft((u-at+.25)/.214)*(1-soft((u-at-.032)/.245))
  }

  return function update(time){
    const phase=time/duration+delay
    const i=((floor(phase)%corners)+corners)%corners
    const p=stops[i],q=stops[(i+1)%corners]
    const t=(phase-floor(phase))*duration
    const moving=clamp((t-duration+1.57)/1.57)
    const step=6*moving,beat=step*PI
    const walking=sin(PI*moving)**.51
    const yaw=p.yaw+turn*pivot(step),c=cos(yaw),s=sin(yaw)
    const x=mix(p.x,q.x,advance(step)),z=mix(p.z,q.z,advance(step))
    const y=ground(x,z)
    const slopeX=(ground(x+.081,z)-ground(x-.081,z))/.162
    const slopeZ=(ground(x,z+.081)-ground(x,z-.081))/.162
    origin.position.set(x,y,z);origin.rotation.y=yaw;origin.scale.setScalar(size)
    patch.add(x,y,z,.142*size,.207*size,c,s,slopeX,slopeZ,.32)
    const scan=time+delay*8
    const blink=abs((scan%4.21)-1.84)
    eyes.scale.y=.16+.84*soft(blink/.088)
    const dip=male&&i%2?0:max(peck(t,.89),peck(t,1.54),peck(t,i%2?2.12:3.15))
    const shake=soft((t-2.34)/.16)*(1-soft((t-2.74)/.29))
    const flutter=shake*(.5+.5*cos(31*scan))
    const pitch=.465*dip+.037*walking+.017*sin(2.64*scan)*(1-dip)
    const rise=.21-.036*dip+.002*sin(scan*4)+.005*cos(2*beat)*walking
    body.position.set(.005*walking*sin(beat),rise,0)
    body.rotation.x=pitch
    tail.rotation.x=.123*shake*sin(29*scan)+.057*sin(2.7*scan)-.27*dip
    tail.rotation.y=.092*sin(1.57*scan)+.16*shake*sin(24*scan)
    for(const [k,sign] of sides.entries()){
      const wing=wings[k]
      wing.rotation.y=-sign*(.037+.052*sin(scan*1.34)+.32*flutter)
      wing.rotation.x=-.028-.126*flutter+.02*sin(3.18*scan)
      wing.rotation.z=sign*(.04+.31*flutter)
    }
    const stretch=dip>0?beak(x,y,z,s,c,rise,pitch).bend:0
    const look=.163*sin(2*beat)*walking+.11*sin(2.58*scan)+.048*sin(9.44*scan)
    const bend=mix(look,stretch,dip)
    neck.rotation.x=bend-pitch
    head.rotation.x=mix(.062*sin(2.73*scan),bill,dip)-bend
    const glance=(1-dip)*(.38*sin(1.68*scan+.81*sin(3.11*scan))+.18*sin(4.02*scan))
    head.rotation.y=glance
    head.rotation.z=.091*(1-dip)*sin(4.22*scan)
    wattle.rotation.x=-.54*dip+.24*sin(2*beat)*walking+.092*sin(7.03*scan)
    // Each supporting toe stays in world space during stance, including
    // the planted foot on the inside of a turn. Only a swinging foot lifts.
    for(let k=0;k<2;k++){
      const sign=sides[k]
      const j=k+2*floor((step-k)/2)
      const a=j<=k?0:j-.5,b=j<0?0:j>=4?6:j+1.5
      const u=clamp(step-j),f=soft(u),lift=.033*sin(PI*u)**1.41
      const yawA=p.yaw+turn*pivot(a),yawB=p.yaw+turn*pivot(b)
      const dx=sign*.038*size,dz=(.004+stagger*sign)*size
      const r=mix(advance(a),advance(b),f)
      const fx=mix(p.x,q.x,r)+mix(dx*cos(yawA)+dz*sin(yawA),dx*cos(yawB)+dz*sin(yawB),f)
      const fz=mix(p.z,q.z,r)+mix(dz*cos(yawA)-dx*sin(yawA),dz*cos(yawB)-dx*sin(yawB),f)
      const fy=ground(fx,fz)
      const angle=mix(yawA,yawB,f),fc=cos(angle),fs=sin(angle)
      const foot=feet[k]
      const rx=((fx-x)*c-(fz-z)*s)/size,rz=((fz-z)*c+(fx-x)*s)/size
      const ry=(fy-y)/size+lift
      foot.position.set(rx,.008+ry,rz)
      foot.rotation.set(-atan2(slopeX*fs+slopeZ*fc,1)+.24*sin(PI*u),angle-yaw,
        atan2(slopeX*fc-slopeZ*fs,1),'YXZ')
      hocks[k].position.set(mix(rx,sign*.038,.45),.085+ry*.55-.019*dip,
        -.034+.52*(rz-.004)-.009*dip+.38*lift)
      patch.add(fx,fy,fz,.035*size,.066*size,fc,fs,slopeX,slopeZ,.49*(1-soft(lift/.029)))
    }
  }
}

export function poultry(T,{seed=1,ground=()=>0,lite=false,count=4}={}){
  count=max(1,min(6,floor(count)))
  const root=new T.Group(),m=sculpt(T,lite),patch=contacts(T,root,count)
  const grainBone=m.bone('Barley')
  const random=stream(seed),updates=[]
  function grain(x,z,path){
    for(let i=0;i<6;i++){
      const angle=path()*tau,r=(i?.094:.003)*path()
      const u=x+r*cos(angle),v=z+r*sin(angle)
      const colour=path()>.52?0xbc8c43:0xc9ab66
      if(!lite||i<3)m.oval(grainBone,colour,u,ground(u,v)+.003,v,.003,.0026,.006,.04,.14,4)
    }
  }
  const phase=random()*tau
  const ring=[0,0,.451,.552,.646,.744,.808][count]
  const loop=count===6?.114:.144
  const colour=floor(random()*hens.length)
  for(let i=0;i<count;i++){
    const a=phase+tau*i/count
    const male=i===0,style=(colour+i-1)%hens.length
    const palette=male?males[floor(random()*males.length)]:hens[style]
    updates.push(bird(T,m,male?'Cockerel':'Hen '+i,male,palette,!male&&style===4,
      floor(random()*4294967296),ring*sin(a),ring*cos(a),loop,ground,patch,grain))
  }
  const flock=m.finish()
  flock.name=root.name='Poultry'
  flock.boundingSphere=new T.Sphere(new T.Vector3(0,.22,0),1.55)
  root.add(flock)
  function update(time){
    patch.begin()
    for(const move of updates)move(time)
    patch.end()
  }
  update(0)
  return {root,update}
}
