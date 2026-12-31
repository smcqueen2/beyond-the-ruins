// Invented cuts for the cast. They follow the cropped Ogmore carrier
// and share its neck joint, including in the compact costume.
const {PI,sin,cos,hypot}=Math
const skull=2,linen=1,metal=3,hair=8,gold=0xce974a
const cloth=[0xe8dbbf,0xd1c6ac,0xebe2ce,0xcbbcad,0xe3ccb0,0xb4b6ad]

export function headdress({rich,seed}){
  const mix=Math.imul(seed,0x6d2b7b7d)>>>0
  const cut=rich?['plaits','veil','fillet','mantle']:['plaits','kerchief','veil','cap','fillet','mantle']
  return {shape:cut[(mix>>>16)%cut.length],side:mix&16?1:-1,dye:cloth[(mix>>>7)%cloth.length]}
}

// This shell closes the back of the cropped hair. The front sweeps
// from a narrow part out towards the temples and disappears behind
// the ear. Keep the brows and the corners of the eyes clear.
function locks({strip,close,wide},look,style){
  const colour=look.hair,part=(.03+.17*look.fringe)*style.side
  const rows=[
    [.011,.059,.082,1.93],[.037,.078,.095,1.56],[.054,.081,.098,1.36],
    [.082,.084,.101,1.29],[.119,.085,.104,1.16],[.147,.086,.107,1.04],
    [.168,.086,.11,.76],[.18,.087,.112,.47],[.19,.086,.111,0],
    [.211,.082,.109,0],[.226,.073,.098,0],[.243,.057,.077,0],
    [.256,.034,.048,0],[.26,0,0,0]]
  strip(skull,colour,hair,wide+1,rows.length,(a,j,u)=>{
    const [y,w,d,gap]=rows[j],b=gap+(2*PI-2*gap)*u
    const ripple=sin(15*b+.63*j)+.52*cos(21*b-.19*j)
    const r=j===rows.length-1?0:.0012*ripple
    const tuck=style.shape==='cap'?Math.max(0,.074-y)*.151:0
    const lift=.032*Math.max(0,1-j/4)*Math.abs(sin(b))**3
    return [(w+r-tuck)*sin(b),y+.29*r+lift,(d+r-tuck)*cos(b)+.011,.49+.123*ripple]
  },true)
  if(!close)return
  const n=4
  for(const s of [-1,1])for(let k=0;k<n;k++){
    // The first few wisps trace the hairline, the others turn back
    // over them. Lose the ends in the hair beneath the head covering.
    const lift=k/n,phase=6*look.fringe+1.45*k+.53*s
    strip(skull,colour,hair,5,12,(a,j)=>{
      const t=j/11,h=sin(PI*t),wave=sin(8*t+phase)
      const b=part*(1-t)+s*t*(1.29+.105*lift)+.04*h*wave
      const r=(.0042+.0007*cos(phase))*h**.61
      const y=.184+.019*lift-.052*t*t+(.005+.0024*wave)*h-.005*t*s*style.side
      const tuck=.006*Math.max(0,Math.min(1,100*(y-.178+.013*(1-cos(b)))))+.0018*t
      // Flatten each lock against the skull. Wind the lighter and
      // darker fibres with it from the part to the tucked end.
      const d=.0014+.63*cos(a)*r-tuck
      return [(.086+d)*sin(b),y+1.22*r*sin(a),.012+(.11+d)*cos(b),
        .59+.21*cos(a+1.3*t+phase)+.11*cos(2*a+k)]
    })
  }
  // A few swept locks soften the blunt cutoff at the ear of the
  // source portrait. Gather them towards the tie at the nape.
  if(style.shape==='cap')return
  const count=style.shape==='kerchief'||style.shape==='fillet'?5:3
  const volume=style.shape==='fillet'||style.shape==='plaits'?.007:.001
  for(const s of [-1,1])for(let k=0;k<count;k++){
    strip(skull,colour,hair,5,11,(a,j)=>{
      const t=j/10
      const curve=k/count
      const u=.95+curve*.53+.75*t*t+.09*sin(5*t+curve)
      const w=.008*sin(PI*t)**.53
      const x=.079+volume*sin(PI*t)-.01*t**3
      const y=.169-.129*t+.012*sin(k*2)*t*t+.016*t*curve
      return [s*(x+w*sin(a))*sin(u),y,.011+.093*cos(u)+w*cos(a),
        .63+.21*cos(a+k)+.094*sin(3*a)]
    })
  }
}

