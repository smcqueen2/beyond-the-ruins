import {sculpt} from './stud-mesh.js'
import {falconry} from './falconry.mjs'

// Standing on the falconer's left glove. The body faces local +Z.
// Build the plumage, talons and jesses in one draw using the same
// skinned profile builder and directional fibre map as the horses.
const {sin,cos,PI,abs,max,min}=Math
const yellow=0xe8a62d,ink=0x222938,horn=0x252637,feet=0xe39c29
const sides=[-1,1]
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const beat=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Use a second UV channel for fine markings. The wing and tail grids
// share one vane. The breast unwraps once around the body. Leave the
// rest of the mesh in the unpainted gutter, including the leather.
const featherMaps=new WeakMap()
function markings(T){
  if(featherMaps.has(T))return featherMaps.get(T)
  const w=128,h=256,rgba=new Uint8Array(w*h*4).fill(255)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    let value=1
    if(j<128){
      // The barbs angle towards the tip on either side of a pale shaft.
      const s=abs((i+.5)/64-1),t=j/128
      const bend=t-.16*s-.05*s*s
      const barbs=sin(251*bend+.77*cos(32*bend))+sin(151*bend+1.4*cos(27*bend))
      const notch=ease((s-.47)*2)*ease((sin(78*bend)-.8)*5)
      value=.64+.067*barbs+.12*s+.36*ease(1-s*18)-.33*notch+.19*ease((t-.76)*5)
    }else if(j<224){
      // Stagger the crescents along the pale, lower part of the breast.
      const t=(j-128)/96,u=(i+.5)/w
      const band=11*t+.31*cos(46*Math.PI*u)+.29*sin(18*Math.PI*u)
      const bar=ease((.23-abs(band-Math.round(band)))*10)
      const strength=ease((t-.06)*11)*ease((.67-t)*12)
      value=.95-.79*strength*bar+.049*sin(416*u+7*t)
    }
    const k=4*(j*w+i)
    rgba[k]=rgba[k+1]=rgba[k+2]=Math.round(min(1,max(0,value))*255)
  }
  const map=new T.DataTexture(rgba,w,h)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  map.channel=1
  featherMaps.set(T,map)
  return map
}

function paint(T,mesh,{vanes,chest,phase,pale}){
  const g=mesh.geometry,{uv:base,color}=g.attributes
  const uv=new T.BufferAttribute(new Float32Array(2*base.count),2)
  for(let i=0;i<base.count;i++)uv.setXY(i,.5,.9375)
  // Wrap the bars gently up the flanks, widening at the breastbone.
  for(let i=0;i<chest;i++){
    const s=sin(PI*base.getX(i)),t=1-base.getY(i)
    const v=t+t*(1-t)*(.06*sin(7*s+phase)-.17*s*s)
    uv.setXY(i,.36+.28*phase+.112*s,.5+.375*v)
  }
  const tip=new T.Color()
  for(const [start,end,trim] of vanes){
    for(let i=start;i<end;i++){
      const s=sin(base.getX(i)*2*PI/.18),t=base.getY(i)/.71
      uv.setXY(i,.5+.55*s,.02+.454*t)
      // A dark subterminal band and narrow, lighter worn edges.
      const arc=t+.12*s*s
      tip.fromBufferAttribute(color,i).multiplyScalar(.73+.37*t-.32*ease(1-abs(arc-.72)*8))
        .lerp(pale,trim*ease((arc-.79)*7))
      color.setXYZ(i,tip.r,tip.g,tip.b)
    }
  }
  g.setAttribute('uv1',uv)
  mesh.material.map=markings(T)
}

