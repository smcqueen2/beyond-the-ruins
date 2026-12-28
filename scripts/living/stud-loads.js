import {jug} from './trade-workshop.js'

// These contents interpret the imagined transactions in work.mjs,
// portraits.mjs and craft.mjs. The first pannier faces the guided view.
export const packs={
  candleston:['linen','space'],
  'carreg-cennen':['fittings','grain'],
  cilgerran:['fish','fish'],
  dinefwr:['bedroll','bread'],
  dolforwyn:['chest','fittings'],
  dolwyddelan:['bread','space'],
  montgomery:['apples','apples'],
  newcastle:['onions','leeks'],
  pennard:['jug','crock'],
  swansea:['wool','jug']
}

// Cargo can be lashed over a cask or between the hoops of a chest.
// Cart units sit on the deck in two bays, each just over a metre long.
export const carts={
  coity:['harvest','sacks'],
  flint:['pitchers','casks'],
  kenfig:['unloading','pair'],
  ogmore:['provisions','cloth'],
  rhuddlan:['stores','timbers'],
  skenfrith:['sacks','catch'],
  tenby:['passage','casks']
}

// Roof, lining, valance, edge, number of bows minus one, curtain
// treatment, coachwork decoration and a bench load.
export const parties={
  chepstow:[0xbfad89,0x96754b,0x36466a,0xdec889,4,'short','bar','trunk'],
  denbigh:[0x613445,0xb58469,0xbe9858,0x542938,3,'tied','round','bread'],
  kidwelly:[0xb9955c,0xb59b73,0x723744,0xe0cb97,5,'short','diamond','linen'],
  laugharne:[0x48614a,0x96784b,0x416044,0xd4b16c,3,'swept','bar','basket'],
  raglan:[0x703346,0xb87550,0x602036,0xe1ba61,4,'swept','diamond','wool']
}

const {PI,cos,sin,sqrt}=Math
const tau=2*PI,sides=[-1,1]
const flax=0xccaf79,oak=0x825431,rope=0xb99861,dark=0x533520,iron=0x474542
const metal=-1.3

