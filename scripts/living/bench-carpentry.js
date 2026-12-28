const {cos,sin,PI}=Math
const fresh=0xdba66a,heart=0xa67243,iron=0x49453e

// Tapered cross pins are left proud until the final blow. A dark end
// with a small split helps to read the three-dimensional joint.
function pin({rod,stock,lite}){
  const x=-.067,z=-.073
  rod([x,.895,z],[x,.906,z],.025,0x563a27,.024,lite?7:16)
  rod([x,.905,z],[x,.925,z],.0225,fresh,.021,lite?7:16)
  stock.face([x-.018,.9251,z+.007],[x-.016,.9251,z+.009],
    [x-.006,.9251,z+.003],[x-.006,.9251,z+.002],heart)
}

// Smooth shoulder curve and small neck hollow cut from a single yoke.
// Cross-sections move with the blank so that grain follows the cut.
function yoke(w){
  const {oak,top,rod,stock,cord,pad,lite,hoop}=w
  const n=lite?24:48
  const path=[]
  for(let i=0;i<=n;i++){
    const u=i/n,x=(2*u-1)*.641,t=Math.abs(x)
    const f=Math.min(1,Math.max(0,(t-.168)/.37))
    const narrow=f*f*(3-2*f)
    const high=.905-.034*narrow
    const low=top+.028*narrow
    const back=-.147+.048*narrow
    const front=.123-.11*narrow-.095*Math.max(0,1-(t/.166)**2)**.65
    const r=.025
    path.push([[x,low,back+r],[x,low+r,back],[x,high-r,back],[x,high,back+r],
      [x,high,front-r],[x,high-r,front],[x,low+r,front],[x,low,front-r]])
  }
  for(let i=0;i<n;i++){
    const uv=j=>.62+.156*(1-Math.abs((j*4/n)%2-1))
    for(let k=0;k<8;k++){
      const j=(k+1)%8
      // End shoulders and chamfers expose fresh sapwood.
      const colour=w.plank?0xffddaa:0xba8452
      const light=k===3?1.38:k%2?.93:1.3
      const put=(a,b,t)=>oak.vertex(path[a][b],colour,light,.252+t,uv(a))
      oak.quad(put(i,k,-.025),put(i,j,.025),put(i+1,j,.025),put(i+1,k,-.025))
    }
  }
  for(const i of [0,n]){
    const ring=path[i].slice()
    if(i===0)ring.reverse()
    const a=stock.vertex(ring[0],fresh)
    for(let j=2;j<8;j++)stock.indices.push(a,stock.vertex(ring[j-1],fresh),stock.vertex(ring[j],fresh))
  }
  for(const s of [-1,1]){
    const x=s*.564
    // Blocks bear the raised ends as the pin is struck.
    w.beam([x,top+.014,-.124],[x,top+.014,.066],.104,.028,.68)
    for(let j=0;j<3;j++){
      cord(lite?9:15,t=>[x+s*j*.013,.837+.049*cos(2*PI*t),-.043+.068*sin(2*PI*t)],.0063,0xb38a53)
    }
    cord(lite?9:17,t=>[x-.031*s+.079*s*t,.818-.035*Math.min(1,sin(PI*t)*2),.021+.236*sin(PI*t)],.0085,0x977042)
    pad(x,-.028,.161,.134,.63,top)
  }
  pad(0,-.025,.37,.212,.77,top)
  pin(w)
  // The smaller vessel is parked at the foot of the bench.
  const x=.277,z=.565,y=w.ground(x,z),nStaves=lite?10:17
  for(let i=0;i<nStaves;i++){
    const a=(i+.5)*2*PI/nStaves
    const point=(r,t,h)=>[x+r*cos(t),y+h,z+r*sin(t)]
    const edge=(PI-.038)/nStaves
    const height=i===0||i===Math.floor(nStaves/2)?.32:.278
    const outer=point(.132,a-edge,height),end=point(.132,a+edge,height)
    const b=point(.121,a-edge,height),c=point(.121,a+edge,height)
    stock.face(point(.106,a-edge,0),outer,end,point(.106,a+edge,0),heart,.88+.15*sin(i*15))
    stock.face(outer,b,c,end,fresh)
    stock.face(b,point(.096,a-edge,.017),point(.096,a+edge,.017),c,heart,.44)
  }
  for(const h of [.053,.229])hoop(x,y+h,z,.113+.09*h,.113+.09*h,.009,iron,lite?10:18)
  cord(lite?9:18,t=>[x+.129*cos(PI*t),y+.305+.097*sin(PI*t),z+.097*sin(PI*t)],.008,0xae915c)
  w.turn(x,y,z,[[.011,.101],[.015,.099],[.016,0]],0x553521)
  pad(x,z,.186,.172,.81)
}

