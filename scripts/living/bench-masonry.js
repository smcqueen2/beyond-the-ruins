const {cos,sin,PI}=Math

// A kerf with three circular lobes. The ring is cut directly into the
// trial block. Stay just clear of the striking point on the back margin.
function trefoil({stock,tint,lite},left,right,rear,front){
  const path=[],n=lite?11:26
  for(let i=0;i<n;i++){
    const u=i/n
    path.push([left+(right-left)*u,rear],[right,rear+(front-rear)*u],
      [right-(right-left)*u,front],[left,front-(front-rear)*u])
  }
  const x=.067,z=.021
  const angle=([a,b])=>Math.atan2(b-z,a-x)
  path.sort((a,b)=>angle(a)-angle(b))
  const profile=[[.3,.925,1],[.8,.925,.96],[.916,.908,.39],[.985,.905,.17],[1.08,.925,1.14],[1.13,.925,.97]]
  const start=stock.positions.length/3
  stock.grid(path.length,profile.length,(u,v,j,i)=>{
    const a=angle(path[j])
    const t=a-PI*.5,b=t-2*PI/3*Math.round(t/(2*PI/3))
    const r=.064*cos(b)+Math.sqrt(.066**2-(.064*sin(b))**2)
    const [k,h,g]=profile[i]||[0,.925,1]
    stock.vertex(i===profile.length?[path[j][0],h,path[j][1]]:[x+k*r*cos(a),h,z+k*r*sin(a)],tint,g)
  },true)
  const centre=stock.vertex([x,.925,z],tint)
  for(let j=0;j<path.length;j++)stock.indices.push(centre,start+(j+1)%path.length,start+j)
}

// Carve the front and back mouldings in section. Long arrises keep the
// dressed face readable even when the worker is seen from the courtyard.
function block(w){
  const {site,top,tint,stock,pad,rand,lite}=w
  const height=.925-top
  const rough=site==='dolforwyn',trial=site==='grosmont',buff=site==='llanblethian'
  const left=trial?-.355:rough?-.445:-.401,right=trial?.369:rough?.402:.422
  const rear=-.165
  const section=rough?
    [[.141,0,.57],[.158,.012,.86],[.169,.047,.8],[.157,.05,.5],[.174,.062,.92],
      [.161,.113,.89],[.157,.132,.87],[.122,height,1.07]]:
    buff?
    [[.181,0,.61],[.194,.015,.98],[.194,.054,1],[.173,.068,1.11],[.155,.069,.74],
      [.151,.074,.68],[.151,.106,.78],[.171,.106,.7],[.18,.115,.95],
      [.177,.137,1.04],[.165,.155,1.03],[.136,.166,1.08],[.124,.205,.91],[.082,height,1.1]]:
    trial?
    [[.174,0,.76],[.19,.016,1],[.19,.217,.95],[.169,height,1.12]]:
    [[.113,0,.69],[.13,.016,.94],[.13,.088,.96],[.171,.088,.67],[.179,.104,1],
      [.179,.127,.94],[.098,height,1.1]]
  const count=rough?(lite?9:21):lite?2:7
  const strips=[]
  for(let i=0;i<=count;i++){
    const x=left+(right-left)*i/count,arr=[]
    for(const [j,[d,y]] of section.entries()){
      const noise=rough?.011:.001
      const dz=rand(-noise,noise)
      const dy=j&&j<section.length-1?rand(-noise,noise)*.12:0
      arr.push([x,top+y+dy,trial?d:d+dz])
    }
    arr.push([x,.925,rear+.014],[x,.911,rear],[x,top,rear])
    strips.push(arr)
  }
  for(let i=0;i<count;i++){
    const a=strips[i],b=strips[i+1]
    for(let j=0;j<a.length;j++){
      if(j===section.length-1&&trial)continue
      const k=(j+1)%a.length
      const light=(section[j+1]?.[2]??1)*rand(rough?.83:.973,1.045)
      // Project the texture along this bevel. A diagonal projection
      // collapses into stripes when the bevel slopes towards the front.
      const sign=(a[k][1]-a[j][1])*(a[k][2]-a[j][2])<0?-1:1
      const vertex=([x,y,z])=>stock.vertex([x,y,z],tint,light,x*2.31,(z+sign*y)*2.03)
      stock.quad(vertex(a[j]),vertex(b[j]),vertex(b[k]),vertex(a[k]))
    }
  }
  if(trial)trefoil(w,left,right,rear+.014,.169)
  for(const [i,side] of [[0,-1],[count,1]]){
    const p=strips[i]
    const middle=[p[0][0],top+height*.5,-.029]
    for(let j=0;j<p.length;j++){
      const k=(j+1)%p.length
      stock.indices.push(stock.vertex(middle,tint,.8),stock.vertex(p[side===1?k:j],tint,.87),
        stock.vertex(p[side===1?j:k],tint,.87))
    }
  }
  for(const x of [left*.66,0,right*.66])pad(x,-.003,.311,.239,.64,top)

  // Paired facets along rows of chisel cuts. Each curls away from a
  // different edge, leaving uneven breaks in the tooling.
  const row=buff?2:trial?2:rough?5:2
  const p=section[row-1],q=section[row]
  const n=lite?21:51
  for(let i=0;i<n;i++){
    const x=left+.021+(right-left-.077)*i/n+rand(-.002,.002)
    const base=rand(.04,.34),end=rand(.55,.93)
    const point=(u,v)=>[x+u+.038*v,top+p[1]+(q[1]-p[1])*v,p[0]+(q[0]-p[0])*v+.0015]
    stock.face(point(0,base),point(.004,base),point(.002,end),point(-.001,end),tint,rand(.51,.87))
    if(!lite)stock.face(point(.004,base),point(.006,base),point(.004,end),point(.002,end),tint,1.32)
  }
  if(trial){
    // Construction circle, three compass pricks and a short, incomplete
    // return line at the chisel. The central panel is still unfinished.
    const n=lite?24:63
    for(let i=0;i<n;i++){
      if(i%11===0)continue
      const at=(j,r)=>[.067+r*cos(2*PI*j/n),.92525,.021+r*sin(2*PI*j/n)]
      stock.face(at(i,.146),at(i+1,.146),at(i+1,.1445),at(i,.1445),0x823e2d,rand(.83,1.28))
    }
    for(let j=0;j<3;j++){
      const a=PI*.5+2*PI*j/3
      const x=.067+.064*cos(a),z=.021+.064*sin(a)
      stock.face([x-.003,.9252,z],[x,.9252,z+.003],[x+.003,.9252,z],[x,.9252,z-.003],0x542c21)
    }
  }else{
    // Red ochre line snapped across the top. The broken course of
    // tool marks meets the chisel instead of continuing under it.
    const z=rough?-.118:buff?.056:.072
    const stroke=(a,b,z,d,g)=>stock.face([a,.9252,z],[a,.9252,z+d],[b,.9252,z+d],[b,.9252,z],0x86422e,g)
    stroke(left+.015,right-.011,z,.0028,.88)
    stroke(-.06,right-.032,-.074,.0018,.84)
    if(buff)for(const x of [left+.082,right-.082])
      stock.face([x,.9253,-.119],[x,.9253,.054],[x+.002,.9253,.054],[x+.002,.9253,-.119],0x925240)
  }
  const start=trial?-.142:left+.037
  if(!trial){
    // A narrow furrow runs up to the strike. The gauge line on the
    // uncut side stays continuous beyond the chisel.
    for(const [z,width,light] of [[-.076,.004,.42],[-.072,.003,1.25]]){
      stock.face([start,.92523,z],[start,.92523,z+width],[-.071,.92523,z+width],
        [-.071,.92523,z],tint,light)
    }
  }
  const countScars=lite?9:trial?11:39
  for(let i=0;i<countScars;i++){
    const x=start+(-.078-start)*i/countScars
    const z=rand(-.106,-.087),a=rand(.004,.012),b=-.075-z
    const point=(u,v)=>[x+u+a*v,.9254,z+b*v]
    stock.face(point(0,0),point(-.002,1),point(.003,.88),point(.005,.15),tint,rand(.5,.86))
    if(!lite)stock.face(point(.005,.15),point(.003,.88),point(.006,.77),point(.008,.2),tint,1.47)
  }
}