// Overlapping pointed vanes, paler along the worn margin and shaft.
// Layer the wing coverts like scales over the folded primaries.
function feather(m,bone,colour,start,end,w,side,tail=false,barred=false){
  const [x,y,z]=start,dx=end[0]-x,dy=end[1]-y,dz=end[2]-z
  const d=Math.hypot(dy,dz)
  m.grid(m.lite?5:7,m.lite?4:6,(_,u,v,s,c)=>{
    const r=w*max(0,sin(PI*u))**.52*(1.18-.49*u)
    const cross=s*r,depth=r*(.16*c+.13*s*s)
    const edge=abs(s)**4,rachis=abs(s)<.1?.16:0
    const barredTip=barred?.19*cos(20*u+s*s):0
    const shade=.61+.33*u+.11*c+rachis+barredTip+.33*edge+.23*ease((u-.71)/.15)
    // A tail feather bows upwards. A wing feather bows outwards.
    const h=sin(u*PI)
    const offset=tail?depth+.004*h:cross
    const across=tail?cross:depth+side*.007*h
    m.vertex(x+u*dx+across,y+u*dy-dz*offset/d,z+u*dz+dy*offset/d,
      colour,shade,.84,v*.18,u*.71,bone)
  },!tail)
}

function plumage(T,m,{body,head,tail,wings},slate,breast){
  const {grid,vertex,lite}=m
  const vanes=[],phase=(slate%31)/31
  function vane(trim,...args){
    const start=m.count()
    feather(m,...args)
    if(!lite)vanes.push([start,m.count(),trim])
  }
  const pale=new T.Color(breast),back=new T.Color(slate),dark=new T.Color(ink),tone=new T.Color()
  // Horizontal sections from the vent to the nape. Keep a blunt crop
  // on the chest and a lean curve tapering back towards the tail.
  const profile=[
    [.072,0,-.072,-.072],[.079,.032,-.095,-.021],[.089,.05,-.123,.006],
    [.104,.055,-.137,.036],[.132,.064,-.13,.063],[.161,.071,-.097,.084],
    [.191,.068,-.062,.096],[.219,.06,-.034,.098],[.241,.045,-.009,.086],
    [.263,.039,.007,.085],[.28,.03,.022,.076],[.294,0,.048,.048]
  ]
  const count=lite?3:6
  grid(count*(profile.length-1),lite?16:42,(i,t,u,s,c)=>{
    const j=min(profile.length-2,Math.floor(i/count)),f=i/count-j
    const [y,w,low,high]=profile[j].map((a,k)=>a+(profile[j+1][k]-a)*f)
    const a=2*PI*u,band=2*PI*(8+phase)*t+.79*cos(6*a+4*t)+.48*sin(9*a)
    const relief=sin(PI*t)*(.0008*sin(band)+.00064*cos(8*a+7*t))
    const bar=ease((.34-cos(band))*1.3)*ease((.23-y)*30)*ease((y-.078)*32)
    const mantle=ease((.46-c)*1.7)
    tone.copy(pale).lerp(dark,.022+bar*(lite?.72:.13)).lerp(back,mantle)
    const neck=ease((y-.217)/.062)
    vertex(s*(w+relief),y+relief*.65,low+(high-low)*(.5+c*.5)+relief*c,
      tone,.79+.19*c+.072*sin(band+.91),.57,2*u,1-t,body,head,neck)
  })
  const chest=m.count()
  // Rows from the short leading coverts down to the long secondaries.
  // Each joins two arcs on the shoulder: z, belly height, span, breadth.
  const layers=[
    [.065,.17,.057,.043, .037,.146,.071,.073],
    [.046,.158,.067,.058, .001,.122,.079,.077],
    [.02,.144,.075,.064, -.052,.098,.081,.075],
    [-.018,.121,.08,.066, -.104,.078,.073,.07],
    [-.062,.099,.077,.062, -.155,.054,.06,.061]
  ]
  const flight=back.clone().lerp(dark,.56)
  for(const [k,side] of sides.entries()){
    const wing=wings[k]
    // The breeches narrow over the tarsus with an irregular lower hem.
    grid(lite?4:6,lite?8:12,(_,t,u,s,c)=>{
      const tuft=sin(8*PI*u+phase+3*t),r=sin(PI*t)**.5
      const cuff=r*(.018+.014*t+.0016*tuft)
      tone.copy(pale).lerp(dark,.1+.21*ease((t-.25)*4)*(.5+.5*tuft))
      vertex(.026*side+s*cuff,.049+.086*t+.003*tuft*r,-.007-.039*t+1.26*c*cuff,
        tone,.73+.13*c+.07*tuft,.56,u,t,body)
    })
    // A swept leading edge with a high shoulder, thinning away over the back.
    grid(lite?4:8,lite?8:16,(_,t,u,s,c)=>{
      const a=(t-.5)*PI,v=sin(a),r=cos(a)*(1-.16*v)
      const z=-.035-.107*v
      vertex(side*(.053+.023*r*c),.18+.45*z+.054*r*s,z,
        back,.67+.21*s-.14*v,.5,u,t,wing)
    },side>0)
    const n=lite?4:8
    for(let i=0;i<n;i++){
      const u=i/(n-1)
      vane(.036,wing,flight,
        [side*(.067+.007*sin(PI*u)),.144+.065*u,-.024],
        [side*(.049+.012*u),.026+.055*u,-.245+.061*u**1.6],.019,side,false,true)
    }
    for(const [row,[z,y,span,x,end,bottom,height,width]] of layers.entries()){
      if(lite&&row!==2)continue
      const count=lite?5:row<2?8:10
      for(let i=0;i<count;i++){
        const u=(i+.22+.45*(row%2))/count,h=sin(PI*u)
        const sweep=sin(4.1*i+row*5+side+phase*7)
        const a=[side*(x+.011*h),y+span*u,z-.022*u]
        const b=[side*(width+.01*h),bottom+height*u-.002*sweep,
          end-.024*u-.009*h+.004*sweep]
        tone.copy(back).lerp(dark,.045*row).multiplyScalar(1.22+.14*sweep+.14*h)
        vane(.054+.032*phase,wing,tone,a,b,lite?.016:.009+.00036*row,side)
      }
    }
  }
  const n=lite?5:9
  for(let i=0;i<n;i++){
    const w=2*i/(n-1)-1
    vane(.096,tail,i%2?flight:back,[w*.014,.121,-.071],
      [w*.055,.021+.002*i,-.257+.016*w*w],.015,1,true,true)
  }
  return {chest,vanes,phase,pale}
}