function scaffold(w){
  const {top,beam,stock,rod,cord,lite,pad}=w
  const back=-.159,front=.055
  // Chop a square housing almost halfway through the scantling. Keep
  // the striking edge exactly level on the shoulder beside the cut.
  const bar=(a,b,h)=>beam([a,(h+top)/2,-.052],[b,(h+top)/2,-.052],.214,h-top,1.32)
  bar(-.759,-.05,.925)
  bar(.053,.757,.925)
  bar(-.053,.055,.853)
  for(const x of [-.0494,.0524]){
    stock.face([x,.852,back+.01],[x,.917,back+.01],[x,.917,front-.01],[x,.852,front-.01],fresh,.86)
  }
  stock.face([-.049,.8535,back+.006],[-.049,.8535,front-.006],[.052,.8535,front-.006],[.052,.8535,back+.006],fresh)
  // Ragged fibres and hammer scallops at the bottom of the housing.
  for(let j=0;j<(lite?7:17);j++){
    const z=-.135+j*(lite?.024:.01),x=w.rand(-.042,.008)
    stock.face([x,.854,z],[x+.005,.854,z+.004],[x+.027,.854,z+.01],[x+.023,.854,z+.003],
      j%2?0xeac698:0xa0693f)
  }
  for(const x of [-.17,.161])stock.face([x,.9253,back+.01],[x,.9253,front-.01],
    [x+.003,.9253,front-.01],[x+.003,.9253,back+.01],0x623c28)
  for(const x of [-.53,-.17,.17,.53])pad(x,-.047,.314,.18,.65,top)
  // Split poles bound in pairs with bark left on the lower lengths.
  for(let i=0;i<3;i++){
    const z=i===2?.088:i===1?.157:.019,h=i===2?.406:.296
    rod([-.767,h,z],[.713,h,z],.067,i===1?0x775134:0x93704a,.061,lite?7:13)
    if(!lite)for(let k=0;k<9;k++){
      const a=k*2*PI/9
      rod([-.76,h+.066*cos(a),z+.066*sin(a)],[.7,h+.06*cos(a),z+.06*sin(a)],.0034,0x684528)
    }
  }
  for(const s of [-1,1])for(const i of [-1,0,1]){
    cord(lite?9:19,t=>[s*.436+i*.017,.331+.133*cos(2*PI*t),.088+.149*sin(2*PI*t)],.009,0xb99a6a)
  }
}

function joint(w){
  const {beam,rod,top,pad,stock}=w
  const y=(.905+top)/2
  beam([-.698,y,-.061],[.456,y,-.061],.192,.905-top,1.12)
  beam([-.067,y,.033],[-.067,y,.401],.176,.905-top,1.21)
  // Growth rings on the freshly sawn brace. Its medullary rays and
  // annual rings run across the end rather than following the shaft.
  const counts=w.lite?7:15
  stock.grid(counts,counts,(u,v)=>{
    const a=u-.21,b=v-.7
    const r=Math.hypot(a,b*.92)+.023*sin(a*9+b*4)
    const gain=.84+.084*cos(41*r)+.07*sin(9*u+11*v)
    stock.vertex([-.147+.16*u,top+.009+.16*v,.4014],0xbf8855,gain)
  })
  stock.face([-.015,top+.009,.402],[-.012,top+.009,.402],[-.039,y+.007,.402],[-.039,y+.004,.402],heart,.59)
  // Through tenon on the working side and the end grain of the brace.
  beam([-.067,y,-.181],[-.067,y,-.143],.091,.101,1,heart)
  for(const s of [-1,1]){
    const x=-.067+s*.085
    stock.face([x,.9051,.026],[x,.9051,.142],[x+.002,.9051,.142],[x+.002,.9051,.026],0x533e27)
    rod([x,.899,.081],[x,.9055,.081],.011,0x644530)
  }
  for(const x of [-.457,-.148,.215])pad(x,-.061,.295,.162,.58,top)
  pad(-.067,.231,.141,.243,.74,top)
  pin(w)
  // A second brace with reduced ends lies on the lower rails.
  beam([-.613,.286,.084],[.616,.286,.084],.148,.15,1.03)
  for(const s of [-1,1]){
    beam([s*.603,.286,.084],[s*.736,.286,.084],.08,.085,1.14)
    rod([s*.67,.316,.084],[s*.67,.329,.084],.017,0x422d20)
  }
}

export function carpentry(w){
  if(w.site==='criccieth')yoke(w)
  else if(w.site==='pennard')scaffold(w)
  else joint(w)
}
