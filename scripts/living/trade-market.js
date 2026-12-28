import {sides,tau} from './trade-workshop.js'
import {cabbage} from './trade-garden.js'

const {sin,cos}=Math
const wheat=0xe3b665,linenWhite=0xe6d5ab,iron=0x443e35
const dyes={
  produce:[0x954231,0x967238,0x4c6651],
  fish:[0x44616a,0x46586a,0x48736a],
  bread:[0xb0793c,0x80382f,0x8f5942],
  pottery:[0x4e7566,0x97492b,0x506179],
  cloth:[0x763040,0x445980,0x7a4054]
}

// Portable trestles and ridge. A sagging wale between the ties and a
// second cut for the valance give each bay a weight and a free edge.
function booth(w,colour){
  const {kind,beam,rod,cord,rand,linen,lite,phase,dynamic}=w
  const variant=Math.floor(phase/tau*3)
  const dye=colour??dyes[kind][variant]
  const lining=kind==='bread'?0xe6c995:kind==='fish'?0xb7c7bf:linenWhite
  const arch=rand(.038,.063)
  for(const s of sides){
    const x=s*1.123
    for(const z of [-.77,.71]){
      beam([x,-.13,z],[x,2.13,z],.086,.081)
      beam([x,1.7,z],[x-s*.346,2.034,z],.053,.053)
      if(!lite){
        rod([x,1.692,z-.055],[x,1.692,z+.055],.014,iron)
        for(let i=0;i<4;i++)rod([x,1.952+i*.019,z],[x,1.97+i*.019,z],.067,0x99754a,.067,8)
      }
    }
    beam([x,2.05,-.81],[x,2.05,.75],.09,.086)
    beam([x,2.061,-.83],[x,2.4,-.09],.074,.081)
    beam([x,2.4,-.09],[x,2.066,.82],.074,.081)
    beam([x,-.06,-.20],[x,.78,.586],.085,.085)
    beam([x,-.06,.596],[x,.78,-.085],.085,.085)
    rod([x-.055,.36,.204],[x+.058,.36,.204],.027,iron)
  }
  for(const z of [-.77,.71])beam([-1.202,2.036,z],[1.202,2.036,z],.092,.09)
  beam([-1.242,2.373,-.09],[1.242,2.373,-.09],.071,.068)
  beam([-1.18,.3,.204],[1.18,.3,.204],.094,.062,.73)
  for(const z of [-.01,.565])beam([-1.196,.742,z],[1.196,.742,z],.069,.082,.81)
  for(let i=0;i<5;i++){
    const z=.016+i*.144
    beam([-1.194,.801,z],[1.194+rand(-.009,.01),.801,z],.141,.058)
  }
  const strips={bread:7,fish:5,produce:9,cloth:11,pottery:5}[kind]+2*(variant===1)
  for(let bay=0;bay<strips;bay++){
    const outer=bay===0||bay===strips-1
    const tint=kind==='pottery'?outer?dye:lining:
      kind==='bread'?outer?0xa4642f:bay%2?lining:dye:
      kind==='fish'?outer?dye:0x718684:bay%2?lining:dye
    for(const wall of [false,true]){
      linen.grid(lite?3:8,wall?5:(lite?6:14),(u,v,j,i)=>{
        const x=2.56*(bay+u)/strips-1.28
        const t=wall?1:2*v-1
        const seam=.012*sin(Math.PI*u)
        const drop=kind==='fish'?.113:kind==='cloth'?.094+.154*(1-Math.abs(u*2-1)):
          kind==='pottery'?.133+.079*sin(Math.PI*u):.158+.057*sin(Math.PI*u)
        const end=wall?v*drop:0
        const hem=wall&&(i===4||kind==='pottery'&&i===2)
        const z=-.09+t*(t<0?.816:.968)+end*(.125*sin(x*10+phase)+.085*sin(x*18))
        const wave=.006*sin(x*27+phase+z*4)+.003*sin(x*61-z*6)
        const y=2.516-.348*Math.abs(t)-arch*(1-(x/1.16)**2)-.024*sin(Math.PI*Math.abs(t))-seam+wave-end
        const k=.81+.135*cos(tau*u)+.091*sin(42*x-z*3)
        linen.vertex([x,y,z],hem?kind==='pottery'?dye:wheat:tint,k,x*3.3,(z+end)*3.3)
      })
    }
    if(!lite){
      // Short ties and a seam at each cut. The rear corners lace to the
      // lintel, below the fabric, rather than ending in a floating sheet.
      const x=2.56*bay/strips-1.28
      const p=t=>{
        const z=-.09+t*.968
        return [x,2.519-.348*t-arch*(1-(x/1.16)**2)-.024*sin(Math.PI*t)
          +.006*sin(x*27+phase+z*4)+.003*sin(x*61-z*6),z]
      }
      cord(8,p,.004,0xa6895f)
    }
  }
  for(const s of sides){
    rod([s*1.207,2.16,-.89],[s*1.144,2.006,-.763],.009,0xc39b65)
    rod([s*1.207,2.16,.847],[s*1.145,2.006,.708],.009,0xc39b65)
  }
  const topEnd=linen.positions.length/3
  if(kind==='cloth'||kind==='pottery'||variant===0&&kind!=='fish'){
    // Side screen gathered to the post with a twisted cord. The free
    // folds follow the tie, then flare out again below the knot.
    const s=kind==='pottery'?1:-1,x=s*1.174
    for(let j=0;j<2;j++){
      const sign=j?1:-1
      linen.grid(lite?9:28,lite?6:17,(u,v)=>{
        const fold=sin(tau*(4.8*u+.27*v))
        const gather=Math.min(1,Math.abs(v-.639)*1.54)
        const z=sign*(.646-(.624*u+.065)*gather-.07*u)
        const y=2.063-v*(1.52-.112*u+.041*fold)
        const dx=.042*gather*fold+.015*sin(37*u)
        linen.vertex([x+s*dx,y,z],u<.07||v>.917?wheat:kind==='cloth'?dye:lining,
          .688+.226*fold+.09*cos(19*u),u*2.3,v*4.42)
      })
      for(let i=0;i<3;i++)cord(lite?6:12,t=>[x+.055*cos(tau*t),1.104+.015*i,.59*sign+.096*sin(tau*t)],.011,wheat)
      rod([x,1.137,.574*sign],[x+s*.043,.892,.526*sign],.008,wheat)
      rod([x+s*.043,.916,.526*sign],[x+s*.046,.818,.511*sign],.012,wheat,.034)
    }
  }
  // A single clamped flutter is shared by both sides of every cut.
  return ()=>{
    if(lite)return
    const p=linen.mesh.geometry.attributes.position
    const original=p.array.slice(0,topEnd*3)
    const free=[]
    for(let i=0;i<topEnd;i++)if(original[3*i+2]>.74)free.push(i)
    p.setUsage(dynamic)
    return seconds=>{
      const gust=.55+.45*sin(1.4*seconds+phase)
      for(const i of free){
        const x=original[3*i],y=original[3*i+1],z=original[3*i+2]
        const d=z-.74
        const sway=gust*sin(2.92*seconds+4.2*x+phase)
        p.setZ(i,z+d*Math.max(0,2.15-y)*1.21*sway)
        p.setY(i,y+d*.061*sway)
      }
      p.clearUpdateRanges()
      p.addUpdateRange(0,topEnd*3)
      p.needsUpdate=true
    }
  }
}