// The market jug and garden jug already share a profile. Supply the
// same lathe and handle operations directly to the single horse skin.
function wares(m,b){
  const {grid,vertex,cord,oval,lite,plank}=m
  function turn(x,y,z,shape,colour,n=lite?7:12,scale=1){
    grid(shape.length-1,n,(i,t,u,s,c)=>{
      const [dy,r,dye=colour,gain=1]=shape[i]
      vertex(x+s*r,y+dy,z+c*r*scale,dye,gain*(.64+.32*Math.min(1,t*3)),-.16,u,t,b)
    })
  }
  function curve(n,fn,r,tint){
    const path=Array.from({length:n+1},(_,i)=>fn(i/n))
    cord(b,tint,path,r,r,.18,lite?3:4)
  }
  const lathe={turn,cord:curve,lite}

  // A lidded planked case with iron bands and a lock plate. In carts
  // the flat top also supports a removable basket, roll or pottery.
  function chest(x,y,z,w,h,d,colour=oak){
    for(let j=0;j<4;j++){
      plank(b,colour,[x-w/2,y+(j+.5)*h/4,z],[x+w/2,y+(j+.5)*h/4,z],d,h*.247,.2,.69+.078*j)
    }
    for(const end of sides){
      const side=x+end*(w/2+.002)
      for(const k of sides){
        const a=z+k*.33*d
        plank(b,iron,[side,y,a],[side,y+h+.007,a],.014,.035,metal)
        if(!lite)for(const v of [.12,.89])oval(b,0xc39f56,side+.009*end,y+h*v,a,.007,.01,.01,metal,0,4)
        if(end>0)plank(b,iron,[x-w/2,y+h+.003,a],[x+w/2,y+h+.003,a],.035,.009,metal)
      }
      plank(b,dark,[side,y+h*.57,z],[side,y+h+.003,z],.019,.063,.1)
      oval(b,0xb08a43,side+.012*end,y+.73*h,z,.008,.014,.014,metal,0,6)
    }
  }

  function wicker(x,y,z,rx,rz,h,handle=false){
    const rings=lite?4:10,n=lite?10:18
    const edge=(a,r,v)=>[x+rx*r*sin(a),y+h*v,z+rz*r*cos(a)]
    grid(rings,n,(i,t,u,s,c)=>{
      const weave=i%2?1:-1
      const radius=.79+.21*t+.012*weave*cos(u*PI*n)
      vertex(x+rx*s*radius,y+h*t,z+rz*c*radius,i%2?0xaa7950:0x906139,
        .79+.081*weave*cos(u*PI*n)+.16*t,.11,3*u,t,b)
    })
    // A dark lining under the produce hides the back of the weave.
    grid(2,n,(i,t,u,s,c)=>{
      const r=[0,.75,.986][i]
      vertex(x+rx*r*s,y+h*[.012,.036,.992][i],z+rz*r*c,0x80512d,.52+.42*t,.12,u,t,b)
    },true)
    curve(n,t=>edge(t*tau,1,1),.011,0xcfa16d)
    for(let j=0;j<n;j+=2){
      const a=tau*j/n
      cord(b,j%4?flax:0x936537,[edge(a,.796,0),edge(a,1.01,1)],.006,.006,.17,4)
    }
    if(handle){
      const span=Math.min(.252,.54*rz+.03)
      curve(lite?7:14,t=>[x+.011*cos(PI*t),y+h+span*sin(PI*t),z+rz*cos(PI*t)],.011,0x84532b)
    }
  }

  // A bolt lies across the bed. Rope hoops compress the wool, and the
  // visible spiral on each cut end follows the outer strip of fabric.
  function bolt(x,y,z,len,r,tint,edge=flax){
    const rows=[[-1,.001],[-1,.91],[-.961,1],[-.69,1.018],[-.63,.945],[-.55,1.018],
      [0,1.03],[.55,1.018],[.63,.945],[.69,1.018],[.961,1],[1,.91],[1,.001]]
    grid(rows.length-1,lite?6:12,(j,t,u,s,c)=>{
      const [d,k]=rows[j]
      vertex(x+d*len*.5,y+s*r*k,z+c*r*k,j===4||j===8?edge:tint,.87+.15*s+.046*cos(9*d+4*s),.38,u*2,t,b)
    },true)
    for(const side of sides){
      const knot=x+len*.315*side
      curve(lite?6:9,t=>[knot,y+.99*r*sin(tau*t),z+.99*r*cos(tau*t)],.006,rope)
      if(!lite)grid(28,1,(_,t,u)=>{
        const d=.893*r*t+.004*(u-.5)
        vertex(x+side*(len*.5+.001),y+d*sin(tau*2*t),z+d*cos(tau*2*t),edge,.85,.14,u,t,b)
      },side>0,false)
    }
  }

  function straw(x,y,z,w,d){
    const count=lite?8:22
    for(let i=0;i<count;i++){
      const a=tau*i/count,dx=w*sin(a),dz=d*cos(a)
      const h=.015+.029*sin(53*a)
      cord(b,i%2?0xd0ae62:0xac823f,[[x+dx*.59,y-.029,z+dz*.61],
        [x+dx*.96,y+h+.015,z+dz*.93,.77],[x+1.03*dx,y+h,z+dz*1.06,.11]],.007,.004,.18,3)
    }
  }

  function crock(x,y,z,r,h,tint,pitcher=true){
    if(pitcher)jug(lathe,x,y,z,r,h,tint)
    else turn(x,y,z,[[0,.63*r],[h*.43,r],[h*.77,.95*r],[h*.91,.75*r],
      [h*.96,.88*r],[h,.88*r,0xe4b06e],[h,.75*r],[h*.79,.74*r,tint,.53],[h*.53,0,tint,.17]],tint)
  }

  function bread(x,y,z,r){
    turn(x,y,z,[[0,r*.77],[r*.28,r],[r*.54,r*.95],[r*.83,r*.68,0xc5833b],
      [r*.97,r*.36,0xd79b52],[r*1.03,0,0xe5b46b]],0xaa5726)
    for(const s of sides)curve(4,t=>[x+r*(t-.5),y+r*(1.02-.52*(t-.5)**2),z+.2*r*s],.004,0xf4ca80)
  }
  function crop(x,y,z,r,kind,i){
    if(kind==='bread')bread(x,y,z,r)
    else if(kind==='apples'){
      const hue=[0xa0331d,0xbd4e27,0xae9332][i%3]
      oval(b,hue,x,y+.72*r,z,r,.89*r,r,.06,0,lite?4:8)
      if(!lite)cord(b,dark,[[x,y+1.4*r,z],[x+.011,y+1.85*r,z,.71]],.003,.003,.06,3)
    }else if(kind==='onions'){
      turn(x,y,z,[[0,.35*r],[.48*r,r],[r,.95*r],[1.38*r,.58*r],[1.68*r,.18*r],
        [2*r,.14*r,0x8c7f38],[2*r,0]],i%2?0xc78442:0xdeaf64,lite?6:9)
    }else{
      const h=y+r*(3.66+.59*sin(i*9))
      const u=x+.036*sin(i*13)
      cord(b,0xc4c78a,[[x,y-.04,z],[x,y+.091,z,.82],[u,h-.034,z,.62]],r*.6,r*.56,.19,6)
      for(const s of sides)cord(b,i%2?0x436744:0x697d3e,[[u,h-.08,z,.71],
        [u+.012*s,h,z+.014*s],[u+.04*s,h+.065,z+.03*s,.12]],.023,.007,.26,4)
    }
  }

  // Small river fish lie head to tail, silver sides up. The body
  // narrows before the two tips of the fin, as on the market boards.
  function catchOfDay(x,y,z,len,direction){
    const profile=[.012,.076,.117,.129,.108,.071,.03,.011]
    grid(profile.length-1,lite?5:9,(i,t,u,s,c)=>{
      const r=len*profile[i]
      vertex(x+s*r,y+.49*r*c,z+direction*len*(.808*t-.5),
        i===2?0x755744:s<-.38?0x333a32:s<.4?0x6a785f:0xb6b7a2,.73+.17*c,-.38,u,t,b)
    },direction>0)
    for(const s of sides){
      cord(b,0x766c45,[[x,y,z+direction*len*.267,.65],[x+s*.043,y+.003,z+direction*len*.463,.03]],
        .019,.007,-.18,4)
    }
    const head=z-.39*len*direction
    oval(b,0xdaa347,x-.014,y+.041*len,head,.009,.005,.009,-.37,0,6)
    oval(b,0x27231a,x-.014,y+.045*len,head,.005,.005,.005,-.88,0,4)
  }

  function filled(x,y,z,rx,rz,h,kind,small=false,handle=false){
    wicker(x,y,z,rx,rz,h,handle)
    const top=y+h-.014
    oval(b,kind==='fish'?0x8d7952:0x97653a,x,top-.023,z,rx*.953,.039,rz*.937,.19,0,lite?8:14)
    if(kind==='fish'){
      const n=small?3:6
      for(let i=0;i<n;i++){
        const u=(i-(n-1)*.5)*1.46/n
        const len=rz*(1.32+.18*cos(i*3))
        const bed=top-.023+.039*sqrt(1-(u/.953)**2)
        catchOfDay(x+rx*u,bed+.044*len,z,len,i%2?1:-1)
      }
    }else{
      const n=small?kind==='bread'?1:2:kind==='bread'?3:4
      const rows=small?kind==='bread'?2:3:kind==='bread'?2:3
      for(let j=0;j<n;j++)for(let i=0;i<rows;i++){
        // One of the six apples has slipped into the sling on the
        // outer slat. Cart baskets and the far pannier stay full.
        if(small&&kind==='apples'&&x>0&&j===1&&i===1)continue
        const a=(2*j+1)/n-1,d=(2*i+1)/rows-1
        const gain=1-a*a-d*d
        crop(x+rx*.829*a,top-.008+.018*gain,z+rz*.843*d,.917*Math.min(rx/n,rz/rows),kind,j+7*i)
      }
    }
  }
  return {chest,wicker,bolt,straw,crock,filled}
}