function portrait(T,m,{head,jaw,eyes},breast){
  const {grid,vertex,oval,lite}=m
  const pale=new T.Color(breast),hood=new T.Color(0x232c3a),tone=new T.Color()
  const line=.293,axis=PI/4
  const profile=[
    [.233,0,.048,.048],[.24,.028,.02,.08],[.251,.037,.009,.091],
    [.259,.041,.006,.096],[.266,.044,.004,.099],[.273,.045,.003,.102],
    [.28,.046,.003,.104],[.285,.046,.003,.105],[.289,.0458,.004,.105],
    [line,.0455,.004,.105],[.298,.045,.005,.105],[.304,.0437,.007,.103],
    [.31,.041,.009,.1],[.319,.034,.015,.093],[.326,.024,.023,.082],
    [.33,.012,.034,.066],[.331,0,.049,.049]
  ]
  // Hollow the orbit beneath a low brow. Follow the same skull sections
  // when laying in the eye and the band of bare skin around it.
  const n=lite?1:2
  grid(n*(profile.length-1),lite?24:72,(i,t,u,s,c)=>{
    const j=min(profile.length-2,Math.floor(i/n)),f=i/n-j
    const [y,w,lo,hi]=profile[j].map((a,k)=>a+(profile[j+1][k]-a)*f)
    const x=(min(u,1-u)*2*PI-axis)*.047,h=y-line-.15*x
    const eye=ease(1.4-(x/.013)**2-(h/.009)**2)
    const brow=ease(1.1-(x/.021)**2-((h-.009)/.006)**2)
    const depth=.0033*brow-.0025*eye
    // Break up the dark hood at the pale cheek, keeping a narrow
    // tapered malar stripe between the throat and the ear coverts.
    const barb=sin(28*PI*u+11*t)+.45*cos(54*PI*u+21*t)
    const mask=ease((y-.281+.004*c+.0016*barb)*125)
    const stripe=ease((.22-abs(c-.563-(y-.266)*5+.017*barb))*8)*ease((y-.245)*107)
    const black=max(mask,stripe,ease((.09-c+.035*barb)*5))
    tone.copy(pale).lerp(hood,1-(1-black)**2)
    const shade=.9+.086*barb+.068*sin(11*c+23*t)-.14*max(0,-c)-.18*eye+.13*brow
    vertex((w+depth)*s,y,lo+(hi-lo)*(.5+c*.5)+depth*c,tone,shade,.69,1.8*u,t,head)
  })
  // Radius, relief, colour, gloss and blink weight. The outer lid stays
  // on the face while the inner edge closes over the dark cornea.
  const rings=[
    [0,.0032,0x0b0c10,-1,1],[.44,.0027,0x0c0d11,-1,1],
    [.53,.0023,0x38291e,-.94,1],[.68,.0017,0x281e1a,-.92,1],
    [.77,.0013,0x100f12,-.77,1],[.83,.0016,0xb28b42,-.18,1],
    [.96,.0018,0xc49a4c,-.09,.94],[1.08,.0014,0x6e542e,.03,.78],
    [1.19,.0011,0x201e20,.17,.43],[1.36,-.0005,0x1d222c,.55,0]
  ]
  if(lite){rings.splice(7,1);rings.splice(2,1)}
  function orbit(sign,x,y,d){
    const j=profile.findIndex(row=>row[0]>=y)
    const a=profile[j-1],b=profile[j],f=(y-a[0])/(b[0]-a[0])
    const w=a[1]+(b[1]-a[1])*f,lo=a[2]+(b[2]-a[2])*f,hi=a[3]+(b[3]-a[3])*f
    const theta=axis+x/.047
    return [sign*(w+d)*sin(theta),y,(lo+hi)/2+((hi-lo)/2+d)*cos(theta)]
  }
  for(const [k,sign] of sides.entries()){
    grid(rings.length-1,lite?12:24,(i,t,u,s,c)=>{
      const [r,d,dye,nap,blink]=rings[i]
      const x=.0098*r*s
      const y=line+.15*x+.008*r*c*(c>0?.86:1)
      const lip=ease((r-.84)*2.5)*max(0,c)
      const p=orbit(sign,x,y,d+.0031*lip)
      vertex(...p,dye,.88-.26*c-.21*lip,nap,u,t,head,eyes[k],blink)
    },sign<0)
    if(!lite)oval(eyes[k],0xc8d7db,...orbit(sign,-.002,line+.0022,.003),
      .00085,.00076,.00079,-1,0,6,1.02)
  }
  // Sweep a single continuous ridge from the waxy cere to the fine
  // downturned hook. Taper the cutting edge over the separate lower bill.
  function bill(bone,sections,n){
    grid(sections.length-1,n,(i,t,u,s,c)=>{
      const [y,z,w,h,dye]=sections[i]
      const a=sections[max(i-1,0)],b=sections[min(i+1,sections.length-1)]
      const tilt=Math.atan2(a[0]-b[0],b[1]-a[1])
      const high=h*c,edge=abs(s)**6
      vertex(w*s,y+high*cos(tilt),z+high*sin(tilt),dye,.87+.2*c+.13*edge,
        i<3?-.18:-.52,u,t,bone)
    },true)
  }
  bill(head,[
    [.279,.094,.016,.012,0xa67e35],[.279,.103,.0175,.0118,0xd59a36],
    [.279,.11,.0159,.0107,yellow],[.279,.113,.0148,.0101,0xb48136],
    [.278,.114,.0143,.0098,0x777d80],[.278,.119,.0133,.0091,0x757984],
    [.275,.125,.011,.008,0x454858],[.27,.13,.0082,.0061,horn],
    [.264,.132,.0054,.004,horn],[.257,.132,.0028,.0026,0x1d1d28],
    [.252,.129,.0003,.0004,0x232432]
  ],lite?8:16)
  for(const s of sides){
    oval(head,0x473326,s*.0158,.282,.108,.0015,.0026,.0026,-.38,0,lite?6:10)
    if(!lite)oval(head,0xac793d,s*.0171,.282,.108,.00055,.00084,.00086,-.18,0,6)
  }
  bill(jaw,[
    [.267,.093,.012,.006,0x735835],[.266,.104,.013,.005,0x675445],
    [.266,.114,.0112,.0048,0x50505a],[.265,.121,.008,.0038,horn],
    [.264,.126,.003,.0019,horn],[.264,.127,0,0,horn]
  ],lite?6:12)
}