// Three strands run alternately over and under the centre line. The
// normal to the path runs across the ear, then down behind the jaw.
function plaits({strip,close,rod},look,style){
  const loop=style.shape==='plaits'
  const turns=loop?4:3
  const steps=close?turns*9+1:12
  for(const sign of [-1,1]){
    function line(t){
      const bend=sin(t*PI)
      const x=.066+.014*sin(PI*Math.min(1,t*1.72))+(loop?.014:.011)*bend-(loop?.026:.004)*t**3
      const y=.181-.128*t-(loop?.05:.015)*bend
      const z=.082-(loop?.179:.103)*t+.021*sin(2*PI*t)
      return [x,y,z]
    }
    const path=[]
    for(let j=0;j<=steps;j++){
      const t=j/steps
      const [,y,z]=line(t-.001),[,v,w]=line(t+.001),m=hypot(v-y,w-z)
      path.push([...line(t),(w-z)/m,(y-v)/m])
    }
    for(let k=0;k<(close?3:1);k++){
      strip(skull,look.hair,hair,5,steps+1,(a,j)=>{
        const t=j/steps,[x,y,z,dy,dz]=path[j]
        const phase=2*PI*(t*turns+k/3)+.16*sin(11*t+look.fringe)*sin(PI*t)
        const r=.0128*(.47+.53*sin(PI*t)**.43)*(1-.19*t*t)
        const across=r*((close?.594:1)*cos(a)+(close?.55*sin(phase):0))
        const depth=r*((close?.61:.91)*sin(a)+(close?.41*sin(phase*2):0))
        return [sign*(x+depth),y+across*dy,z+across*dz,
          .69+.19*cos(a+k*2)+.145*sin(phase*2)]
      })
    }
    if(close&&loop){
      rod(skull,look.rich?gold:look.coat,look.rich?metal:0,
        [sign*.062,.045,-.082],[sign*.058,.046,-.087],.012)
    }
  }
}

// The linen hangs from a close crown to the nape. A kerchief is
// gathered behind the neck. The open veil falls free of the ears.
function linenCut({strip,wide,close,oval},look,style){
  const {shape,dye,side}=style
  const short=shape==='kerchief'||shape==='cap',tied=shape==='kerchief'
  const pinned=shape==='veil'
  const edge=look.rich?gold:shape==='mantle'?look.coat:0xb29a7f
  const fall=short?(tied?[
    [.041,.022,.105,2.79],[.054,.068,.112,2.36],
    [.083,.087,.112,1.79],[.128,.093,.115,1.48]
  ]:[
    [.026,.083,.103,1.78],[.042,.086,.107,1.47],
    [.082,.09,.108,1.29],[.128,.092,.112,1.24]
  ]):pinned?[
    [-.025,.138,.155,1.03],[-.012,.136,.154,1.036],
    [.043,.114,.135,1.092],[.128,.098,.118,1.018]
  ]:[
    [-.049,.148,.168,1.72],[-.036,.144,.165,1.74],
    [.026,.119,.146,1.58],[.12,.098,.12,1.35]
  ]
  const rows=fall.concat([
    [.165,.095,.119,tied?1.27:1.06],[.184,.094,.121,tied?.97:.86],
    [.198,.093,.12,tied?.66:.56],[.205,.091,.118,0],
    [.218,.087,.113,0],[.231,.078,.103,0],[.245,.066,.089,0],
    [.259,.049,.067,0],[.266,.027,.041,0],[.269,0,0,0]])
  function panel(u,j,extra=0){
    const [h,w,d,gap]=rows[j],a=gap+u*(2*PI-2*gap)
    const f=Math.max(0,1-j/6),top=Math.min(1,w/.059)
    const fold=.72*sin(11*a+.22*j)+.43*cos(7*a-.2*j)+.34*sin(17*a-.16*j)
    const r=(.0016+f*f*(short?.0014:.016))*fold*top+extra
    const dip=short?.009*f*sin(a)*side:
      f*f*(.006*sin(6*a+j*.24)-(.023+.022*look.frill)*Math.max(0,-cos(a)))
    const bias=side*sin(a)*(.005+.006*f)*top
    return [(w+r)*sin(a),h+dip+.38*r+bias,
      (d+r)*cos(a)+.011,.91+(.086+.112*f)*fold-.084*f]
  }
  strip(skull,dye,linen,wide+1,rows.length,(a,j,u)=>panel(u,j),true)
  if(close){
    // Roll the selvage back on itself. The stitched margin follows
    // the edge, even where the cloth turns around the jaw.
    for(const s of [-1,1]){
      strip(skull,dye,linen,4,8,(a,j,u)=>panel(s>0?u*.018:1-u*.018,j,.0024*sin(PI*u)),true)
      if(!short)strip(skull,edge,look.rich?metal:0,2,7,(a,j,u)=>
        panel(s>0?.022+u*.005:.978-u*.005,j,.0013),true)
    }
    if(!short)strip(skull,edge,look.rich?metal:0,wide+1,2,(a,j,u)=>{
      const p=panel(u,0,.001),q=panel(u,1,.001)
      for(let i=0;i<3;i++)p[i]+=(q[i]-p[i])*(.16+j*.21)
      return p
    },true)
    if(pinned)for(const s of [-1,1]){
      const [x,y,z]=panel(s>0?0:1,5,.003)
      oval(skull,gold,metal,x,y,z,.005,.006,.004)
    }
  }
  if(!tied)return
  oval(skull,dye,linen,0,.054,-.103,.027,.019,.016)
  for(const s of [-1,1]){
    strip(skull,dye,linen,close?9:4,8,(a,j,u)=>{
      const t=j/7,w=(u-.5)*(.019+.039*t)
      return [s*(.011+.049*t)+w,.051-t*(s>0?.079:.054)-w*.59,
        -.107-.027*t+.005*sin(10*u+3*t),.81+.163*cos(10*u+3*t)]
    },true)
  }
}