function basket({turn,hoop,rod,lite,rand},x,y,z,r){
  turn(x,y,z,[[0,.72*r,0x785739],[.126,r,0xab8450],[.134,r,0xb89559],[.13,r-.014,0x926436],
    [.03,.67*r,0x5c3823],[.023,0,0x533119]],0xac8250,16,.77)
  const n=lite?12:26
  for(let i=0;i<n;i++){
    const u=tau*i/n
    const p=t=>[x+t*r*cos(u),y+(t-.72)*.47,z+t*r*.77*sin(u)]
    rod(p(.72),p(1),lite?.009:.007,rand()>.5?0xb18a51:0x865531,.008,4)
  }
  for(let i=lite?5:0;i<6;i++){
    const t=r*(.77+.049*i)
    hoop(x,y+.018+.022*i,z,t,t*.77,i===5?.013:.006,i%2?0xc29a60:0xa07243,16)
  }
}

function harvest(w){
  const {oval,rod,rand,lite,turn,cord}=w
  for(const x of [-.74,0,.74])basket(w,x,.83,.31,.321)
  for(const x of [-.74,0]){
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){
      const dx=(col-2)*.104+rand(-.009,.009),dz=(row-1.5)*.103
      if(Math.abs(dx)>.19&&Math.abs(dz)>.14)continue
      const r=rand(.049,.064)
      const y=.931+.105*(1-(dx*dx+dz*dz)/.067)
      const a=x+dx,z=.31+dz
      if(x){
        oval(a,y,z,r,r,r,rand()<.25?0xbc7837:rand()<.55?0xa62318:0xc44722,lite?5:8)
        if(!lite)rod([a,y+.042,z],[a+.012,y+.072,z+.002],.004,0x60472c)
      }else{
        turn(a,y,z,[[-r*.97,.004],[-r*.52,.89*r],[0,r],[.56*r,r*.86,0xac8a78],
          [r,.38*r,0x844237],[1.6*r,.008,0x7d8945]],0xe8cc98,lite?5:8)
      }
    }
  }
  for(const [x,z,y] of [[.576,.24,.9],[.835,.235,.9],[.70,.391,.912],[.737,.311,1.04]]){
    cabbage(w,x,y,z,.14)
  }
  for(const x of [.958]){
    cord(5,t=>[x+.021*sin(t*5),2.028-t*.758,.697],.009,0x947240)
    for(let i=0;i<10;i++){
      const a=i*2.4
      oval(x+.046*cos(a),1.772-.055*i,.697+.047*sin(a),.054,.064,.057,
        x<0?0xc08c4d:0xe2d3b3,lite?5:7)
    }
  }
  // A suspended beam balance, with three separate cords to each pan.
  const x=-.733,z=.624,brass=0xc09348
  rod([x,2.043,z+.071],[x,1.689,z],.01,0x9d773e)
  rod([x-.232,1.676,z],[x+.232,1.731,z],.012,brass)
  oval(x,1.703,z,.029,.034,.028,brass)
  for(const s of sides){
    const a=x+s*.225,h=1.346+.027*s
    for(let j=0;j<3;j++)rod([a,h+.356,z],[a+.126*cos(tau*j/3),h+.027,z+.126*sin(tau*j/3)],.004,0xac8d55)
    turn(a,h,z,[[0,0],[.009,.074],[.03,.133],[.036,.126],[.017,.068],[.009,0]],brass,12)
    if(s<0)oval(a,h+.069,z,.067,.057,.067,0xb73422)
    else turn(a,h+.01,z,[[0,.048],[.017,.044],[.036,.023],[.058,.018],[.058,0]],iron,8)
  }
}

