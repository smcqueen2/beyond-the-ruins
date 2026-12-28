// Fit a piece to the curved flank, safely behind the calf and the
// stirrup leather. Depth is measured out from the wool, on either side.
const {sin,cos,PI,sqrt,abs}=Math
const tau=PI*2
const hide=0x713d22,edge=0xb07944,umber=0x39251d,brass=0xd2a354,iron=0x8e8a79
const flax=0xc8af7b,linen=0xe3d1a5
const seam=-.23,metal=-1.36
const path=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n))

function roll({m,body,kind,braid}){
  // The two riders carrying a roll also have short, cut-back cloaks.
  const wool=kind==='wool',tint=wool?0xa47947:0x77766a
  const r=wool?.074:.082,z=-.398,y=1.514
  const n=m.lite?8:16
  const profile=[[0,.6],[.018,1],[.168,1.06],[.196,.92],[.235,1],[.53,1.06],
    [.78,1],[.804,.915],[.848,1.05],[.98,1],[1,.67]]
  m.grid(profile.length-1,n,(i,t,u,s,c)=>{
    const [a,w]=profile[i],f=r*w*(1+.024*sin(3*u*tau+5*a))
    m.vertex((a-.5)*.58,y+f*c,z+f*s,tint,.79+.18*c+.07*sin(a*19),.19,3*a,u,body)
  })
  for(const sign of [-1,1]){
    const x=.29*sign
    m.oval(body,tint,x,y,z,.008,r*.72,r*.72,.18,0,n/2)
    m.cord(body,wool?edge:0x923929,path(n,t=>[.176*sign,y+.98*r*cos(t*tau),z+.98*r*sin(t*tau)]),.019,.008,seam,4)
    m.cord(body,braid,path(m.lite?8:23,t=>[x+sign*.007,y+r*(.06+.61*t)*cos(12*t),z+r*(.06+.61*t)*sin(12*t)]),
      .004,.005,.15,4)
    m.cord(body,hide,[[.175*sign,y-.008,z+.979*r],[.195*sign,1.402,z+.095],[.161*sign,1.395,-.23]],.011,.016,seam,4)
  }
}