export function packLoad(m,b,x,kind,cloth){
  const {chest,wicker,bolt,straw,crock,filled}=wares(m,b)
  const y=1.089
  if(kind==='space'){
    wicker(x,y,0,.139,.195,.251)
    return
  }
  if(kind==='chest'||kind==='fittings'){
    chest(x,y,0,.245,.348,.348,kind==='chest'?0x874e2e:0x634935)
    if(kind==='fittings'){
      for(const z of [-.063,.022,.086]){
        m.plank(b,iron,[x-.097,1.455,z],[x+.097,1.455,z],.043,.023,metal)
        for(const end of sides)m.oval(b,0xb08d49,x+.06*end,1.47,z,.007,.006,.007,metal,0,6)
      }
    }
    return
  }
  if(['linen','wool','bedroll'].includes(kind)){
    chest(x,y,0,.238,.214,.334)
    const dye=kind==='linen'?0xe1d3b1:kind==='wool'?cloth:0x765437
    for(const d of sides)bolt(x,1.383,.087*d,.236,.081,d>0?dye:0xb49763)
    if(kind!=='linen')bolt(x,1.522,0,.231,.078,kind==='wool'?0xc5a673:cloth)
    return
  }
  if(kind==='jug'||kind==='crock'){
    wicker(x,y,0,.137,.191,.261)
    m.oval(b,0xac823f,x,1.188,0,.126,.115,.177,.27,0,m.lite?6:10)
    straw(x,1.345,0,.127,.175)
    crock(x-.012,1.188,0,.099,kind==='jug'?.361:.278,kind==='jug'?0xb66138:0x767044,kind==='jug')
    return
  }
  filled(x,y,0,.136,.196,.297,kind,true,kind==='bread'||kind==='apples')
}

