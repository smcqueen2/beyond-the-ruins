import {tau,sides} from './trade-workshop.js'

// The illustrated dimensions serve the shared workbench gesture. These
// are three separate constructions without a claim to surviving sizes.
const {sin,cos,PI,sqrt,abs}=Math
const iron=0x514b43,black=0x302c29,edge=0x827767,rope=0xb69260
const pale=0xe9c78c,split=0xa87340
export const vessels={
  'castell-y-bere':{kind:'pail',x:-.067,z:.140,rx:.206,rz:.206,foot:.526,n:16},
  montgomery:{kind:'cask',x:-.067,z:.137,rx:.247,rz:.247,foot:.249,n:20},
  cilgerran:{kind:'carrier',x:-.067,z:.071,rx:.311,rz:.171,foot:.598,n:20}
}

// Each batten is sawn to the arc of the head and has an exposed edge.
// A dark joint below the boards keeps their narrow gaps closed.
function head(w,x,y,z,rx,rz,number,shade=1){
  const {oak,stock,lite,rand}=w
  const colour=oak.options.map?0xffe2aa:0xc99358
  for(let i=0;i<number;i++){
    const x1=(i/number*2-1)*rx+.0008,x2=((i+1)/number*2-1)*rx-.0008
    const arc=u=>rz*sqrt(Math.max(0,1-(u/rx)**2))
    const gain=shade*rand(.91,1.13)*(oak.options.map?1.39:1),s=.031+.1*Math.floor(rand(0,10))
    oak.grid(lite?3:7,1,(u,v)=>{
      const dx=x1*(1-u)+x2*u,dz=(1-2*v)*arc(dx)
      oak.vertex([x+dx,y,z+dz],colour,gain,s+.035*(u-.5),.62+.135*(1+dz/rz)*.5)
    })
    for(const end of sides)stock.grid(lite?3:7,1,(u,v)=>{
      const dx=x1*(1-u)+x2*u
      stock.vertex([x+dx,y-.021*v,z+end*arc(dx)],split,v?.54:.9)
    })
  }
  w.turn(x,y-.021,z,[[0,0],[0,rx],[.017,rx],[.017,0]],0x4d3521,lite?22:44,rz/rx)
}

// An iron hoop with a turned lip, a lap seam and paired rivets.
export function band(w,x,y,z,rx,rz,h,seam,shade=1){
  const {stock,lite,oval}=w
  function point(a,u,v){
    return [x+sin(a)*(rx+u),y+v*h,z+cos(a)*(rz+u)]
  }
  const profile=lite?[[0,0,black],[.012,0,iron],[.012,1,iron],[0,1,edge]]:
    [[-.003,0,black],[.009,0,black],[.014,.097,edge],[.014,.21,iron],
      [.014,.84,iron],[.014,.96,edge],[.011,1,edge],[-.003,1,iron]]
  stock.grid(lite?24:48,profile.length-1,(u,v,j,i)=>{
    const [r,q,c]=profile[i],a=tau*u
    stock.vertex(point(a,r,q),c,shade*(.97+.17*sin(7*a)+.079*cos(17*a)))
  },true)
  stock.grid(4,1,(u,v)=>stock.vertex(point(seam+(u-.5)*.35,.0155,v),iron,v?1.34:.73))
  for(const a of [seam-.104,seam+.104])oval(...point(a,.016,.5),.008,.009,.008,edge,lite?4:7)
}

function handle(w,x,z,rx,rz){
  const {cord,stock,lite,oval}=w
  for(const s of sides){
    // Tall ears carry the pin above the hoop. Model the hole as a
    // ring of quads with the small iron axle passing through it.
    const hub=x+s*(rx-.012),y=.977
    const edge=(a,r,d)=>[hub+d,y+r*cos(a),z+r*sin(a)]
    for(const d of [-.012,.012]){
      stock.grid(lite?10:20,1,(u,v)=>{
        const a=tau*u
        const outer=Math.min(.047,.032/Math.max(.05,abs(sin(a))))
        stock.vertex(edge(a,v?outer:.014,d),v?0xcc9554:0x866042,.9+.13*cos(a*5))
      },true)
    }
    for(const outer of [false,true])stock.grid(lite?10:20,1,(u,v)=>{
      const a=tau*u,r=outer?Math.min(.047,.032/Math.max(.05,abs(sin(a)))):.014
      stock.vertex(edge(a,r,.024*v-.012),outer?pale:black)
    },true)
    w.beam([hub,.892,z],[hub,.955,z],.023,.062,1,0xbc854d)
    w.rod([hub-.029,y,z],[hub+.029,y,z],.009,iron)
    oval(hub+.029*s,y,z,.009,.016,.016,iron,lite?5:8)
  }
  // A lowered bail leaves the worker's elbow and striking arc clear.
  const arc=f=>[x+(rx+.016)*cos(f*PI),.977-.259*sin(f*PI),z+(rz+.019)*sin(f*PI)]
  cord(lite?16:32,arc,.008,black)
  cord(lite?5:12,t=>arc(.373+.254*t),.016,0x71411e)
  if(!lite)for(let i=0;i<9;i++){
    const f=.38+.03*i,[a,h,b]=arc(f)
    cord(9,t=>[a,h+.016*cos(tau*t),b+.016*sin(tau*t)],.0026,rope)
  }
}

