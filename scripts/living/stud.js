import {sculpt} from './stud-mesh.js'
import {equipment} from './stud-tack.js'

const {PI,sin,cos,abs,exp,hypot,atan2,sqrt,max,min}=Math
const tau=PI*2
const clamp=x=>min(1,max(0,x))
const soft=t=>clamp(t)**2*(3-2*clamp(t))
const sq=x=>x*x
const ivory=0xe2d6bf,black=0x211b1a,hoof=0x483f39

// Hair, mane, points, muzzle. Placement of the blaze and socks varies
// independently, so two working bays in one yard needn't look identical.
const coats={
  bay:[0x5c3627,0x1f1c1b,0x29221f,0x302a27],
  seal:[0x4b2e23,0x241d1a,0x31231f,0x322b28],
  chestnut:[0x74432f,0x402a21,0x402a24,0x3b2d27],
  flaxen:[0x885338,0x9c805a,0x533724,0x423730],
  grey:[0xaaa69c,0x6d6867,0x4b4545,0x49433e],
  black:[0x34302e,0x191718,0x221f20,0x282425],
  dun:[0x98794e,0x332a23,0x412e23,0x493931],
  roan:[0x876854,0x352722,0x4b3229,0x382c2b]
}
function bodywork(T,m,bones,coat,seed,random,grazing){
  const {grid,vertex,cord,oval,lite}=m
  const {body,neck,poll,ears,tail,tip,eyes}=bones
  const [hair,mane,point,muzzle]=coats[coat]||coats.bay
  const dye=new T.Color(hair),dark=new T.Color(point),skin=new T.Color(muzzle),white=new T.Color(ivory)
  const ink=new T.Color(),pale=coat==='grey'||coat==='roan'
  const blaze=seed%4,angle=random()*tau
  function coatLight(x,y,z){
    const d=sin(38*y+4*sin(33*z)+angle)*cos(42*z+41*x+2*sin(24*y))*sin(29*x+7*z)
    const spots=pale?.63*d:.17*d
    return 1+spots+.075*sin(12*z+8*x+7*y)+.039*sin(27*y+18*x)
  }
  // Rings run along the spine, from the dock through the croup, flank,
  // ribcage and shoulder. The chest is narrower below the breast strap.
  const barrel=[
    [-.913,1.094,1.094,0],[-.894,1.193,.988,.102],[-.864,1.274,.924,.162],
    [-.815,1.342,.862,.214],[-.735,1.399,.819,.267],[-.63,1.431,.798,.296],
    [-.524,1.437,.783,.308],[-.421,1.423,.767,.297],[-.336,1.400,.746,.284],
    [-.26,1.385,.715,.295],[-.137,1.375,.686,.318],[-.018,1.379,.672,.329],
    [.084,1.397,.669,.328],[.17,1.42,.671,.318],[.25,1.444,.676,.303],
  ]
  // Crest and throat continue through the shoulders without a seam. In
  // the grazing pose the underside folds back towards the near foreleg.
  const reach=grazing?[
    [.32,1.46,.362,.685,.294,0],[.398,1.461,.46,.719,.292,.05],
    [.492,1.446,.548,.752,.281,.12],[.598,1.408,.637,.799,.268,.19],
    [.71,1.364,.71,.874,.25,.32],[.816,1.309,.76,.943,.227,.45],
    [.914,1.243,.802,.945,.207,.61],[1.003,1.165,.855,.897,.19,.77],
    [1.093,1.073,.886,.815,.171,.88],[1.17,.966,.941,.753,.153,.97],
    [1.227,.854,1.003,.693,.134,1],[1.251,.747,1.046,.65,.124,1],
    [1.24,.687,1.094,.61,.096,1],[1.204,.639,1.139,.594,.022,1]
  ]:[
    [.32,1.46,.362,.685,.294,0],[.398,1.481,.46,.719,.292,.05],
    [.462,1.517,.548,.752,.281,.12],[.522,1.568,.637,.799,.268,.19],
    [.575,1.631,.71,.874,.25,.32],[.631,1.694,.756,.965,.227,.45],
    [.694,1.764,.797,1.068,.207,.61],[.756,1.818,.837,1.189,.19,.77],
    [.824,1.861,.884,1.314,.171,.88],[.891,1.891,.926,1.431,.154,.97],
    [.961,1.899,.971,1.522,.134,1],[1.019,1.884,1.032,1.583,.124,1],
    [1.064,1.858,1.105,1.64,.096,1],[1.092,1.801,1.132,1.675,.022,1]
  ]
  function bind(y,z,k){
    if(!grazing||!k)return [y,z]
    const a=1-k+k*cos(1.66),b=k*sin(1.66),det=a*a+b*b
    const dy=y-1.28+.173*k,dz=z-.514-.24*k
    return [1.28+(a*dy+b*dz)/det,.514+(a*dz-b*dy)/det]
  }
  const form=barrel.map(([z,top,base,w])=>[z,top,z,base,w,0]).concat(reach)
  grid(form.length-1,lite?16:36,(i,t,u,s,c)=>{
    const [topZ,top,baseZ,base,w,k]=form[i]
    const z=baseZ+(topZ-baseZ)*(.5+.5*c),y=base+(top-base)*(.5+.5*c)
    const flank=exp(-sq((z+.28-.11*c)/.088)-sq((c-.17)/.44))
    const shoulder=exp(-sq((z-.379+.11*c)/.099))
    const rump=exp(-sq((z+.57+.19*c)/.14))
    const tendon=exp(-sq((c+.394-.27*k)/.144))*k
    const withers=exp(-sq((c-.833)/.261))*k
    const haunch=exp(-sq((z+.688+.091*c)/.15))*exp(-sq((c+.12)/.68))
    const x=w*s*(1-(.065+.12*k)*c-.078*flank+.055*shoulder+.048*rump
      -.058*max(0,c)**4-.072*tendon-.028*haunch)
    const shade=(.73+.32*c-.22*flank+.125*shoulder+.146*rump
      -.174*tendon-.236*withers-.127*haunch)*coatLight(x,y,z)
    const [py,pz]=bind(y,z,k)
    vertex(x,py,pz,hair,shade,.89,u*7,t*8,body,neck,k)
  },true)

  m.endTorso()

  // Skull in a tilted frame. The chin and nostrils widen after the finer
  // bridge of the nose. Only the front face can carry the white marking.
  const skull=[
    [1.321,1.298,0,0],[1.339,1.301,.066,.047],[1.365,1.294,.076,.083],
    [1.381,1.288,.079,.084],[1.406,1.281,.086,.093],[1.43,1.274,.088,.095],
    [1.464,1.254,.079,.092],[1.508,1.232,.076,.09],[1.57,1.194,.081,.097],
    [1.612,1.151,.091,.119],[1.653,1.107,.108,.146],[1.705,1.087,.121,.151],
    [1.748,1.078,.124,.137],[1.785,1.068,.116,.128],[1.828,1.043,.109,.112],
    [1.862,1.024,.095,.087],[1.888,1.011,.067,.064],[1.902,1.004,.036,.031],[1.907,1,0,0]
  ]
  grid(skull.length-1,lite?14:32,(i,t,u,s,c)=>{
    const [y,z,w,d]=skull[i],x=w*s,py=y+.506*c*d,pz=z+.863*c*d
    const bridge=exp(-sq((i-13)/2.1)),line=.04+.09*sin(i*.59+seed)
    const width=blaze===0?-.5:blaze===1?.5*bridge-.08:blaze===2?.18+.29*bridge:.39+.19*bridge
    const mask=c>.45?soft((width-abs(s-line))/.1):0
    ink.copy(dye).lerp(skin,1-soft((i-4)/5)).lerp(white,mask*soft(i/3))
    vertex(x,py,pz,ink,(.89+.11*c-.14*exp(-sq((i-9)/2)))*coatLight(x,py,pz),.76,u*3,t*2,poll)
  })
  for(const [j,sign] of [-1,1].entries()){
    oval(poll,hair,.064*sign,1.671,1.045,.056,.108,.104,.69,.17)
    // Orbit, dark eyeball, reflected pin of sky and a lifted outer lid.
    oval(poll,point,.104*sign,1.752,1.132,.022,.023,.04,.38,-.11)
    oval(eyes[j],0x1b1412,.114*sign,1.754,1.14,.016,.016,.024,-1,-.23)
    if(!lite){
      oval(eyes[j],0xdcd1b9,.129*sign,1.76,1.145,.0022,.0028,.003,-.8,0,6)
      cord(poll,point,[[.122*sign,1.751,1.109,.25],[.126*sign,1.769,1.132],[.121*sign,1.768,1.15],[.107*sign,1.758,1.171,.28]],.004,.005,.43)
    }
    oval(poll,muzzle,.063*sign,1.456,1.324,.019,.03,.032,.17,-.68)
    oval(poll,0x201919,.071*sign,1.452,1.334,.012,.021,.026,-.45,-.69)
    cord(poll,black,[[.071*sign,1.391,1.244,.17],[.076*sign,1.37,1.294],[.064*sign,1.381,1.336],[.044*sign,1.394,1.355],[0,1.399,1.368,.85]],.0039,.0039,0)
    // Cupped ears with dark tips that can turn independently towards a sound.
    grid(lite?5:9,lite?8:12,(_,t,u,s,c)=>{
      const w=max(0,sin(PI*t))**.72,inside=c>.2&&abs(s)<.79&&t>.15&&t<.94
      const x=sign*(.06+.042*t)+.042*w*s,y=1.834+.184*t
      const z=.986+.036*t+.025*w*s*s+.019*w*c
      ink.copy(dye).lerp(dark,.19+soft((t-.55)/.45)*.81)
      vertex(x,y,z,inside?0x53362c:ink,.85+.12*t,.68,u,t,ears[j])
    })
  }
  // A continuous fall of hair covers the crest. Sweep the parting
  // towards the withers and follow the neck weights all the way down.
  const count=lite?22:69
  function lock(t,f,lift){
    const edge=abs(f),u=clamp(t-edge*(.083+.022*sin(12*t+angle)))
    const at=.14+12.59*u,i=Math.floor(at),q=at-i
    const [pz,py,bz,by,w,k]=reach[i].map((v,l)=>v*(1-q)+reach[i+1][l]*q)
    const side=f<0?.57+.085*sin(13*t+angle):1.16+.08*sin(19*t)
    const a=side*f+.045*sin(15*u+angle)
    const c=cos(a),v=.5-.5*c
    const taper=soft(t*14)*soft((1-t)*12)
    const depth=(.031-.019*edge+.004*sin(35*t+4*f)+lift)*taper-.012*(1-taper)
    const x=(w*(1-(.065+.12*k)*c)+depth)*sin(a)
    const [y,z]=bind(py+v*(by-py)+depth*c,pz+v*(bz-pz)-.48*depth,k)
    return [x,y,z,k]
  }
  grid(lite?21:51,lite?8:12,(_,t,u)=>{
    const f=2*u-1
    const [x,y,z,k]=lock(t,f,-.022*soft((abs(f)-.64)/.36))
    const shade=.81+.084*cos(93*t+2*f)+.105*sin(39*t+f)-.12*abs(f)
    vertex(x,y,z,mane,shade,.92,t*2.68,u*.67,body,neck,k)
  },true,false)
  // Retain three random samples per root so forelocks, tail, breathing
  // and later fittings keep their original phase for every site.
  for(let j=0;j<count;j++){
    const t=.026+.942*(j+random())/count,part=random(),length=random()
    const sign=part<.35?-1:1
    const sweep=.75+.46*length+.089*sin(29*t)
    const p=(u,r,fly=0)=>{
      const ripple=.017*sin(7*u+part*22)*u
      const curve=t-u*(.052*part+.037*fly)+ripple
      const [x,y,z,k]=lock(curve,sign*(u*sweep+.033*fly),
        .002+.008*part+.008*fly-.012*u*u)
      return [x,y,z,r,body,neck,k]
    }
    const tint=ink.setHex(mane).multiplyScalar(.71+.49*length+.14*sin(67*t))
    const width=(lite?.013:.008)*(.72+.5*part)
    const lockPath=[p(-.035,.21),p(.146,1.07),p(.416,.94),p(.663,.81),p(.839,.51),p(1,.011)]
    if(lite)lockPath.splice(4,1)
    cord(body,tint,lockPath,width,.64*width,.83,4,[0,.67,.74])
    if(!lite&&j%2)cord(body,tint,[p(.096,.18,1),p(.38,.92,1),
      p(.79,.66,1),p(1.084,.01,1)],.0038,.0028,.93,4,[0,.67,.74])
  }
  for(let i=0;i<(lite?4:9);i++){
    const x=(random()-.5)*.093
    cord(poll,mane,[[x,1.872,.995],[x,1.913,1.038],[x*.61,1.9,1.101],[x+.022,1.842,1.167],[x+.041,1.793+random()*.038,1.196,.01]],.017,.012,.79)
  }
  const strands=lite?6:19
  for(let i=0;i<strands;i++){
    const a=i*2.4,r=sqrt(i/strands),x=sin(a)*r,z=cos(a)*r
    const y=.12+.18*random()
    cord(tail,mane,[[.042*x,1.304,-.787],[.044*x,1.236,-.922],[.062*x,1.075,-.995+.042*z,1.35],
      [.082*x,.837,-1.046+.065*z,1.28,tail,tip,.28],[.105*x,.565,-1.089+.087*z,.94,tail,tip,.78],
      [.092*x,y+.091,-1.088+.101*z,.5,tip],[.108*x,y,-1.093+.111*z,.05,tip]],lite?.051:.029,lite?.051:.032,.78,lite?5:7)
  }
}