function jesses(m,{fixed,body,loop},yaw){
  const {oval,cord,lite}=m
  // Coordinates in the bird's frame. The gloves rise together and
  // keep their spacing as the keeper raises and lowers the perch.
  const local=(x,y,z,k=1,b=fixed,weight=0)=>[cos(yaw)*x-sin(yaw)*z,y,sin(yaw)*x+cos(yaw)*z,k,fixed,b,weight]
  for(const side of sides){
    const x=side*.026
    cord(fixed,feet,[[x,.084,-.027,1.3,body],[x,.062,-.019,1.1,fixed,body,.52],[x,.037,-.006,.91],
      [x,.012,.004,.87],[x,.001,.006,1.1]],.008,.008,.07)
    if(!lite){
      for(let j=0;j<5;j++){
        const y=.01+j*.0031,z=.004-(y-.012)*.4
        oval(fixed,j%2?0xce791e:0xefaa32,x,y,z+.0055,.006,.002,.0028,.11,-.16,6)
      }
    }
    for(const s of [-1,0,1,2]){
      const back=s===2,d=back?-.72:1,u=back?0:s*.017
      const end=[x+u,-.01,.035*d+.006-abs(u)*.22]
      const knuckle=[x+u*.7,.005,.022*d+.005]
      cord(fixed,feet,[[x,.005,.005,1.2],knuckle,end],.0048,.004,.09)
      if(!lite)oval(fixed,0xcf8129,...knuckle,.0053,.0042,.0048,.1,.05,6)
      cord(fixed,horn,[end,[end[0],-.015,end[2]+d*.004,.9],[end[0],-.023,end[2]+d*.002,.05]],.003,.003,-.55,4)
    }
    // A pair of short leathers pass through the left fist. The loose
    // end travels across to the other glove and moves under its weight.
    cord(fixed,0x7b4222,[[x,.025,.001],[x,.037,-.006]],.0106,.0106,.08)
    oval(fixed,0xbd8031,x,.031,.005,.004,.004,.003,-1.3,0,8)
    cord(fixed,0x4a271c,[[x,.032,.003],[x,.018,.029],local(.019,-.012,.043),
      local(.02,-.061,.034+side*.004),local(.026,-.097,.034+side*.005),
      local(.05,-.149,.031+side*.006,1,loop,.46),local(.136,-.247,.01+side*.006,1,loop,1),
      local(.221,-.296,.007+side*.005,1,loop,.85),local(.301,-.319,.004,1,loop,.55),
      local(.369,-.305,.007),local(.418,-.263,.007)],.0033,.0017,.23,lite?4:6)
  }
  cord(fixed,0x78452b,[local(.416,-.238,.011),local(.422,-.305,.015),
    local(.431,-.368,.02,1,loop,.22),local(.413,-.415,.021,1,loop,.5)],.004,.0019,.18)
}