function loaves(w){
  const {rod,turn,rand,lite,linen}=w
  linen.face([-1,.832,.04],[1,.832,.04],[1,.832,.676],[-1,.832,.676],linenWhite)
  linen.grid(lite?8:45,6,(u,v)=>{
    const x=2*u-1
    linen.vertex([x,.832-v*(.374+.023*sin(8*x)),.676+v*(.024*sin(23*x)+.015*cos(34*x))],
      v>.7&&v<1?0x9c4d36:linenWhite,.89+.106*cos(24*x),x*3,v*1.4)
  })
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){
    const x=(i-2.5)*.324,z=.18+.3*row
    const r=rand(.134,.154)
    const crust=rand()>.46?0x965022:0xb36527
    turn(x,.837,z,[[0,.113,0x713b18],[.034,r,0x89461f],[.082,r*.947],
      [.136,.108,crust],[.155,.059,0xd5964b],[.158,0,0xd89752]],
    0xbc692b,lite?7:14,.94)
    for(const d of sides){
      const s=k=>[x+d*.037+k*.036,.995-.026*k*k,z+.081*k]
      rod(s(-1),s(0),.011,0xf4d99d,.014,4)
      rod(s(0),s(1),.014,0xe2ba72,.009,4)
    }
    if(!lite)for(let k=0;k<15;k++){
      const a=rand(0,tau),d=rand(.029,.107)
      const p=[x+cos(a)*d,.997-2.32*d*d,z+sin(a)*d]
      rod(p,[p[0]+.008,p[1]+.002,p[2]+.005],.0028,0xf2c976,.002,3)
    }
  }
  basket(w,-.73,.01,.362,.339)
  for(let i=0;i<6;i++)w.oval(-.73+.192*cos(i),.15,.362+.116*sin(i),.115,.091,.124,0xb26a2a)
  // Grain fans, tied at the sheaf. Keep the centre free for the baker.
  for(const x of [-.862,.862]){
    const z=-.673
    for(let i=0;i<(lite?8:23);i++){
      const dx=rand(-.142,.142),dz=rand(-.116,.116),h=rand(1.08,1.489)
      const a=[x+dx,.02,z+dz],b=[x+dx*.192,.615,z+dz*.192],c=[x+dx,h,z+dz]
      rod(a,b,.009,0xb6904a,.006,4)
      rod(b,c,.006,0xa67a35,.004,4)
      rod(c,[x+1.29*dx,h+.143,z+1.24*dz],.018,wheat,.003,5)
    }
    for(const h of [.56,.584,.633])w.hoop(x,h,z,.058,.061,.012,0x68462e,9)
  }
  w.beam([-.79,-.069,-.51],[-.96,1.515,-.46],.041,.043)
  w.beam([-.945,1.375,-.46],[-.989,1.842,-.446],.227,.024)
}

