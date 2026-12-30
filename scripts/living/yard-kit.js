// The props on the post suggest work in progress. All seven outdoor
// versions hang below the handrail, ahead of the sliding rein. The
// indoor pair is seen in profile and uses the outside of the side rail.
const {sin,cos,PI,abs}=Math
const tau=2*PI
const iron=0x433c34,bright=0xa99c79,brass=0xc09a4c,hide=0x764527,edge=0xbf8950
const pin=.971

function button({rod,lite},x,y,z,r,tint=brass){
  rod([x,y,z-.005],[x,y,z+.005],r,tint,.83*r,lite?5:9)
  if(r<.015||!lite){
    rod([x,y,z+.002],[x,y,z+.006],r*.72,tint,.001,lite?5:8)
  }
}

// Curve a flat strap along a line in the front plane. A narrow raised
// return at each edge catches light on even a dark leather band.
function strap({stock,lite},fn,width,tint,count=10){
  stock.grid(lite?Math.ceil(count*.6):count,lite?1:4,(u,v)=>{
    const p=fn(u),a=fn(Math.max(0,u-.002)),b=fn(Math.min(1,u+.002))
    const dx=b[0]-a[0],dy=b[1]-a[1]
    const k=(v-.5)*width/Math.max(.00001,Math.hypot(dx,dy))
    const h=lite?0:.0024*sin(PI*v)
    stock.vertex([p[0]-dy*k,p[1]+dx*k,p[2]+h],tint,lite?1:v===0||v===1?.59:1.12)
  })
}

function peg(w){
  // Leave the projecting iron head at 1.046 m clear.
  w.beam([.906,pin,1.507],[1.114,pin,1.507],.041,.045,.92)
  w.rod([.937,pin,1.512],[.937,pin,1.561],.017,iron,.014)
  button(w,.937,pin,1.562,.023)
}

function comb(w){
  const {beam,rod,cord,lite}=w
  const x=.937,y=.744
  strap(w,t=>[x+.063*cos(PI*t),y+.062+.171*sin(PI*t),1.544],.024,hide,14)
  beam([x-.103,y,1.518],[x+.103,y,1.518],.036,.159,.98)
  beam([x-.096,y,1.541],[x+.096,y,1.541],.014,.135,1,iron)
  for(let j=-2;j<=2;j++){
    const h=y+.025*j
    beam([x-.088,h,1.554],[x+.088,h,1.554],.018,.009,1,bright)
    for(let i=0;i<(lite?6:11);i++){
      const u=x+.081*(2*i/(lite?5:10)-1)
      rod([u,h,1.56],[u,h-.002,1.575],.005,0x887962,.002,3)
    }
  }
  for(const side of [-1,1])button(w,x+side*.078,y+.069,1.544,.011)
  for(let i=0;i<(lite?4:16);i++){
    cord(lite?2:5,t=>[x-.067+i*.002+.053*t,y-.022+.012*cos(t*6+i*.61)-.047*t,1.572-.004*sin(PI*t)],
      .0017,i%3?0x452c21:0x805237)
  }
}

function scoop(w){
  const {stock,oval,lite,rod}=w
  const x=.937,y=.704
  strap(w,t=>[x+.019*cos(PI*t),.89+.094*sin(PI*t),1.543],.013,hide)
  rod([x,y+.061,1.492],[x,.912,1.542],.024,0x93532b,.019,lite?7:12)
  button(w,x,.89,1.553,.012,0x542f1e)
  // Hollowed wooden bowl and a thinner worn lip at its rough mouth.
  const n=lite?12:22
  const rows=[[.02,1.435,.49],[.75,1.47,.81],[1,1.545,1],[.98,1.555,1.31],
    [.874,1.55,1.12],[.78,1.508,.78],[.41,1.473,.53],[.001,1.467,.48]]
  stock.grid(n,rows.length-1,(u,v,j,i)=>{
    const a=u*tau,[r,z,g]=rows[i],f=r*sin(a)
    stock.vertex([x+.107*r*cos(a)*(1-.187*f),y+.109*f,z-.015*f],0xce8d4d,g)
  },true)
  for(let i=0;i<(lite?4:13);i++){
    const k=i%5-2,dy=Math.floor(i/5)
    oval(x+.019*k,y-.086+.009*dy+.003*k*k,1.538-.009*dy,.006,.008,.004,0xe3be73,4)
  }
}