export function peregrine(T,{seed,site,lite}){
  const [,,slate,breast]=falconry[site]
  const m=sculpt(T,lite),{bone}=m
  const yaw=.86+.048*(seed%9),phase=(seed%41)*.037
  const fixed=bone('Glove')
  const body=bone('Breast',0,.067,-.021,fixed)
  const head=bone('Hood',0,.185,.07,body)
  const jaw=bone('Lower bill',0,.014,.05,head)
  const wings=sides.map(s=>bone('Wing '+s,s*.053,.132,.051,body))
  const eyes=sides.map(s=>bone('Eye '+s,s*.036,.041,.036,head))
  const tail=bone('Tail',0,.046,-.073,body)
  const loop=bone('Leather loop',0,0,0,fixed)
  const bones={fixed,body,head,jaw,wings,eyes,tail,loop}
  const colours=plumage(T,m,bones,slate,breast)
  portrait(T,m,bones,breast)
  jesses(m,bones,yaw)
  const root=m.finish()
  if(!lite)paint(T,root,colours)
  root.name='Peregrine'
  root.rotation.y=yaw
  root.boundingSphere=new T.Sphere(new T.Vector3(.16,0,.118),.61)
  function update(time,palm,watch){
    root.position.copy(palm)
    root.position.x-=.014
    root.position.y+=.05
    root.position.z-=.02
    const t=time*(.92+(seed%13)*.014)+phase
    const u=(t+.451*(seed%23))%12
    const glance=beat(u,1.65,1.94,3.6,3.89)
    const up=beat(u,4.45,4.78,6.62,6.93)
    const survey=beat(u,7.45,7.72,8.12,8.4)
    const settle=beat(u,8.61,9.02,10.23,10.94)
    const {rest,track,bearing,pitch,glance:check,lift}=watch
    // The folded outer wing opens a little as the perch comes up.
    const balance=lift*(1-settle)
    const flick=settle*sin(u*22)+.13*balance*sin(12*t)
    // A glance at a passer interrupts the search. The head leads the
    // breast, which pivots a little over the planted feet. Compensate for
    // the breast's roll and pitch to keep the bill on the moving subject.
    const sky=up*(1-track)
    const yawBody=.043*sin(2*t)+.146*track*(bearing-yaw)-.06*lift
    const pitchBody=.016*sin(4*t)-.089*sky+.071*settle+.046*check
    body.rotation.set(pitchBody,yawBody,.023*flick,'YXZ')
    const scan=rest+.062*sin(t)+(1.53-rest)*glance-(.64+rest)*up+(.82-rest)*survey
    const turn=scan+(1.72-scan)*check
    const gaze=turn+(bearing-turn)*track
    const neck=max(-1.86,min(1.57,gaze-yaw-yawBody))
    const down=.041*sin(3*t)+.33*glance-.29*up+.11*survey
    const tilt=down+(.64-down)*check
    head.rotation.set(tilt+(pitch-tilt)*track-pitchBody*cos(neck)-.023*flick*sin(neck),
      neck,.035*cos(t*4)-.156*glance*(1-track)-.142*check,'YXZ')
    tail.rotation.set(.069*sin(t*2.56)+.13*settle-.087*balance,.096*cos(t*2.3)+.037*flick,0)
    jaw.rotation.x=.17*beat(u,3.09,3.31,3.46,3.59)
    const blink=beat(t%3.7,2.1,2.16,2.193,2.294)
    for(const [k,s] of sides.entries()){
      eyes[k].scale.y=1-.958*blink
      const spread=(k?.049:.102)*balance
      wings[k].rotation.set(.034*flick,-s*(.37*settle+.036*flick+spread),
        s*(.18*settle+.023*flick+.57*spread))
    }
    loop.position.set(.003*cos(t*3)-.007*lift,.007*sin(t*3)-.006*lift,.011*sin(t*2)-.013*lift)
  }
  return {root,update}
}