function fishmonger(w){
  const {stock,beam,rod,oval,rand,lite}=w
  const silver=0xc4c0ac,slate=0x485657
  function fish(x,y,z,len,hanging,reverse=false){
    // Upturned forked tail, contrasting belly, gill stripe, dark eye.
    const p=(u,v,h)=>hanging?[x+h*len,y-u*len,z+v*len]:[x+h*len,y+v*len,z+len*(reverse?.5-u:u-.5)]
    const radii=[.034,.083,.126,.14,.128,.102,.067,.032,.012]
    stock.grid(lite?6:10,8,(a,v,j,i)=>{
      const r=radii[i],d=cos(tau*a)
      const dorsal=sin(tau*a)
      stock.vertex(p(v*.817,d*r*.58,dorsal*r),
        i===2?0x906965:dorsal<-.39?slate:dorsal<.58?0x819895:silver,rand(.79,1.06))
    },true)
    for(const s of sides){
      stock.face(p(.767,0,.04*s),p(1,.01,.163*s),p(.914,0,.017*s),p(.801,0,-.017*s),slate)
      stock.face(p(.23,.022,.08*s),p(.4,.012,.195*s),p(.36,.035,.092*s),p(.25,.04,.055*s),slate)
      oval(...p(.131,.042*s,-.037),.014,.012,.012,0xd4ab62,5)
      oval(...p(.13,.056*s,-.037),.008,.007,.008,0x201d1b,5)
    }
    if(!lite)for(let i=0;i<6;i++){
      const u=.25+i*.06
      rod(p(u,.055,-.069),p(u+.016,.067,-.021),.002,slate,.001,3)
    }
  }
  for(const x of [-.51,.51]){
    for(const s of sides){
      beam([x+.459*s,.875,.04],[x+.459*s,.875,.591],.044,.096)
      beam([x-.475,.869,.32+s*.27],[x+.475,.869,.32+s*.27],.038,.078)
    }
    for(let j=0;j<6;j++)fish(x+(j-2.5)*.149,.864,.317,rand(.403,.52),false,j%3!==1)
  }
  for(const x of [-.94,-.752,.87]){
    const height=rand(1.787,1.941)
    rod([x,2.014,.693],[x,height-.034,.693],.006,0xd9c38a)
    fish(x,height,.69,rand(.415,.593),true)
  }
  // The float line and knotted net hang over the left rail. Each strand
  // follows the same sag, including the heavier dip near the centre.
  const n=lite?7:13
  const node=(u,v)=>[-1.16-.069*sin(Math.PI*v)*sin(Math.PI*u),
    2.029-.973*v-.251*sin(Math.PI*u),-.731+1.398*u]
  w.cord(n,u=>node(u,0),.011,0xc09d63)
  for(let j=0;j<n;j++){
    oval(...node((j+.5)/n,0),.034,.057,.044,0xca9551,6)
    for(let i=0;i<n;i++)for(const k of [0,1]){
      const a=node((j+k)/n,i/n),b=node((j+1-k)/n,(i+1)/n)
      const shift=p=>[p[0],p[1]+.011,p[2]]
      stock.face(a,b,shift(b),shift(a),i%3?0xa0855a:0x8b734a)
    }
  }
}