// A continuous profile through each cannon, joint, tendon, pastern and
// hoof. The visible knees of the front and back limbs flex in opposition.
function legs(T,m,body,coat,seed,turn){
  const {grid,vertex,lite,bone}=m
  const [hair,,point]=coats[coat]||coats.bay
  const colour=new T.Color(),tip=new T.Color(point)
  const drives=[]
  for(const fore of [true,false])for(const sign of [-1,1]){
    const name=(fore?'Fore':'Hind')+(sign>0?' R':' L')
    const x=sign*(fore?.154:.169)
    const ez=fore?.407:-.374,ey=fore?.767:.849
    const kz=fore?.49:-.675,ky=fore?.455:.478
    const fz=fore?.479:-.661,fy=.161
    const upperLink=bone(name+' shoulder',x,ey,ez)
    const a=bone(name+' upper',x,ey,ez),b=bone(name+' cannon',x,ky,kz),foot=bone(name+' hoof',x,fy,fz)
    const sock=(seed+(fore?2:0)+(sign>0?1:0))%5
    const length=sock===0?.38:sock===1?.21:0
    const rows=[
      [0,fz+.07,.061,.078],[.015,fz+.07,.063,.078],[.069,fz+.058,.056,.059],
      [.083,fz+.055,.053,.052],[.098,fz+.043,.041,.045],[.131,fz+.017,.034,.044],
      [.151,fz,.044,.052],[.172,fz,.043,.047],[.21,fz,.032,.037]
    ]
    const upper=fore?[
      [.287,.484,.026,.034],[.38,.49,.03,.039],[.421,.487,.043,.054],
      [.455,.49,.047,.056],[.49,.484,.042,.051],[.551,.475,.043,.056],
      [.633,.46,.057,.079],[.714,.45,.078,.098],[.767,.431,.086,.123],
      [.805,.43,.096,.141],[.894,.47,.117,.163],[.992,.481,.135,.172],
      [1.079,.471,.133,.168],[1.159,.451,.122,.153],[1.258,.413,.088,.118],[1.31,.403,0,0]
    ]:[
      [.276,-.667,.029,.035],[.361,-.665,.033,.039],[.409,-.672,.038,.048],
      [.45,-.679,.043,.068],[.478,-.675,.053,.078],[.515,-.65,.049,.079],
      [.551,-.618,.044,.081],[.624,-.566,.059,.098],[.713,-.537,.082,.134],
      [.793,-.524,.108,.19],[.849,-.54,.128,.209],[.905,-.554,.144,.234],
      [.98,-.572,.149,.244],[1.076,-.603,.151,.251],[1.183,-.602,.132,.224],
      [1.27,-.578,.096,.179],[1.326,-.574,.061,.11],[1.38,-.575,0,0]
    ]
    rows.push(...upper)
    grid(rows.length-1,lite?8:16,(i,t,u,s,c)=>{
      const [y,z,w,d]=rows[i]
      const toe=i<=3,stocking=y+.025*sin(4*c+sin(6*s)+seed)<length
      const xx=x+s*w,zz=z+c*d
      let base,second,k
      if(y<.26){base=foot;second=b;k=soft((y-.129)/.095)}
      else if(y<.62){base=b;second=a;k=soft((y-ky+.075)/.15)}
      else if(y<ey){base=a;second=upperLink;k=soft((y-.62)/(ey-.62))}
      else{base=upperLink;second=body;k=soft((y-ey+.041)/.229)}
      colour.setHex(hair).lerp(tip,1-soft((y-.45)/.36))
      const shade=.72+.08*c+.09*s*sign-.16*(i===3)+.099*sin(8*c+3*t)
      vertex(xx,y,zz,toe?hoof:stocking?ivory:colour,shade,toe?-.26:.78,u*2,t*6,base,second,k)
      m.soften(.976*soft((y-(fore?.669:.715))/.224))
    })
    const l1=hypot(ky-ey,kz-ez),l2=hypot(fy-ky,fz-kz)
    const first=new T.Vector3(0,ky-ey,kz-ez).normalize()
    const second=new T.Vector3(0,fy-ky,fz-kz).normalize()
    const link=new T.Vector3()
    const offset=(fore?.25:0)+(sign>0?.5:0)
    const spread=sign*(fore?.047:-.081)
    // A walking cycle uses alternating lateral pairs with a quarter
    // stride between footfalls. The stance interval cancels root travel.
    drives.push((stride,travel,liftGround)=>{
      const p=(stride+offset)%1,stance=.618
      const r=clamp((p-stance)/(1-stance))
      const swing=sin(PI*r)**2
      const step=(.5*stance-p+soft(r))*1.23*travel+spread*(1-travel)
      const rise=travel*swing*(fore?.155:.13)
      const kick=travel*swing*(.5-r)*1.62
      // For a turn, rotate the entire planted hoof about the centre
      // of the circle. The outside pair covers a slightly longer arc.
      const angle=step*turn,ca=cos(angle),sa=sin(angle)
      // Project the moving sole, including the forward roll off the toe.
      // Its centre remains planted even when the ankle pitches on a slope.
      const ahead=.07*cos(kick)-fy*sin(kick)
      const soleX=(turn?x*ca+fz*sa+(1-ca)/turn:x)+ahead*sa
      const soleZ=(turn?fz*ca-x*sa+sa/turn:fz+step)+ahead*ca
      const lift=rise+fy*(1-cos(kick))-.07*sin(kick)
      const y=liftGround(soleX,soleZ,lift,ca,sa,foot,angle,kick)
      foot.position.set(soleX,y+lift,soleZ).sub(link.set(0,-fy,.07).applyQuaternion(foot.quaternion))
      const {x:ankleX,y:ankleY,z:ankleZ}=foot.position
      const elbowX=x+.32*(ankleX-x)
      const elbowZ=ez+(ankleZ-fz)*(fore?.512:.565)+rise*(fore?.226:.348)
      const dz=ankleZ-elbowZ,dx=ankleX-elbowX
      // Allow the shoulder or thigh to lower at full reach. The lower
      // limb retains its two modelled link lengths all the way through.
      const elbowY=min(ey+rise*.28,ankleY+sqrt(max(.001,sq(l1+l2-.001)-dz*dz-dx*dx)))
      const dy=ankleY-elbowY,d=hypot(dx,dy,dz)
      const proj=(d*d+l1*l1-l2*l2)/(2*d),perp=sqrt(max(0,l1*l1-proj*proj))*(fore?1:-1)
      const bend=perp/hypot(dy,dz)
      a.position.set(elbowX,elbowY,elbowZ)
      upperLink.position.copy(a.position)
      b.position.set(elbowX+proj*dx/d,elbowY+proj*dy/d+bend*dz,elbowZ+proj*dz/d-bend*dy)
      a.quaternion.setFromUnitVectors(first,link.subVectors(b.position,a.position).normalize())
      b.quaternion.setFromUnitVectors(second,link.subVectors(foot.position,b.position).normalize())
    })
  }
  return drives
}

