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

// Overlapping pointed vanes, paler along the worn margin and shaft.
// Layer the wing coverts like scales over the folded primaries.
function vane(m,bone,colour,start,end,w,side,tail=false,barred=false){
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
  const {grid,vertex,oval,lite}=m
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
    const r=.0012*sin(u*49+f)+.00083*cos(u*83+7*t)
    const bar=(i+Math.round(1.1*cos(u*44)+.47*sin(33*u)))%count
    const darken=bar===(lite?1:2)&&y<.215&&y>.083
    const line=darken?.9:!lite&&bar===3&&y<.202?.41:.025
    tone.copy(pale).lerp(dark,line).lerp(back,ease((.39-c)*1.9))
    const neck=ease((y-.217)/.062)
    vertex(s*(w+r),y+.001*sin(19*u+i*.4),low+(high-low)*(.5+c*.5)+r*c,
      tone,.77+.21*c+.075*sin(35*u+i*.6),.89,2*u,1-t,body,head,neck)
  })
  for(const [k,side] of sides.entries()){
    const wing=wings[k]
    // Feathered breeches and the round leading edge of the folded wing.
    oval(body,breast,.026*side,.092,-.025,.025,.042,.035,.88,-.46,lite?8:12,.86)
    oval(wing,slate,side*.057,.166,-.032,.024,.059,.115,.94,-.51,lite?8:16)
    const n=lite?4:8
    for(let i=0;i<n;i++){
      const u=i/(n-1)
      vane(m,wing,i%2?0x374454:0x303844,
        [side*(.067+.007*sin(PI*u)),.144+.065*u,-.024],
        [side*(.049+.015*u),.026+.055*u,-.245+.061*u],.019,side,false,true)
    }
    for(let row=0;row<(lite?1:3);row++){
      const count=lite?5:10
      for(let i=0;i<count;i++){
        const u=(i+.39*(row%2))/count,h=sin(PI*u)
        const z=.038-.053*row-.04*u
        const y=.158+.077*u-.026*row
        const x=side*(.068+.012*h+.002*row)
        vane(m,wing,i%2?slate:0x515e70,[x,y,z],[x*.984,y-.049+.009*h,z-.086+.024*h+.004*sin(i*6.9)],.0097,side)
      }
    }
    if(!lite){
      // Short scalloped edge feathers lie over the shoulder joint.
      for(let row=0;row<2;row++)for(let i=0;i<8;i++){
        const f=(i+.41*row)/8
        const a=[side*(.052+.015*sin(f*PI)),.149+.073*f-.016*row,.071-.029*f-.022*row]
        const b=[side*(.076+.008*sin(f*PI)),a[1]-.032,a[2]-.046]
        vane(m,wing,i%3?slate:0x47546b,a,b,.0086,side)
      }
    }
  }
  const n=lite?5:9
  for(let i=0;i<n;i++){
    const w=2*i/(n-1)-1
    vane(m,tail,i%2?0x394154:slate,[w*.014,.121,-.071],
      [w*.055,.021+.002*i,-.257+.016*w*w],.015,1,true,true)
  }
}