function guests(w){
  const {lite,rod,cord}=w
  for(const s of [-1,1]){
    const x=.937+s*.051
    rod([x,pin,1.521],[x,pin,1.559],.009,iron)
    const base=s===1?.814:.792,tint=s===1?0xdb9b45:0x982e27
    const band=t=>[x+.051*sin(t*tau),base+(pin+.012-base)*cos(t*tau),1.533+.011*sin(t*tau)]
    strap(w,band,.026,tint,25)
    if(!lite)cord(23,t=>{const [u,h,z]=band(t);return [u,h,z+.004]},.0028,0xe0b260)
    for(let j=0;j<5;j++){
      const [u,h,z]=band(.267+.116*j)
      button(w,u,h,z+.006,j===2?.019:.009,brass)
    }
    button(w,x,pin,1.559,.012)
  }
  // Short loose end on one of the matching browbands.
  for(let i=0;i<(lite?4:10);i++){
    const k=i*tau/(lite?4:10)
    rod([.988,.644,1.535],[.985+.018*cos(k),.576+.006*sin(k),1.546+.018*sin(k)],.004,0xb34426,.007)
  }
  button(w,.988,.636,1.546,.012)
}

function messenger(w){
  const {rod,lite,cord}=w
  const p=t=>[.86+.153*t,.617+.275*t,1.451]
  const n=lite?8:15
  rod(p(0),p(.912),.061,0x794025,.063,n)
  rod(p(.792),p(1),.067,0x9d5635,.069,n)
  for(const t of [.03,.162,.73,.824,.956])rod(p(t),p(t+.03),t>.79?.071:.065,
    t===.162||t===.73?iron:brass,t>.79?.071:.065,n)
  strap(w,t=>[.857+.158*t,.675+.24*t+.19*sin(PI*t),1.526+.015*sin(PI*t)],.02,0x4d3021,16)
  if(!lite)for(let i=2;i<13;i++){
    const q=t=>{const a=p(t);a[2]+=.063;return a}
    cord(2,t=>q(.07+i*.048+.027*t),.0016,0xdbb173)
  }
  const a=p(.746)
  button(w,a[0],a[1],1.521,.021,brass)
}

// Slotted strap left on the last rail after the pad is taken outside.
function billet(w){
  const line=t=>[.936+.034*sin(t*4),.999-.395*t,1.541-.011*cos(5*t)]
  strap(w,line,.071,0x874126,17)
  for(let i=0;i<5;i++){
    const [x,y,z]=line(.61+i*.078)
    button(w,x,y,z+.001,.006,0x352417)
  }
  const [x,y,z]=line(.417)
  clasp(w,x,y,z+.01,.042)
}

function clasp(w,x,y,z,r){
  w.cord(w.lite?8:17,t=>[x+r*cos(t*tau),y+r*.82*sin(t*tau),z],.006,brass)
  w.rod([x,y-r*.89,z],[x+.006,y+r*.99,z+.004],.004,bright)
}

