import {tau,sides} from './trade-workshop.js'

const {sin,cos,abs,sqrt}=Math
// Design references for colour and shape only. No identification of a
// historical species, season or haul is implied by the different catches.
// Back, shoulder, lateral stripe, flank, belly, fins, width and tail notch.
const types={
  barred:[0x173340,0x227575,0x8bbdb0,0xbcc6cb,0xeee8d9,0x364e5a,1,.069],
  silver:[0x29435d,0x567a98,0xb8c6ce,0xdcd8c3,0xf4f0e4,0x657279,.8,.077],
  gold:[0x412e24,0x80452c,0xd99c48,0xdba469,0xf1dfba,0x934832,1,.022],
  olive:[0x1e3125,0x45624e,0x859957,0xb9b684,0xf3e4cc,0x5d6138,.92,.041]
}

// Signed lengths in cm. Two lots for the carriers, the smaller broth fish
// at Criccieth, the last of the day's display at Laugharne, a full stand
// at Tenby. A cloth tied about a single larger fish denotes a reserved lot.
const orders={
  cilgerran:['olive',[32,-33,36,-31],'gold',[37,41,38],1],
  criccieth:['silver',[-28,33,-27,-31],'barred',[36,-41,32,39],0],
  flint:['olive',[39,-33,44,-34],'barred',[-42,38,-33],-1],
  harlech:['barred',[42,38,-36],'silver',[-31,29,32,-27],-1],
  kenfig:['silver',[26,33,29,32,30],'barred',[-37,-41,38],1],
  laugharne:['silver',[27,-33],'barred',[-32],0],
  rhuddlan:['gold',[-43,-39,44],'olive',[27,24,29,31,25],0],
  skenfrith:['olive',[-31,38,-34,37],'gold',[36,-42,39],0],
  tenby:['barred',[42,-38,37,-39,44],'silver',[-28,31,27,-33,29],0]
}

const deck=z=>1.0191-(z-.051)*.16/.524

export function fishLots(site){
  const [left,a,right,b,tied]=orders[site]||orders.tenby
  const river=right==='gold'||right==='olive'
  const tray=[{x:.15,z:.318,length:.477,bend:.018,skew:.016,type:river?'gold':'barred'}]
  for(const s of sides){
    const run=s<0?a:b
    const inner=s<0?.081:.231,step=(.932-inner)/run.length
    for(let j=0;j<run.length;j++){
      const wave=sin(2.3*j+run[j])
      const length=abs(run[j])*.01
      const wrap=tied===s&&j===run.length-1
      const offset=(.47-length)*.42
      tray.push({
        x:s*(inner+(j+.5)*step+.007*wave),z:.317+offset*cos(2*j+run[j]),
        length,reverse:run[j]<0,type:s<0?left:right,
        skew:wave*Math.min(.097,step-.129),bend:.023*cos(run[j]*2+j),
        wrap
      })
    }
  }
  // Cloth beneath one lot, as distinct from a tied fish.
  const liner={criccieth:-1,cilgerran:-1,harlech:1,rhuddlan:-1,kenfig:-1}[site]
  if(liner)for(const f of tray)if(Math.sign(f.x)===liner)f.lined=true
  const weigh=['flint','skenfrith'].includes(site)
  // The smaller catches can hang closer together, leaving more of the
  // seller's net in view. Keep the left side free for a working balance.
  const line=weigh?[[.788,1.664,.389,right],[.95,1.724,.313,left]]:
    site==='laugharne'?[[-.79,1.654,.294,left]]:
    site==='harlech'?[[-.771,1.663,.394,left],[.792,1.62,.272,right],[.945,1.70,.296,right]]:
    site==='tenby'?[[-.923,1.68,.415,left],[-.743,1.62,.362,left],[.74,1.636,.309,right],[.911,1.691,.276,right]]:
    site==='cilgerran'?[[-.79,1.67,.344,left],[.787,1.631,.377,right]]:
    [[-.934,1.706,.32,left],[-.749,1.626,.354,left],[.921,1.691,.421,right]]
  const hanging=line.map(([x,y,length,type],i)=>({
    x,y,z:x<0?.186:.092,length,type,hanging:true,reverse:i%2===1,bend:i%2?.013:-.009,skew:.004
  }))
  return {tray,hanging,weigh,river,liner}
}

// The bare slats receive soft contact marks in the existing furniture
// shadow batch. The lined tray shades the cloth itself.
export function fishContacts(site,stamp){
  for(const f of fishLots(site).tray){
    if(f.lined)continue
    const z=f.z+(f.reverse?1:-1)*.092*f.length
    stamp(f.x+f.bend*.85,z,.237*f.length,.427*f.length,.73,deck)
  }
}