export function cartLoad(m,b,cloth,bay,rear,sack,barrel){
  const {chest,filled,bolt,straw,crock}=wares(m,b)
  const {plank,oval,cord,lite}=m
  const y=.827,z=rear?-3.184:-2.146
  // The fixture pins the standing part of the rope to the side rail.
  // The bight passes over the lid or roll, outside a basket's opening.
  function lash(at,high,rise=0){
    const ridge=high+rise,wide=high>1.58
    for(const s of sides){
      const x=s*.665
      oval(b,iron,x*.944,.914,at,.032,.021,.021,metal,0,6)
      const ring=Array.from({length:11},(_,j)=>[x,.902+.043*cos(tau*j/10),at+.043*sin(tau*j/10)])
      cord(b,iron,ring,.007,.007,metal,4,[1,0,0])
      const path=[[x,.936,at],[x,1.294,at],[x,1.372,at],[x*.929,1.391,at],
        [(wide?.568:.458)*s,high,at],[(wide?.491:.317)*s,ridge,at],[0,ridge+.003,at]]
      cord(b,rope,path,.012,.012,.22)
      if(lite)continue
      const knot=Array.from({length:16},(_,j)=>[x+.017*sin(j*1.17),.933+.0043*j,at+.017*cos(j*1.17)])
      knot.push([x*1.036,.938,at-.013],[x*1.033,.837,at-.06,.51])
      cord(b,rope,knot,.008,.008,.21,5)
    }
  }
  if(bay==='casks'){
    for(const s of sides)barrel(m,b,.263*s,y,z,.25,.674)
    lash(z,1.511)
    return
  }
  if(bay==='sacks'||bay==='provisions'){
    for(const s of sides){
      sack(m,b,.248*s,y,z-.227,.208,.555,s>0?0x9c7950:0xc09e62)
      sack(m,b,.248*s,y,z+.207,.209,.686,s>0?0xaf8e5a:0xd4bd91)
    }
    lash(z+.093,1.416,.023)
    return
  }
  if(bay==='cloth'){
    chest(0,y,z,1.039,.474,.899,0x6d4931)
    for(let i=-1;i<=1;i++)bolt(0,1.429,z+.255*i,.97,.126,[0xd4bb85,0x425461,cloth][i+1])
    for(const s of sides)bolt(0,1.647,z+s*.13,.895,.12,s>0?0xaa783d:0x853924)
    lash(z+.131,1.753,.02)
    return
  }
  if(bay==='timbers'){
    chest(0,y,z,.97,.49,.91)
    for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
      const a=z+.158*(i-2+j*.5),h=1.379+j*.113
      plank(b,(j+i)%2?0xb0824b:oak,[-.544,h,a],[.539,h,a],.142,.106,.22)
    }
    lash(z,1.662)
    return
  }
  if(bay==='stores'){
    chest(0,y,z,1.04,.585,.879,0x715239)
    for(let i=-1;i<=1;i++){
      const a=z+i*.209
      plank(b,iron,[-.47,1.442,a],[.455,1.442,a],.079,.031,metal)
      for(const end of sides)oval(b,0x826545,end*.365,1.459,a,.021,.011,.021,metal,0,6)
    }
    lash(z+.21,1.469)
    return
  }
  if(bay==='unloading'){
    chest(.23,y,z-.124,.494,.421,.501)
    for(const s of sides)bolt(.23,1.324,z-.115+s*.084,.45,.076,cloth)
    bolt(.23,1.452,z-.115,.45,.076,0xceab68)
    return
  }
  if(bay==='pitchers'||bay==='pair'){
    const pair=bay==='pair'
    chest(0,y,z,.992,.385,.82,0x966438)
    oval(b,0xbd9854,0,1.274,z,.524,.119,.445,.29,0,lite?8:16)
    straw(0,1.336,z,.49,.425)
    // Lay broken lengths along the pad. The longer stems slide under
    // the pots and over the rim, disguising the smooth packing core.
    if(!lite)for(let i=0;i<112;i++){
      const radius=sqrt((i+.5)/112),angle=2.4*i
      const u=.51*radius*sin(angle),v=.44*radius*cos(angle)
      const path=[-1,0,1].map(k=>{
        const x=u+.087*k*sin(5.618*i),d=v+.073*k*cos(5.618*i)
        const h=sqrt(Math.max(0,1-(x/.535)**2-(d/.453)**2))
        return [x,1.278+h*.122+.009*sin(i+k),z+d,k===0?1:.29]
      })
      cord(b,[0xbd9149,0xe0bd71,0x93672f][i%3],path,.008,.005,.22,3)
    }
    for(const s of sides){
      const a=.235*s
      const colour=pair?0xa45b31:s>0?0x897541:0x95522d
      crock(a,1.218,z+(pair?0:.122*s),.167,pair?.431:s>0?.532:.402,colour,pair||s>0)
      straw(a,1.371,z,.202,.261)
    }
    return
  }
  if(bay==='harvest'){
    for(const s of sides){
      chest(s*.273,y,z,.524,.405,.831)
      filled(s*.273,1.235,z,.245,.391,.247,s>0?'onions':'leeks',false,s>0)
    }
    return
  }
  if(bay==='passage'){
    chest(0,y,z,.98,.452,.814,0x75533c)
    filled(0,1.28,z,.515,.384,.207,'bread',false,true)
    // A coil of hawser hangs clear of the tyre and leaves the deck free.
    for(const s of sides){
      const a=z+.28
      for(let k=0;k<(lite?2:5);k++){
        const path=Array.from({length:15},(_,j)=>[s*(.667+k*.013),1.173+.161*sin(tau*j/14),a+.12*cos(tau*j/14)])
        cord(b,rope,path,.012,.012,.23,4)
      }
      cord(b,dark,[[s*.606,1.315,a],[s*.606,1.405,a],[s*.736,1.389,a],[s*.739,1.298,a],[s*.692,1.291,a]],.014,.019,.13)
    }
    return
  }
  if(bay==='catch'){
    chest(0,y,z,.946,.482,.836)
    filled(0,1.309,z,.497,.394,.223,'fish',false,true)
    // A low row of net floats hangs from the wicker.
    for(const s of sides)for(let i=-2;i<=2;i++){
      const a=i*.128,x=s*.489*sqrt(1-(a/.394)**2)
      cord(b,dark,[[x,1.544,z+a],[x*1.07,1.436,z+a]],.006,.006,.23,4)
      oval(b,0xa8784b,x*1.07,1.434,z+a,.029,.041,.028,.26,0,6)
    }
  }
}