function draper({linen,beam,lite,rod,rand}){
  const palette=[0x843931,0x415d6c,0xbf8541,0x552933,0x50624d,linenWhite]
  for(let i=0;i<5;i++){
    const x=(i-2)*.401
    const length=rand(.42,.69)
    linen.grid(lite?6:15,16,(u,v,j,k)=>{
      const a=x+.39*(u-.5)
      const fall=Math.max(0,(v-.5)*2)
      const ripples=sin(6.25*u*2+fall*.7+i)
      const y=.847-length*fall+.009*ripples+.012*fall*cos(a*11)
      const z=.069+1.266*Math.min(.5,v)+fall*(.028*ripples+.022*cos(u*26))
      linen.vertex([a,y,z],k===14||k===12||u<.06||u>.94?wheat:palette[i],.88+.14*ripples,a*3,v*4)
    })
    for(let j=0;j<(i%2?2:1);j++){
      const y=.926+.155*j
      rod([x-.18,y,.23],[x+.182,y,.23],.079,palette[(6-i+j)%6],.079,lite?7:16,linen)
      for(const s of sides)rod([x+s*.18,y,.23],[x+s*.194,y,.23],.024,0x805933)
    }
  }
  beam([-.993,1.812,-.727],[.993,1.812,-.727],.043)
  for(let i=0;i<6;i++){
    linen.grid(lite?4:10,6,(u,v)=>{
      const x=(i-3+u)*.325
      linen.vertex([x,1.81-v*(1.27+.111*sin(i)),.036*cos(35*x+v)-.714],
        palette[i],.75+.144*sin(35*x+v),x*3,v*3)
    })
  }
}

function potter({turn,cord,rand,lite}){
  const glazes=[0x8a512b,0x5c6845,0xa6744c,0x754027,0x4d5f56]
  for(let i=0;i<7;i++){
    const x=(i-3)*.303,tint=glazes[i%5]
    const h=rand(.248,.373),r=rand(.11,.135)
    turn(x,.83,.177,[[0,r*.62],[h*.08,r*.72],[h*.37,r],[h*.594,r*.937],
      [h*.74,r*.55],[h*.88,r*.48],[h*.93,r*.57],[h,r*.56,0xc08a4d],
      [h,r*.415],[h*.927,r*.415,tint,.37],[h*.85,0,tint,.13]],tint,lite?7:17)
    cord(lite?5:10,t=>[x+r*(.441+.493*t+.615*sin(Math.PI*t)),.83+h*(.872-.43*t),.184],
      .013,tint)
    if(!lite)for(const t of [.557,.592])wreath(x,.83+h*t,.177,r*.95)
    const bowl=glazes[(i+2)%5]
    for(let j=0;j<(i%3)+1;j++){
      turn(x,.83+.041*j,.475,[[0,.074],[.033,.093],[.068,.12],[.085,.131,0xdac284],
        [.09,.121],[.066,.106],[.018,.06,bowl,.61],[.016,0,bowl,.45]],bowl,lite?8:16)
    }
  }
  function wreath(x,y,z,r){
    cord(19,t=>[x+r*cos(tau*t),y,z+r*sin(tau*t)],.003,0xc09a66)
  }
  for(const x of [-.68,-.193,.45]){
    const h=rand(.41,.623)
    turn(x,.0,.418,[[-.055,.115],[h*.22,.179],[h*.527,.215],[h*.752,.186],
      [h*.891,.107],[h,.13],[h,.105],[h*.86,.094,0x452b1e],[h*.78,0,0x23160c]],
    x>0?0x875032:0x815931,lite?9:17)
    if(!lite)for(const s of sides)cord(12,t=>
      [x+s*(.104+.073*t+.127*sin(t*Math.PI)),h*(.902-.278*t),.418],.017,0x875032)
  }
}

export function market(w,colour){
  const rig=booth(w,colour)
  const seller={produce:harvest,bread:loaves,fish:fishmonger,pottery:potter,cloth:draper}
  seller[w.kind](w)
  return rig
}