// A narrow band above the brow, crossing over the edge of the linen
// or fastening the dressed hair. The two ends meet behind the ears.
function fillet({strip,close,wide,oval},look,style){
  const {shape,dye,side}=style
  const bare=shape==='plaits'||shape==='fillet'
  const tied=shape==='kerchief'
  const fine=look.rich
  const narrow=shape==='plaits'||shape==='mantle'
  const height=tied?.026:narrow?.014:.02
  const tint=tied||shape==='cap'?dye:shape==='fillet'?look.coat:fine?gold:look.trim
  const kind=tied||shape==='cap'?linen:narrow&&fine?metal:0
  function band(a,f,offset=0){
    const c=cos(a),s=sin(a)
    const roll=.0019*sin(PI*f)+.00063*cos(4*PI*f)
    const radius=(bare?.09:.098)+roll-.002*f+offset
    const depth=(bare?.115:.124)+roll-.002*f+offset
    const h=(bare?.193:.199)-.022*(1-c)-.009*s*side+height*f
    return [radius*s,h+(tied?.005*sin(a*3+f):0),.011+depth*c,.87+.12*sin(f*2*PI)+.06*cos(7*a)]
  }
  strip(skull,tint,kind,wide,close?8:3,(a,j)=>band(a,j/(close?7:2)))
  if(close&&!tied){
    for(const f of [.097,.783])strip(skull,fine?gold:shape==='cap'?0xa18c6d:dye,fine?metal:linen,
      wide,2,(a,j)=>band(a,f+j*.087,.0013))
    if(fine){
      const jewel=look.frill>.5?0x6b2333:0x24534b
      const [x,y,z]=band(0,.51,.001)
      oval(skull,gold,metal,x,y,z,.009,.009,.0035)
      oval(skull,jewel,metal,x,y,z+.003,.005,.006,.0025)
      for(let i=1;i<12;i++){
        const [u,v,w]=band(i*PI/6,.53,.0018)
        oval(skull,0xeedcb9,metal,u,v,w,.003,.003,.003,5)
      }
    }
  }
}

function gathered({strip,close,wide},look,style){
  // The paired plaits tuck into a low coil. A much smaller cross-tie
  // secures the plain fillet, leaving more of the hair visible.
  const loose=style.shape==='plaits'
  strip(skull,look.hair,hair,wide,close?13:6,(a,j)=>{
    const b=PI*j/(close?12:5)
    const ridge=sin(a*13+4*b),r=sin(b)*(1+.029*ridge)
    return [r*sin(a)*(loose?.063:.055),.067-(loose?.052:.043)*cos(b),
      -.082+r*cos(a)*(loose?.034:.046),.66+.22*ridge]
  })
  if(close)for(const s of [-1,1]){
    strip(skull,style.dye,linen,4,13,(a,j,u)=>{
      const b=PI*j/12
      return [s*.041*cos(b)+(u-.5)*.007,.067-.039*cos(b),
        -.084-sin(b)*(loose?.035:.046),.84+.13*sin(PI*u)]
    },true)
  }
}

export function headwear(kit,look){
  const style=headdress(look)
  if(look.road)style.shape=look.hat
  locks(kit,look,style)
  if(style.shape==='plaits'||style.shape==='fillet')gathered(kit,look,style)
  else linenCut(kit,look,style)
  if(style.shape==='plaits'||style.shape==='mantle')plaits(kit,look,style)
  if(style.shape!=='veil')fillet(kit,look,style)
}