// A small quantity of travelling baggage on one bench leaves the
// opposite end free. It is visible through the openings on both sides.
export function baggage(m,b,party,front,rear,cloth){
  const {bolt,filled,chest}=wares(m,b)
  const z=party[5]==='swept'?front-.351:rear+.351,y=1.229
  const load=party[7]
  if(load==='trunk'){
    chest(0,y,z,.943,.307,.384,0x874d2b)
    bolt(0,y+.379,z,.844,.073,cloth)
  }else if(load==='bread'||load==='basket'){
    filled(0,y,z,.375,.205,.201,load==='bread'?load:'apples',false,true)
    for(const s of sides)m.oval(b,cloth,s*.451,y+.066,z,.122,.081,.183,.31,.12,m.lite?6:10)
  }else{
    for(const s of sides)bolt(0,y+.094,z+.097*s,.876,.094,s>0?0xdccda5:party[3])
    bolt(0,y+.249,z,.85,.086,load==='linen'?0xe3d2ad:cloth,party[3])
  }
}

// Gather the folds of the rear curtain into a pair of braided ties.
// The lower edge drops towards the bench behind the side boards.
export function curtains(m,b,party,front,rear,arch){
  const {grid,vertex,cord,lite}=m
  const wide=party[5]==='swept',short=party[5]==='short'
  const edge=party[3],fabric=party[2]
  for(const s of sides){
    for(const end of sides){
      if(!wide&&end>0)continue
      const p=end>0?front:rear
      const span=short?.229:end>0?.316:wide?.224:.603
      function fold(t,u){
        const tuck=sin(PI*t)
        const width=span*(1-.69*tuck*tuck-.39*t)
        const crease=cos(tau*(3*u+.122*t))
        // Tuck the upper edge behind the valance before the cloth flares.
        const flare=Math.min(1,Math.max(0,(t-.35)*5))
        const z=p-end*(width*u+.07*tuck+.006*crease)
        const y=1.801-.452*t+.019*sin(PI*u)+arch(z)*(1-t)
        return [s*(.634+.052*flare+.016*crease+.013*u),y,z]
      }
      for(const outer of [true,false])grid(lite?4:6,lite?6:12,(i,t,u)=>{
        const [x,y,z]=fold(t,u)
        vertex(x-(outer?0:.004*s),y,z,fabric,(outer?.84:.54)+.148*cos(tau*(3*u+.122*t)),.24,u,t,b)
      },(s===end)===outer,false)
      const join=Array.from({length:9},(_,j)=>{
        const [x,y,z]=fold(.575,j/8)
        return [x+.012*s,y,z]
      })
      cord(b,edge,join,.009,.012,.17,4)
      const [x,y,z]=join[4]
      cord(b,edge,[[x,y,z],[x+.011*s,y-.048,z+.016],[x+.01*s,y-.099,z+.018,1.8]],.011,.012,.18,5)
    }
  }
}