// Gather the loose ends against the rim. Darken the linen where it is
// damp under a belly. The same slope and lift locate the stock above it.
const lift=.0036
export function trayCloth({linen,lite},sign,fish){
  const tone=sign===1?0x546472:0x96553c
  const n=lite?16:40
  linen.grid(n,lite?6:16,(a,b,j)=>{
    const x=sign*(.083+.85*a)+.004*cos(b*22)
    const z=.078+.482*b+.006*sin(18*a+b)
    let shade=.87+.061*cos(j*7+b*6)
    for(const f of fish){
      if(!f.lined)continue
      const u=.5+(f.reverse?-1:1)*(z-f.z)/f.length
      if(u<0||u>1)continue
      const centre=f.x+f.skew*(u-.5)+f.bend*sin(Math.PI*u)
      const dist=(x-centre)/f.length
      shade*=1-.84*Math.max(0,1-12*dist**2-3*(u-.36)**2)
    }
    const edge=(2*a-1)**10+(2*b-1)**10
    const fold=.0011*sin(j*6+6*b)+.008*edge*(.8+.55*sin(49*a+b*17))
    const hem=Math.min(j,n-j)
    linen.vertex([x,deck(z)+lift+fold,z],hem===1||!lite&&hem===3?tone:0xc1ad86,
      shade+.05*edge,a*4,b*2)
  })
}