// Each contact samples the ground underneath its centre and around
// its edges. The soft falloff and tighter contact core share one draw.
function shadows(T,root,wheels,frame,ground,lite){
  const height=ground||(()=>0)
  const g=new T.BufferGeometry(),indices=[]
  let count=0
  function patch(nx,nz){
    const start=count
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const k=count++
      if(i&&j)indices.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1)
    }
    return {start,nx,nz}
  }
  const body=patch(2,lite?2:4)
  const feet=Array.from({length:4},()=>patch(2,2))
  const bridge=wheels.length&&patch(2,2)
  const bed=wheels.length&&patch(lite?2:4,lite?4:6)
  for(const pair of wheels)pair.marks=[patch(2,2),patch(2,2)]
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const mask=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',xyz);g.setAttribute('stamp',mask);g.setIndex(indices)
  const shade=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`attribute vec4 stamp; varying vec4 spot;
      void main(){spot=stamp;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec4 spot; void main(){
      float r=dot(spot.xy,spot.xy);
      float penumbra=spot.z*exp(-2.6*r)*(1.-smoothstep(.55,1.,r));
      float tight=max(0.,1.-3.*r);
      float core=spot.w*tight*tight*tight*tight;
      gl_FragColor=vec4(.005,.003,.002,penumbra+core);
      #include <colorspace_fragment>
    }`
  }))
  shade.name='Hoof and wheel contact'
  shade.frustumCulled=false;root.add(shade)
  function mark({start,nx,nz},x,z,w,d,softness,core=0,c=1,s=0){
    let i=start
    for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
      const a=2*k/nx-1,b=2*j/nz-1
      const u=x+w*a*c+d*b*s,v=z-w*a*s+d*b*c
      xyz.setXYZ(i,u,height(u,v)+.008,v)
      mask.setXYZW(i++,a,b,softness,core)
    }
  }

  const point=new T.Vector3()
  function vehicle(){
    const covered=wheels.length===2
    mark(bridge,0,-1.29,.91,1.16,.108)
    mark(bed,0,covered?-2.93:-2.67,1.54,covered?2.32:2.04,.41)
    // Keep the shafts pivoting at the harness. The axle seats can take
    // up a few centimetres of uneven ground beneath a rigid wagon bed.
    let pitch=0,roll=0
    for(const pair of wheels){
      const {x,z}=pair
      const left=height(-x,z),right=height(x,z)
      pair.mean=(left+right)*.5
      pair.slope=(right-left)/(2*x)
      pitch+=atan2(pair.mean,-z)
      roll+=pair.slope
    }
    pitch/=wheels.length
    roll=atan2(roll*cos(pitch),wheels.length)
    frame.rotation.set(pitch,0,roll)
    for(const {x,z,seat,mean,slope,marks} of wheels){
      seat.rotation.z=max(-.046,min(.046,atan2(slope*cos(pitch),1)-roll))
      seat.position.y=max(-.037,min(.037,(mean+z*Math.tan(pitch))*cos(roll)))
      for(let j=0;j<2;j++){
        point.set(j?x:-x,0,z).applyQuaternion(seat.quaternion).add(seat.position).applyQuaternion(frame.quaternion)
        const gap=point.y-height(point.x,point.z)
        mark(marks[j],point.x,point.z,.314,.492,.4,.54*(1-soft(gap/.054)))
      }
    }
  }

  let footIndex=0
  return {
    start(){
      footIndex=0
      mark(body,0,-.028,1.01,1.62,.342)
      if(wheels.length)vehicle()
    },
    hoof(x,z,lift,c,s,foot,angle,kick){
      const pad=feet[footIndex++],middle=pad.start+4
      const w=.237+.51*lift,d=.292+.49*lift
      // The small, dark stamp vanishes as the toe lifts. The broader
      // occlusion follows the swinging hoof but grows softer with height.
      mark(pad,x,z,w,d,.43/(1+16*lift),.52*(1-soft(lift/.071)),c,s)
      const across=(xyz.getY(middle+1)-xyz.getY(middle-1))/(2*w)
      const along=(xyz.getY(middle+3)-xyz.getY(middle-3))/(2*d)
      foot.rotation.set(kick-atan2(along,1),angle,atan2(across,hypot(1,along)),'YXZ')
      return xyz.getY(middle)-.008
    },
    finish(){xyz.needsUpdate=mask.needsUpdate=true}
  }
}