function portrait(T,m,{head,jaw,eyes},breast){
  const {grid,vertex,oval,lite,cord}=m
  const pale=new T.Color(breast),hood=new T.Color(0x242f41),tone=new T.Color()
  const profile=[
    [.233,0,.048,.048],[.24,.028,.02,.08],[.251,.037,.009,.091],
    [.264,.044,.005,.099],[.28,.046,.003,.103],[.294,.045,.004,.104],
    [.307,.042,.008,.103],[.32,.034,.016,.095],[.329,.022,.029,.082],
    [.333,.009,.044,.066],[.334,0,.055,.055]
  ]
  // Below the eye, a dark wedge comes down over the white cheek.
  const n=lite?2:4
  grid(n*(profile.length-1),lite?22:80,(i,t,u,s,c)=>{
    const j=min(profile.length-2,Math.floor(i/n)),f=i/n-j
    const [y,w,lo,hi]=profile[j].map((a,k)=>a+(profile[j+1][k]-a)*f)
    const mask=ease((y-.282+.005*c+.0025*sin(19*c))*174)
    const whisker=ease((.238-abs(c-.57-(y-.265)*6))*9)*ease((y-.244)*139)
    tone.copy(pale).lerp(hood,max(mask,whisker,ease((.09-c)*8)))
    vertex(w*s,y,lo+(hi-lo)*(.5+c*.5),tone,.98-.18*max(0,-c)+.09*sin(51*u+3*i),.74,u,t,head)
  })
  for(const [k,s] of sides.entries()){
    const x=s*.036,y=.293,z=.085
    oval(head,yellow,x,y,z,.0105,.0106,.0114,-.38,0,lite?8:14)
    oval(eyes[k],0x120f0e,x+s*.002,y,z+.002,.009,.0089,.0095,-1,0,lite?8:16)
    if(!lite){
      oval(eyes[k],0xf9f5d9,x+s*.009,y+.0037,z+.007,.0011,.0013,.0011,-1,0,8,1.6)
      cord(head,ink,[[s*.045,.304,.076,.4],[s*.041,.305,.087,1],[s*.027,.303,.104,.55]],.004,.003,.63)
    }
  }
  // Cere, paired nares, swept cutting edge and the dark hook at the tip.
  oval(head,yellow,0,.28,.103,.019,.014,.018,-.14,.21,lite?8:14)
  for(const s of sides)oval(head,0x473420,s*.016,.283,.111,.0023,.003,.003,-.6,0,8)
  cord(head,0x727983,[[0,.282,.108,1],[0,.281,.117,.95],[0,.279,.124,.79],[0,.274,.13,.61]],
    .016,.01,-.48,lite?6:12)
  cord(head,horn,[[0,.276,.126,.95],[0,.273,.13,.82],[0,.268,.133,.6],[0,.261,.134,.32],[0,.251,.131,.04]],
    .011,.008,-.72,lite?6:12)
  oval(jaw,horn,0,.266,.112,.013,.006,.018,-.5,.03,lite?8:12)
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
    for(const s of [-1,0,1,2]){
      const back=s===2,d=back?-.72:1,u=back?0:s*.017
      const end=[x+u,-.01,.035*d+.006-abs(u)*.22]
      cord(fixed,feet,[[x,.005,.005,1.2],[x+u*.7,.005,.022*d+.005],end],.0048,.004,.09)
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
  plumage(T,m,bones,slate,breast)
  portrait(T,m,bones,breast)
  jesses(m,bones,yaw)
  const root=m.finish()
  root.name='Peregrine'
  root.rotation.y=yaw
  root.boundingSphere=new T.Sphere(new T.Vector3(.16,0,.118),.61)
  function update(time,palm){
    root.position.copy(palm)
    root.position.x-=.014
    root.position.y+=.05
    root.position.z-=.02
    const t=time*(.92+(seed%13)*.014)+phase,u=t%12
    const glance=beat(u,1.65,1.94,3.6,3.89)
    const up=beat(u,4.45,4.78,6.62,6.93)
    const survey=beat(u,7.45,7.72,8.12,8.4)
    const settle=beat(u,8.61,9.02,10.23,10.94)
    const flick=settle*sin(u*22)
    body.rotation.set(.016*sin(4*t)-.089*up+.071*settle,.044*sin(2*t),.023*flick)
    head.rotation.set(.041*sin(3*t)+.38*glance-.24*up+.11*survey,
      -.32+.086*sin(t)+1.39*glance-.71*up+1.07*survey,.035*cos(t*4)-.182*glance,'YXZ')
    tail.rotation.set(.069*sin(t*2.56)+.13*settle,.096*cos(t*2.3)+.037*flick,0)
    jaw.rotation.x=.17*beat(u,3.09,3.31,3.46,3.59)
    const blink=beat(t%3.7,2.1,2.16,2.193,2.294)
    for(const [k,s] of sides.entries()){
      eyes[k].scale.y=1-.958*blink
      wings[k].rotation.set(.034*flick,-s*(.37*settle+.036*flick),s*(.18*settle+.023*flick))
    }
    loop.position.set(.003*cos(t*3),.007*sin(t*3),.011*sin(t*2))
  }
  return {root,update}
}