export function attach(w){
  const {m,body,cut,side,base,braid,face,cloth,kind}=w
  if(kind==='wool'||kind==='mantle')return roll(w)
  const {lite}=m
  const at=(a,b,h=0)=>{
    const d=.092+.196*b
    const [x,y,z]=cut(.018+.311*a,side>0?1-d:d)
    return [x+side*h,y,z]
  }
  function cord(tint,n,fn,r=.005,width=r,finish=seam){
    m.cord(body,tint,path(n,fn),r,width,finish,4)
  }
  function panel(tint,n,k,point,shade=()=>1,finish=.21){
    m.grid(n,k,(_,u,v)=>{
      m.vertex(...point(u,v),typeof tint==='function'?tint(u,v):tint,shade(u,v),finish,u,v,body)
    },side<0,false)
  }
  function pin(u,v,h,r=.016,tint=brass){
    m.oval(body,tint,...at(u,v,h),r*.47,r,r,metal,0,lite?4:6)
  }
  function buckle(u,v,h,r=.118,tint=brass){
    cord(tint,lite?7:13,t=>at(u+r*cos(t*tau),v+r*.77*sin(t*tau),h),.005,.006,metal)
    cord(tint,1,t=>at(u,v+(t-.5)*r*1.66,h+.005),.004,.004,metal)
  }

  // Anchor the rear kit to the saddle. A light binding crosses the top,
  // with the folded return disappearing beneath the skirt.
  function hang(u,from,h=.025){
    cord(hide,lite?4:7,t=>at(u+(1.016-.61*u)*t*t,from+(1.783-from)*t,h*(1-t)+.009),.007,.017)
    pin(u,from,h+.007,.01)
  }

  if(['chequer','festoon','brocade'].includes(kind)){
    // A large facing catches the light behind the leg. The trim forms
    // an open figure for the guest and a pearled scallop at Raglan.
    if(kind==='chequer'){
      for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        panel((i+j)%2?base:braid,lite?1:2,lite?1:2,(u,v)=>at(.072+.153*(i+u),.169+.208*(j+v),.012),
          (u,v)=>.74+.12*u+.08*v)
      }
      for(const a of [.059,.85])cord(face,lite?3:8,t=>at(a,.153+.863*t,.013),.006)
      return
    }
    const gem=kind==='brocade'
    for(let i=0;i<3;i++){
      const band=(u,v)=>at(.024+.332*(i+u),.814-.42*sin(PI*u)+.112*v,.012+.004*v)
      panel(gem?braid:face,lite?5:10,2,band,(u,v)=>.77+.28*v)
      cord(gem?face:braid,lite?5:10,t=>band(t,0),.006,.007)
      pin(.19+.332*i,.333,.021,gem?.02:.015)
      if(gem&&!lite)for(let j=1;j<6;j++){
        const [x,y,z]=band(j/6,.51)
        m.oval(body,linen,x+side*.003,y,z,.005,.007,.007,metal,0,4)
      }
    }
    return
  }

  if(kind==='flask'||kind==='hide'){
    const wet=kind==='hide',x=.47,v=.477
    const clay=wet?0x7c4326:0x9e5831
    hang(.382,.795,.056)
    const [a,b,c]=at(x,v,.041)
    m.oval(body,clay,a,b,c,.058,.095,.084,seam,0,lite?8:14)
    // A raised welt around the edge and a narrow mouth plugged with wood.
    cord(edge,lite?10:20,t=>[a+side*.016,b+.091*sin(t*tau),c+.082*cos(t*tau)],.006)
    const neck=[[.067,.034],[.114,.023],[.12,.029],[.133,.028],[.134,.018],[.15,.018],[.151,0]]
    m.grid(neck.length-1,lite?6:12,(j,t,u,s,k)=>{
      const [y,r]=neck[j]
      m.vertex(a+r*s,b+y,c+r*k,j>4?0xa98154:clay,.83+.12*k,seam,u,t,body)
    })
    for(const s of [-1,1]){
      cord(wet?umber:flax,lite?5:9,t=>[a+side*(.018+.045*sin(PI*t)),b+.092*cos(PI*t),
        c+s*.024*sin(tau*t)],.005,.008)
    }
    pin(x,v,.102,.012)
    return
  }

  if(kind==='line'){
    hang(.52,.843,.026)
    for(let i=0;i<(lite?3:5);i++){
      const r=.283+i*(lite?.061:.032)
      cord(i%2?0xc3995d:flax,lite?9:18,t=>at(.467+r*cos(t*tau),.528+r*sin(t*tau),
        .023+.006*cos(2*t*tau+i)),lite?.009:.006,.007,.16)
    }
    cord(umber,3,t=>at(.475,.711+.269*t,.046),.007,.017)
    cord(edge,4,t=>at(.323+.318*t,.87-.06*sin(PI*t),.062),.011)
    return
  }

  if(kind==='dispatch'){
    // Small capped case at the stationary messenger's hip.
    const [x,y,z]=at(.464,.465,.044)
    for(const u of [.243,.701])hang(u,.59,.035)
    const profile=[[-.155,0],[-.152,.051],[-.133,.052],[-.124,.048],[.084,.048],
      [.088,.056],[.1,.057],[.133,.056],[.138,.052],[.142,0]]
    const line=(a,b,c)=>[x+a,y+b*.94-c*.34,z+b*.34+c*.94]
    m.grid(profile.length-1,lite?5:9,(j,t,u,s,k)=>{
      const [q,r]=profile[j]
      m.vertex(...line(r*s,r*k,q),j===2||j===6?brass:hide,.92+.15*k,seam,u,t,body)
    },true)
    for(const a of [-.071,.063])cord(umber,lite?5:8,t=>line(.053*sin(t*tau),.053*cos(t*tau),a),.006,.013,seam)
    return
  }

  if(kind==='billet'||kind==='loops'||kind==='mend'){
    // A rubbed patch or a second pad beneath the hanging straps.
    const pale=kind==='billet'
    const mark=(u,v)=>at(.06+.89*u,.075+.849*v,.008+.004*sin(PI*v))
    panel(pale?0x8e3331:cloth,lite?4:9,lite?3:6,mark,(u,v)=>.94+.33*sin(PI*u))
    if(pale){
      for(const v of [0,.11,.945])cord(braid,lite?5:10,t=>mark(t,v),.0065)
    }
    for(const u of [.271,.705]){
      const keeper=kind==='loops',patched=kind==='mend'&&u>.5
      const line=(t,h=0)=>at(u+.037*sin(5*t),1.256-1.008*t,.019+h+
        (keeper?.047*sin(PI*t)**3:.005*sin(PI*t)))
      hang(u,1.256,.019)
      cord(patched?edge:hide,lite?6:12,t=>line(t),.006,.021)
      if(patched)cord(umber,4,t=>line(.055+.37*t,.006),.006,.022)
      if(keeper){
        pin(u-.036,.253,.024,.012,iron)
      }else{
        buckle(u+.031,.8,.029,.116,patched?iron:brass)
        if(!lite)for(let i=0;i<4;i++)m.oval(body,umber,...line(.633+.092*i,.006),.003,.004,.004,seam,0,4)
      }
    }
    if(kind==='loops')cord(edge,6,t=>at(.687-.153*t,.301-.247*t,.032+.022*sin(PI*t)),.005,.01)
    return
  }

  if(!['sack','pouch','linen','letter','bread'].includes(kind))return
  const leather=kind==='pouch'||kind==='letter'
  const bread=kind==='bread',sack=kind==='sack'
  const tint=leather?0x7b4124:sack?flax:linen
  const bag=(u,v)=>{
    const fold=.006*sin(5*PI*u+v*2)
    const width=(bread?.76:sack?.82:1)*(.94+.06*sin(PI*v)-(sack?.37*v**4:0))
    const depth=leather?.04:bread?.081:.055
    const h=.006+(depth+fold)*sqrt(abs(sin(PI*v)*sin(PI*u)))
    return at(.465+(u-.5)*.931*width,.12+.839*v+.026*cos(7*u)*v,h)
  }
  for(const u of [.304,.64])hang(u,.883)
  panel(tint,lite?7:14,lite?5:10,bag,(u,v)=>.66+.3*v+.11*sin(PI*u*5+2*v),leather?seam:.31)
  if(leather){
    const flap=(u,v)=>{
      const value=kind==='letter'?.268+.401*abs(2*u-1):.513+.051*cos(tau*u)
      const p=bag(.04+.92*u,value+(1-value)*v)
      p[0]+=side*(.007+.006*(1-v))
      return p
    }
    panel(kind==='letter'?0x985632:edge,lite?6:12,lite?3:5,flap,(u,v)=>.72+.23*v,seam)
    cord(edge,lite?7:13,t=>flap(t,0),.004)
    if(kind==='letter'){
      for(const a of [-1,1])cord(linen,lite?3:6,t=>flap(.5+a*(t-.5)*.663,t),.003)
      cord(0x9a2822,8,t=>{
        const p=bag(.487,t)
        p[0]+=side*(t>.26?.017:.005)
        return p
      },.006,.01)
    }
    pin(.462,kind==='letter'?.412:.575,.052)
  }else{
    if(bread){
      const [x,y,z]=bag(.59,.741)
      m.oval(body,0xbc702e,x+side*.018,y,z,.032,.041,.055,.23,.31,lite?4:8)
    }
    const strap=sack?umber:kind==='linen'?0x576951:hide
    for(const s of [-1,1]){
      cord(strap,lite?5:10,t=>{
        const p=bag(.5+s*(bread?.37*(t-.5):.208),t)
        p[0]+=side*.009
        return p
      },.006,.011)
    }
    cord(strap,lite?5:10,t=>{
      const p=bag(t,sack?.883:.493)
      p[0]+=side*.011
      return p
    },.005,.008)
  }
}