// The damp cloth and hood both hang from a single point. Repeat the
// folds across the return face so the fabrics also work in profile.
function cloth(w,hood){
  const {stock,cord,rod,lite}=w
  if(!hood){
    // Straw twisted into a wisp. Tight cord at the middle, cut ends
    // spreading out from the wet cloth.
    for(let j=0;j<(lite?10:29);j++){
      const a=j*2.4,r=.024+.019*(j%4)/3
      const edge=.014*sin(a*3)
      cord(lite?2:4,t=>[.779+edge+(.285+.01*cos(a))*t,
        .748+sin(a)*r+.017*sin(5*t),1.451+r*cos(a)],
        lite?.009:.005,j%3?0xb08b43:0xdec17d)
    }
    for(const x of [.839,1.027])cord(10,t=>[x,.748+.044*cos(t*tau),1.451+.045*sin(t*tau)],.006,hide)
  }
  const width=lite?8:17
  for(const side of [-1,1]){
    const point=(u,v)=>{
      const a=u*2-1
      const spread=hood?.118-.087*v:.111-.077*v*v
      const x=.937+a*spread+(hood?.018:.007)*sin(6*v)
      const y=.614+.38*v+(hood?.043*abs(a):.017*sin(a*6))*(1-v)
      const z=1.517+(.015+.011*(1-v))*sin(11*u+.8*v)+.024*side
      return [x,y,z]
    }
    stock.grid(width,lite?6:12,(u,v)=>{
      const light=.89+.19*sin(11*u+.8*v)
      const dye=hood?0x773731:0xc7ad84
      stock.vertex(point(u,v),dye,light*(hood||v>.35?1:.36+1.65*v))
    })
    if(side<0)continue
    if(hood){
      for(const s of [0,1]){
        cord(width,t=>point(t,.035+.035*s),s?.004:.008,s?0xc69850:0xceac6e)
      }
      for(const t of [.03,.97])cord(8,u=>point(t,u),.004,0xb28b53)
      clasp(w,.937,.878,1.568,.032)
    }else{
      for(let j=0;j<=width;j++){
        const [x,y,z]=point(j/width,0)
        rod([x,y,z],[x-.006,y-.021-.011*cos(j*3),z],.002,0x806444)
      }
      cord(width,t=>point(t,.164),.006,0x677875)
    }
  }
}