// Body sections run from the jaw to the caudal peduncle. Bend the spine
// first, then fit the fins, spots, bars, gill and eye to that same skin.
// On the boards a varying centre height keeps the fish in contact.
export function catchFish(w,spec){
  const {x,z,y,length:L,reverse,type,bend,skew,hanging,wrap}=spec
  const {stock,linen,lite}=w
  const [back,shoulder,stripe,flank,belly,fin,width,notch]=types[type]
  const direction=reverse?-1:1
  const phase=x*213+L*37
  const radii=[.021,.071,.102,.121,.125,.119,.109,.097,.084,.065,.043,.031,.027]
  const radius=u=>{
    const t=Math.max(0,Math.min(11.999,u*12/.827)),i=Math.floor(t)
    return width*(radii[i]+(t-i)*(radii[i+1]-radii[i]))
  }
  const base=Z=>y??(deck(Z)+(spec.lined?lift:0))
  const p=(u,d=0,h=0)=>{
    const side=bend*sin(Math.PI*u)+skew*(u-.5)
    const X=x+side+d*L*direction
    if(hanging)return [X,y-u*L,z+h*L+.013*sin(4*u)*cos(phase)]
    const Z=z+direction*L*(u-.5)
    return [X,base(Z)+L*(h+radius(u)*.674)+.0009,Z]
  }
  const skin=(u,d,rise=0)=>p(u,d*radius(u),radius(u)*.674*sqrt(1-d*d)+rise)
  const n=lite?8:16
  stock.grid(n,lite?8:12,(a,t,j,i)=>{
    const u=t*.827,r=radius(u),d=sin(a*tau)
    const tint=d<-.82?back:d<-.40?shoulder:d<-.05?stripe:d<.54?flank:belly
    stock.vertex(p(u,r*d,r*.674*cos(tau*a)),tint,
      (.935+.086*sin(j*13+i*33+phase))*(i===0?.52:1))
  },true)
  // Tucked jaw under the lip, and a short gill loop for the stringer.
  stock.grid(n,1,(a,t)=>stock.vertex(p(.002-t*.003,
    .0215*width*t*sin(a*tau),.0146*width*t*cos(a*tau)),0x603d32),true)
  if(hanging){
    const cord=0xc6a977
    const tie=[x,y+.026,z]
    const loop=t=>skin(.21-.056*t,.46+.37*t,.008)
    w.rod(tie,loop(1),.0029,cord)
    w.cord(4,t=>loop(t),.0029,cord)
    w.rod(loop(0),p(.167,.046),.0029,cord)
    w.oval(...tie,.006,.01,.006,cord,lite?4:7)
  }
  // Forked fins with two contrasting outside rays and a scalloped web.
  for(const s of sides){
    stock.grid(lite?2:7,2,(a,t,j,i)=>{
      const tip=1-notch*(1-a**1.5)
      const d=s*(.023*(1-t)*a+t*(.126*a+.007*sin(Math.PI*a)))
      stock.vertex(p(.796+t*(tip-.796),d,t*.015*sin(t*4+(s+2)*a)),fin,
        (j%2?.71:1.18)*(i===2?1.24:1))
    })
    const u=s<0?.349:.536
    stock.grid(lite?2:6,1,(a,t,j)=>{
      const q=u+.171*a+t*.043*(1-a)
      const tip=.065*(1-a)**.71*(.53+.76*sin(Math.PI*sqrt(a)))
      stock.vertex(p(q,s*(radius(q)*(.88+.12*t)+t*tip),-.014*t),fin,
        (.79+.39*t)*(j%2?.76:1))
    })
  }
  // Wrapped linen alongside the spine. Each knot is on the upper face.
  if(wrap){
    const band=(t,a,h=0)=>{
      const u=.307+t*.334+.011*sin(4*a)
      const r=radius(u)+(cos(a)<0?.001:.006)+h
      return p(u,r*sin(a),r*(cos(a)<0?.61:.716)*cos(a))
    }
    linen.grid(lite?8:16,lite?4:8,(a,t,j,i)=>{
      linen.vertex(band(t,a*tau),i%4===1?0x8a5641:0xd0be97,.94+.083*sin(j*3+t*16))
    },true)
    for(const t of [.22,.73]){
      w.cord(lite?5:11,a=>band(t,Math.PI*(a-.5),.005),.0038,0x82512e)
    }
    w.cord(4,t=>band(.22+.51*t,0,.005),.0037,0x8e6136)
    if(!lite){
      w.oval(...band(.22,0,.009),.007,.006,.008,0x8e6136,6)
      for(const s of sides)w.cord(4,t=>band(.22-.2*t,.61*t*s,.005+.029*sin(t*3.1)),.003,0x8e6136)
    }
  }
  // The iris and jaw seam follow both cheeks of each hanging fish.
  let face=1
  const mark=(u,d,rise)=>{
    const q=skin(u,d,rise)
    if(face<0)q[2]=2*p(u)[2]-q[2]
    return q
  }
  const eye=(u,d,r,tint,h)=>{
    stock.grid(lite?5:10,1,(a,v)=>{
      stock.vertex(mark(u+r*cos(a*tau)*v,d+r*11*sin(a*tau)*v,h),tint)
    },true)
  }
  const seam=(tint,n,point)=>stock.grid(1,n,(a,t)=>stock.vertex(point(t,a),tint))
  for(face of hanging?sides:[1]){
    eye(.115,-.254,.024,0x513e2f,.004)
    eye(.115,-.254,.019,0xd4a661,.007)
    eye(.113,-.246,.014,0x13171a,.009)
    if(!lite)eye(.107,-.30,.005,0xfff9e8,.011)
    seam(0x442a28,lite?1:4,(t,a)=>mark(.093*t,.21+.075*t+.098*a,.003))
    seam(0x593d34,lite?3:8,(t,a)=>mark(.168+.034*t+.033*sin(Math.PI*t)+.008*a,t*1.43-.64,.004))
    if(!lite)seam(0xbda773,7,(t,a)=>mark(.164+.034*t+.033*sin(Math.PI*t)+.005*a,t*1.36-.60,.004))
  }
  if(lite){
    for(let j=0;j<6;j++){
      const u=.28+j*.061
      if(type==='barred')seam(back,2,(t,b)=>skin(u+.022*t+.018*b,-.87+.63*t,.004))
      else{
        const d=-.24+.14*cos(j*2+phase),r=.012
        stock.face(skin(u-r,d,.004),skin(u,d-.11,.004),skin(u+r,d,.004),skin(u,d+.11,.004),back)
      }
    }
  }else{
    seam(0xeee1b6,9,(t,a)=>skin(.241+.53*t,.09+.099*sin(t*4)+.041*a,.003))
    stock.grid(4,3,(a,t,j)=>{
      const u=.232+t*(.164-.056*a)
      const d=.32+(a-.5)*(.21+.147*sin(Math.PI*t))+.335*t
      stock.vertex(skin(u,d,.003+.017*t),fin,(j%2?.91:1.24)*(.68+t*.62))
    })
    // Short broken runs of reflected light along the silvery flank.
    // Staggered scales stop before the tail and the folded pectoral fin.
    for(let j=0;j<22;j++){
      const u=.353+.023*(j%11)+.012*sin(phase+3*j)
      const d=.31+.16*Math.floor(j/11)+.066*sin(phase+8*j)
      const r=.007+.0036*sin(j*5+phase)
      stock.face(skin(u-r,d,.002),skin(u,d-.039,.002),
        skin(u+r,d,.002),skin(u,d+.055,.002),belly,.79+.19*cos(13*j+phase))
    }
    if(type==='barred'){
      for(let j=0;j<11;j++){
        const u=.256+.041*j
        seam(0x193742,4,(t,a)=>skin(u+.026*t+.011*sin(t*5+phase+j)+a*.014,-.914+t*(.69+.104*sin(j*11)),.003))
      }
    }else{
      const spotted=type!=='silver'
      for(let i=0;i<(spotted?19:9);i++){
        const u=.268+.398*((i*.647+phase+500)%1)
        const d=spotted?-.225+.47*sin(i*24+phase):-.23+.086*sin(i*17)
        const r=.006+.005*cos(i*2+phase)**2
        const tint=spotted&&i%3===0?0x983e2a:0x283535
        stock.face(skin(u-r,d,.003),skin(u,d-.092,.003),skin(u+r,d,.003),skin(u,d+.092,.003),tint)
      }
    }
  }
}