function stores({site,tint,stock,rand,lite,beam,top,pad}){
  const dark=site==='llanblethian'?0x7c7b74:site==='dolwyddelan'?0x676765:0x746c65
  // Mixed offcuts on the low shelf. Keep the fractures angular, with a
  // real resting face on each flake and a fresh, lighter shoulder.
  const stack=(x,z,width,depth,heights,base=.25)=>{
    for(const [index,h] of heights.entries()){
      const u=x+rand(-.019,.019),v=z+rand(-.019,.019),turn=rand(-.092,.092)
      const w=width*rand(.81,1),d=depth*rand(.8,1)
      const tone=index%2||site==='llanblethian'?dark:tint
      const rings=[[],[],[]]
      for(const [a,b] of [[-.92,-.54],[-.64,-1],[.82,-1],[1,-.72],[.93,.7],[.53,1],[-.82,.94],[-1,.56]]){
        const p=w*(a+turn*b),q=d*(b-turn*a)
        for(const [i,t] of [rand(.87,.97),1,rand(.73,.92)].entries()){
          const y=i===0?base:i===1?base+h*rand(.57,.91):base+h
          rings[i].push([u+p*t,y,v+q*t])
        }
      }
      for(let j=0;j<8;j++){
        const k=(j+1)%8
        for(let i=0;i<2;i++){
          const a=rings[i],b=rings[i+1]
          stock.face(a[j],b[j],b[k],a[k],tone,rand(.55,.89)+i*.16)
        }
        stock.indices.push(stock.vertex(rings[2][k],tone,.91),stock.vertex(rings[2][j],tone,.91),
          stock.vertex([u,base+h,v],tone,.91))
      }
      base+=h
    }
  }
  if(site==='dolforwyn'){
    stack(-.187,.06,.211,.119,[.051,.069,.072,.046])
    stack(.211,.073,.164,.122,[.107,.064])
  }else if(site==='llanblethian'){
    stack(-.24,.07,.123,.124,[.149])
    stack(.139,.064,.217,.127,[.063,.083,.083])
  }else if(site==='grosmont'){
    stack(-.114,.076,.249,.133,[.108,.056])
  }else{
    stack(.004,.046,.378,.116,[.064,.04])
    stack(.126,.063,.147,.113,[.087],.354)
  }
  // Three iron points of different gauges along the spare front board.
  const count=site==='grosmont'?3:2
  for(let i=0;i<count;i++){
    const z=.235+.047*i,x=i*.061-.268
    const r=.021-i*.003
    beam([x,top+r/2,z],[x+.28,top+r/2,z+.017],r,r,1,0x514e4a)
    beam([x+.27,top+r*.32,z+.017],[x+.327,top+r*.32,z+.019],r*1.39,.009,1,0xb2aaa0)
    pad(x+.131,z,.231,.051,.56,top)
  }
}

export function masonry(w){
  block(w)
  stores(w)
}