export function vessel(w,spec){
  const {lite,stock,oak,rand,rod,beam,cord}=w
  const {kind,x,z,rx,rz,n,foot}=spec
  const cask=kind==='cask',pail=kind==='pail'
  const top=pail?.921:.915,h=top-foot
  const expand=t=>cask?.039*sin(t*PI):(t-1)*(pail?.041:.023)
  const point=(a,t,offset=0)=>[x+(rx+expand(t)+offset)*sin(a),foot+h*t,z+(rz+expand(t)+offset)*cos(a)]
  const bands=cask?[[.036,.048],[.221,.036],[.486,.036],[.618,.038]]:
    pail?[[.034,.046],[.357,.042]]:[[.019,.031],[.254,.035]]
  // A slight crown on the split boards and a darker inner edge make
  // real joints in the staves visible even inside the shadowed pail.
  for(let i=0;i<n;i++){
    const angle=u=>(i+u-.5)*tau/n
    const gain=rand(.84,1.19)*(oak.options.map?(cask?1.65:1.86):1)
    const strip=.032+Math.floor(rand(0,10))*.1
    const dye=oak.options.map?(cask?0xe2ba8d:0xffe6ba):(cask?0x986437:0xc1935b)
    const count=lite?2:4,rows=cask?(lite?6:12):4
    oak.grid(count,rows,(u,t)=>{
      const a=angle(u)
      const bevel=u===0||u===1
      const q=point(a,t,bevel?-.0033:.0012*sin(PI*u))
      const occlusion=.83+.17*t-.19*(t===0)-.11*(t===1)
      oak.vertex(q,dye,gain*occlusion*(bevel?.34:1.14),strip+.031*(u-.5),.622+.148*t)
    })
    if(pail){
      stock.grid(count,3,(u,t)=>{
        const bevel=u===0||u===1
        stock.vertex(point(angle(u),t,bevel?-.018:-.02),split,
          gain*(.18+.4*t)*(bevel?.51:1))
      })
      if(!lite){
        // Follow the inside of each split stave with a fine tool line.
        for(let j=0;j<3;j++)stock.grid(1,4,(u,t)=>{
          const a=angle(.112+.08*j+.017*u+.019*sin(6*t+j))
          stock.vertex(point(a,.068+.924*t,-.021),j===1?0x784320:pale,.46+.21*u)
        })
      }
    }
    stock.grid(count,1,(u,t)=>stock.vertex(point(angle(u),1,-.02*t),pale,
      (u===0||u===1?.48:.94)*(oak.options.map?.63:1)*gain))
    if(!lite){
      const start=rand(.13,.69),length=rand(.103,.277),a=angle(rand(.29,.61))
      stock.grid(1,4,(u,t)=>stock.vertex(point(a+.006*sin(t*5)+.009*u,t*length+start,.0019),split,u?.56:1.35))
    }
  }
  // The circular joints are held by ironwork rather than painted bands.
  for(const [i,[d,width]]of bands.entries()){
    const extra=expand((d+.5*width)/h)
    band(w,x,foot+d,z,rx+extra,rz+extra,width,i%2?-.44:.68)
  }
  if(pail){
    head(w,x,foot+.037,z,rx-.058,rz-.058,5,.33)
    handle(w,x,z,rx,rz)
  }else{
    head(w,x,.925,z,rx-.013,rz-.013,cask?7:9)
    if(cask){
      // A scribed circle on the head and short registration cuts across
      // the outer boards remain visible as the bung is driven home.
      if(!lite){
        for(const d of [.198,.203])stock.grid(54,1,(t,u)=>{
          const a=tau*t,r=d+.0018*u
          stock.vertex([x+r*cos(a),.9255,z+r*sin(a)],d>.2?0x58371d:pale,.84)
        })
        for(let j=0;j<3;j++)stock.grid(1,1,(u,v)=>{
          const a=1.61+.041*j+.023*v+.011*u,r=.183+.041*v
          stock.vertex([x+r*cos(a),.9259,z+r*sin(a)],pale,.98)
        })
      }
      // A plugged opening at the far shoulder of the head.
      const px=x+.104,pz=z+.078
      w.turn(px,.924,pz,[[0,.034],[.005,.033],[.006,.024],[.006,0]],black,lite?10:18)
      w.turn(px,.927,pz,[[0,.023],[.013,.021],[.015,0]],pale,lite?8:12)
    }else{
      for(const s of sides){
        const a=x+s*.169
        beam([a,.938,z-.121],[a,.938,z+.121],.041,.026,.86,0xb68047)
        for(const d of [-.082,.082]){
          rod([a,.942,z+d],[a,.952,z+d],.009,iron,.008)
          w.oval(a,.952,z+d,.009,.003,.009,black,lite?4:7)
        }
        // On the carrier a knotted rope grip hangs from the end boards.
        const bow=t=>[x+s*(rx+.087*sin(t*PI)),.807-.069*sin(PI*t),z+.089*cos(PI*t)]
        cord(lite?9:17,bow,.013,rope)
        for(const t of [0,1]){
          const [u,y,v]=bow(t)
          rod([u-.057*s,y,v],[u+.012*s,y,v],.011,rope)
          w.oval(u,y,v,.018,.021,.022,0x977040,lite?5:8)
        }
      }
    }
  }
}