// In the long range the cameras face opposite sides of the aisle.
// The pad hangs by billet straps beneath the upper rail. Its opposite
// number is being unfastened, one of the straps already hanging free.
function saddlePad({key,stock,rod,lite}){
  const s=key==='daily-life-6'?-1:1
  const loose=s<0,n=lite?8:14,m=lite?5:8
  const wool=loose?0x3c6061:0x853d31,binding=loose?0xb39367:0xc19458
  const strap=loose?0x543323:0x66391f
  const clamp=x=>Math.max(0,Math.min(1,x))
  const fall=u=>Math.exp(-((u-.487)**2)*27)
  const quilt=(i,j)=>loose?i%3===1:(i+j)%4===2||(i-j)%4===0
  // Fold the wool over the rail. The weight between the straps pulls
  // the middle down. With one billet released the near corner droops.
  function layer(u,v,fold){
    const t=clamp((v-.49)/.33),seat=t*t*(3-2*t)
    const sag=.012*fall(u)+(loose?.047*(1-u)**3:.006*u)
    const crease=sin(14*u+v+s)+.51*cos(23*u-1.5*v)
    const lift=(1-v)**2*(.015*(2*u-1)**4+.004*crease)
    const sink=quilt(Math.round(u*n),Math.round(v*m))?.002:0
    const x=1.173+.036*seat+(.009-.006*seat)*crease-sink+
      fold*(.022+.012*(1-v)+.008*sin(PI*v)*fall(u))
    return [s*x,.609+.321*v-sag+lift+.004*sin(9*u+v),
      .928+.328*u+.01*s*(1-v)**2+.008*(1-2*u)*(1-v)**4]
  }
  for(const fold of [0,1]){
    stock.grid(n,m,(u,v,i,j)=>{
      const trough=quilt(i,j)
      const wear=.14*sin(21*u+v)+.1*cos(19*v-2*u)
      const shade=.72+.28*fold+.14*sin(14*u+v+s)+wear-(trough?.175:0)
      stock.vertex(layer(u,v,fold),wool,shade*(.74+.26*clamp(v*5)),u+.07*v,v)
    })
  }
  // Close the padded edge and the darker underside between the folds.
  stock.grid(n,lite?2:3,(u,v)=>{
    const p=layer(u,1,v)
    p[1]+=.014*sin(PI*v)
    stock.vertex(p,wool,.68+.45*v)
  })
  stock.grid(n,1,(u,v)=>stock.vertex(layer(u,0,v),wool,.39+.22*v))
  for(const u of [0,1]){
    stock.grid(1,m,(f,v)=>stock.vertex(layer(u,v,f),wool,.48+.32*f))
  }
  // Interpolate across the two triangles of each quilted panel so the
  // woven edging and the leather both follow the folds in the cloth.
  function face(u,v,h){
    const a=clamp(u)*n,b=clamp(v)*m
    const i=Math.min(n-1,Math.floor(a)),j=Math.min(m-1,Math.floor(b))
    const x=a-i,y=b-j,far=x+y>1
    const p=layer((i+1)/n,j/m,1),q=layer(i/n,(j+1)/m,1)
    const r=layer((i+Number(far))/n,(j+Number(far))/m,1)
    const at=k=>p[k]*(far?1-y:x)+q[k]*(far?1-x:y)+r[k]*abs(1-x-y)
    return [at(0)+s*h,at(1),at(2)]
  }
  for(const top of [false,true]){
    stock.grid(n,lite?1:2,(u,t)=>{
      const v=top?.909+.055*t:.015+.068*t
      const stain=.12*sin(26*u)+.077*cos(13*u+s)
      stock.vertex(face(u,v,.002+.0015*sin(PI*t)),binding,
        (.74+.3*sin(PI*t)+stain)*(top?1:.82))
    })
  }
  for(const u of [0,1]){
    stock.grid(1,m,(t,v)=>stock.vertex(face(u+(1-2*u)*t*.029,v,.0018),wool,.54+.7*t))
  }
  if(!lite)for(let j=0;j<n;j++){
    const v=loose?.876:.112
    stock.grid(1,1,(a,b)=>stock.vertex(face((j+.14+.61*a)/n,v+.011*b,.0024),
      binding,.67+.16*sin(4*j)))
  }

  for(const u of [.215,.785]){
    const free=loose&&u<.5
    // Carry each billet from the stud down over the rolled edge. The
    // undone end turns outwards and twists to reveal the punched slots.
    function billet(v,t){
      const edge=.061*(2*v-1)
      const turn=free?clamp((.72-t)/.69)**2:0
      const w=u+edge*(1-.44*turn)+.159*turn
      const p=face(w,clamp(t),.006+.018*turn)
      if(t>1){
        const d=t-1
        p[0]=s*(1.242-.012*clamp(d*3))
        p[1]+=(1.042-p[1])*d
      }
      p[0]+=s*(.003*sin(PI*v)+turn*.012*(v-.5))
      p[1]+=.004*turn*(2*v-1)
      return p
    }
    const levels=lite?[2,1.48,1.12,1,.8,.6,.4,.2,.094]:
      [2,1.894,1.52,1.115,1,.875,.75,.625,.5,.375,.25,.125,.079]
    stock.grid(lite?2:4,levels.length-1,(v,t,i,j)=>{
      const p=billet(v,levels[j])
      const wear=.12*cos(3*j+7*u)+(j===0||j===levels.length-1?.24:0)
      const edge=abs(2*v-1)
      stock.vertex(p,edge===1?0x42271c:strap,.97+wear+.31*sin(PI*edge))
    })
    const z=.928+.328*u
    rod([s*1.19,1.027,z],[s*1.239,1.027,z],.016,iron,.014)
    const t=free?.75:.5
    const [x,y,h]=billet(.5,t)
    // A flattened brass frame, dull on the edges, with an iron tongue.
    const bow=a=>Math.sign(a)*abs(a)**.69
    stock.grid(lite?8:12,3,(a,b,i,j)=>{
      const d=a*tau,r=[.79,.84,.99,1.05][j]
      stock.vertex([x+s*(.004+.005*sin(PI*b)),y+.032*bow(cos(d))*r,
        h+.034*bow(sin(d))*r],brass,.58+.48*sin(PI*b)+.1*sin(d))
    },true)
    const front=x+s*.009
    rod([front,y,h-.031],[front,y,h+.031],.0045,brass)
    rod([front,y,h],[front+s*.003,y-.03,h+.002],.0035,bright,.002)
    for(let j=0;j<(free?5:2);j++){
      const r=.16+.083*j
      stock.grid(1,1,(a,b)=>{
        const p=billet(.42+.16*a,r+.024*b)
        p[0]+=s*.002
        stock.vertex(p,0x2d1c15,.68)
      })
    }
  }
}

export function furnish(w){
  if(w.indoors)return saddlePad(w)
  const kit={'carreg-cennen':comb,coity:scoop,dinefwr:billet,kidwelly:guests,
    ogmore:w=>cloth(w,false),rhuddlan:messenger,'white-castle':w=>cloth(w,true)}[w.site]
  if(!kit)return
  peg(w)
  kit(w)
}