// +Z is the forward direction. Ground is sampled in the parent's
// metre scale along these local axes relative to the origin at the feet.
export function makeHorse(T,{coat='bay',seed=1,mode='idle',cloth=0x762e26,lite=false,ground,leadSide=0,turn=0}={}){
  const root=new T.Group(),m=sculpt(T,lite),{bone}=m
  const body=bone('Barrel',0,1.062,0)
  const neck=bone('Neck',0,.218,.514,body)
  const poll=bone('Poll',0,.491,.484,neck)
  const ears=[-1,1].map(s=>bone('Ear '+s,s*.06,.083,-.012,poll))
  const eyes=[-1,1].map(s=>bone('Eye '+s,s*.114,-.017,.142,poll))
  const tail=bone('Dock',0,.242,-.799,body),tip=bone('Tail',0,-.482,-.24,tail)
  const frame=bone('Frame')
  const side=Math.sign(leadSide)
  const grip=side?bone('Lead knot',side*(mode==='idle'?1.45:.738),1.022,1.08):null
  const bones={body,neck,poll,ears,tail,tip,eyes,frame,grip}
  let state=seed|0
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  bodywork(T,m,bones,coat,seed,random,mode==='graze')
  const drives=legs(T,m,body,coat,seed,turn)
  const wheels=equipment(m,bones,mode,cloth,random)
  const horse=m.finish()
  root.name=coat+' • '+mode
  horse.name='Horse and tack'
  horse.boundingSphere=new T.Sphere(new T.Vector3(0,1,wheels.length?-1.48:0),wheels.length?3.83:2.18)
  root.add(horse)
  const saddle=new T.Group()
  saddle.name='Rider seat';saddle.position.y=1.49-1.062;body.add(saddle)
  // Slight changes in overall stature are restricted to unmounted
  // ponies. Keep the rider, seat and wheel diameter in their own frame.
  if(mode==='idle'||mode==='graze'||mode==='pack'){
    const height=.912+.082*((seed>>>7)%257)/256
    root.scale.set(.965+.045*((seed>>>14)%251)/250,height,.45+.55*height)
  }
  const level=ground?(x,z)=>ground(x*root.scale.x,z*root.scale.z)/root.scale.y:undefined
  const marks=shadows(T,root,wheels,frame,level,lite)
  const inverse=grip?new T.Matrix4():null
  function hold(point){
    if(!grip)return
    root.updateMatrix()
    grip.position.copy(point).applyMatrix4(inverse.copy(root.matrix).invert())
  }
  const phase=random()*tau
  const build=wheels.length?1.046:1
  const swish=wheels.length?.49:.752
  let planted=false,lastDistance
  function update(time,speed=0,distance=time*speed){
    const stride=(distance/1.23%1+1)%1,walk=soft(abs(speed)/.46)
    const beat=4*PI*stride,sway=sin(stride*tau)
    const t=time+phase+seed%13
    const breath=sin(1.62*t+.28*sin(.6*t))
    body.scale.x=build+.007*breath
    body.position.y=1.062+.0038*breath+.021*walk*sin(beat-.37)
    body.position.x=.014*sin(.56*t)*sin(.236*t)*(1-walk)
    body.rotation.z=.013*sin(.74*t)+.029*walk*sway-.122*turn*walk
    body.rotation.x=.009*walk*cos(beat)
    const graze=mode==='graze'?1:0
    neck.position.y=.218-.173*graze
    neck.position.z=.514+.24*graze
    const glance=soft((cos(.456*t)-.514)/.486)*(1-walk)*(1-graze)
    const look=sin(.68*t)*soft((sin(.363*t)+.62)/.94)
    neck.rotation.y=.158*look+.027*walk*sway+.262*turn*walk
    neck.rotation.x=(1.66+.012*cos(1.24*t))*graze+(1-graze)*(.028*breath+.053*sin(.512*t)-.063*walk*sin(beat+.68))+.146*glance
    poll.rotation.x=-1.266*graze+.041*sin(1.63*t+.71)-.034*walk*sin(beat)
    poll.rotation.y=.095*look
    const blink=soft((cos(1.38*t+.51*sin(.68*t))-.988)/.012)
    for(let i=0;i<ears.length;i++){
      eyes[i].scale.set(1-.42*blink,1-.96*blink,1)
      const q=t*(i?2.21:1.82)+i
      ears[i].rotation.x=-.53*soft((sin(q)-.72)/.27)+.111*sin(q*.741)
      ears[i].rotation.y=.22*sin(q)+.44*soft((cos(q*.79)-.55)/.45)
    }
    const flick=sin(4*t)*soft((cos(t*.877)-.33)/.67)
    tail.rotation.z=swish*(.29*flick+.085*sin(1.2*t)+.06*sway*walk)
    tip.rotation.z=swish*(.29*sin(4*t-.83)*soft((cos(t*.877-.14)-.33)/.67)+.081*sin(1.22*t))
    tail.rotation.x=.096*walk+.08*abs(flick)
    // A resting animal keeps its feet and wheel contacts on their
    // original terrain samples as it shifts weight, blinks and breathes.
    if(!planted||speed!==0||distance!==lastDistance){
      marks.start()
      for(const drive of drives)drive(stride,walk,marks.hoof)
      marks.finish()
      for(const {axle,r} of wheels)axle.rotation.x=distance/r
      planted=speed===0;lastDistance=distance
    }
  }
  update(0)
  return {root,saddle,update,hold}
}
