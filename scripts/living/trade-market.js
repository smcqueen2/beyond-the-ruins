import {sides,tau,jug} from './trade-workshop.js'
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

// Keep the featured wares close to the seller's side of the counter.
// The pair use these local positions for both gaze and pointing.
export function marketSubject(site,kind){
  return {
    bread:[.16,site==='denbigh'?.969:.99,.16],cloth:[0,1.01,.23],fish:[.14,1.064,.15],
    pottery:[0,1.10,.18],produce:[.1,1.10,.18]
  }[kind]
}

// Portable trestles and ridge. A sagging wale between the ties and a
// second cut for the valance give each bay a weight and a free edge.
function boardRoof({kind,site}){
  return kind==='pottery'||kind==='bread'&&['dolwyddelan','harlech','white-castle'].includes(site)
}

function pitchedRail(w,x,z){
  const sloping=w.kind==='fish'||['coity','ogmore'].includes(w.site)
  const gradient=sloping?.301/1.48:0
  const p=t=>[x,2.036+(.71-t)*gradient,t]
  w.rod(p(-.77),p(.71),.017,0x785435)
  return p(z)
}

function booth(w,colour){
  const {kind,site,beam,rod,cord,rand,linen,lite,phase,dynamic}=w
  const variant=Math.floor(phase/tau*3)
  const dye=colour??dyes[kind][variant]
  const lining=kind==='bread'?0xe6c995:kind==='fish'?0xb7c7bf:linenWhite
  const arch=rand(.038,.063)
  // Keep four common feet on the ground. A board shelter for the potter
  // and the single sloping sail over fish have different roof lines.
  const boards=boardRoof(w)
  const slope=boards||kind==='fish'||kind==='produce'&&['coity','ogmore'].includes(site)
  const eave=slope?2.337:2.036
  for(const s of sides){
    const x=s*1.123
    for(const z of [-.77,.71]){
      const top=z<0?eave:2.036
      beam([x,-.13,z],[x,top+.09,z],.086,.081)
      beam([x,top-.336,z],[x-s*.346,top,z],.053,.053)
      if(!lite){
        rod([x,top-.344,z-.055],[x,top-.344,z+.055],.014,iron)
        for(let i=0;i<3;i++)rod([x,top-.073+i*.021,z],[x,top-.053+i*.021,z],.066,0x99754a,.066,7)
      }
    }
    beam([x,eave+.014,-.81],[x,2.05,.75],.09,.086)
    if(slope){
      beam([x,1.694,-.77],[x,2.292,-.23],.06)
    }else{
      beam([x,2.061,-.83],[x,2.4,-.09],.074,.081)
      beam([x,2.4,-.09],[x,2.066,.82],.074,.081)
    }
    beam([x,-.06,-.20],[x,.78,.586],.085,.085)
    beam([x,-.06,.596],[x,.78,-.085],.085,.085)
    rod([x-.055,.36,.204],[x+.058,.36,.204],.027,iron)
  }
  for(const [z,h] of [[-.77,eave],[.71,2.036]])beam([-1.202,h,z],[1.202,h,z],.092,.09)
  if(!slope)beam([-1.242,2.373,-.09],[1.242,2.373,-.09],.071,.068)
  if(boards){
    for(let j=-7;j<=7;j++){
      const x=j*.167
      beam([x,2.447,-.89],[x,2.096,.839+rand(-.023,.018)],.164,.047,rand(.63,.92))
    }
    beam([-1.262,2.066,.829],[1.262,2.066,.829],.042,.099,.66)
  }
  beam([-1.18,.3,.204],[1.18,.3,.204],.094,.062,.73)
  for(const z of [-.01,.565])beam([-1.196,.742,z],[1.196,.742,z],.069,.082,.81)
  for(let i=0;i<5;i++){
    const z=.016+i*.144
    beam([-1.194,.801,z],[1.194+rand(-.009,.01),.801,z],.141,.058)
  }
  const strips=boards?9:{bread:5,fish:5,produce:7,cloth:11}[kind]+2*(variant===1)
  const surface=(x,t,z)=>2.494-(slope?.35*(t+1)*.5:.348*Math.abs(t))
    -arch*(1-(x/1.16)**2)-.024*sin(Math.PI*Math.abs(t))
    +.006*sin(x*27+phase+z*4)+.003*sin(x*61-z*6)
  for(let bay=0;bay<strips;bay++){
    const outer=bay===0||bay===strips-1
    const tint=boards?outer?lining:dye:
      kind==='bread'?outer?0xa4642f:bay%2?lining:dye:
      kind==='fish'?outer?dye:lining:slope?bay===1||bay===strips-2?dye:linenWhite:bay%2?lining:dye
    for(const wall of boards?[true]:[false,true]){
      linen.grid(lite?3:6,wall?5:(lite?6:12),(u,v,j,i)=>{
        const x=2.56*(bay+u)/strips-1.28
        const t=wall?1:2*v-1
        const seam=.012*sin(Math.PI*u)
        const drop=boards?.095+(outer?.159:.032)*sin(Math.PI*u):
          kind==='fish'?.061+.039*sin(Math.PI*u):kind==='cloth'?.094+.154*(1-Math.abs(u*2-1)):
          kind==='bread'?.109+.141*sin(Math.PI*u):.136+.057*sin(Math.PI*u)
        const end=wall?v*drop:0
        const hem=wall&&(i===4||boards&&i===2)
        const z=(boards?.872:-.09+t*(t<0?.807:.934))+end*(.079*sin(x*10+phase)+.052*sin(x*18))
        const y=(boards?2.102:surface(x,t,z))-seam-end
        const k=.81+.135*cos(tau*u)+.091*sin(42*x-z*3)
        linen.vertex([x,y,z],hem?kind==='fish'?dye:wheat:tint,k,x*3.3,(z+end)*3.3)
      })
    }
    if(!lite&&!boards){
      // The rear corners lace to the lintel below the fabric.
      const x=2.56*bay/strips-1.28
      const p=t=>{
        const z=-.09+t*.934
        return [x,surface(x,t,z)+.003,z]
      }
      cord(8,p,.004,0xa6895f)
    }
  }
  if(!boards)for(const s of sides){
    rod([s*1.207,eave+.11,-.89],[s*1.144,eave-.03,-.763],.009,0xc39b65)
    rod([s*1.207,2.141,.837],[s*1.145,2.006,.708],.009,0xc39b65)
  }
  const topEnd=linen.positions.length/3
  if(kind==='cloth'||kind==='pottery'||variant===0&&kind!=='fish'){
    // Side screen gathered to the post with a twisted cord. The free
    // folds follow the tie, then flare out again below the knot.
    const s=kind==='pottery'?1:-1,x=s*1.174
    for(let j=0;j<2;j++){
      const sign=j?1:-1
      linen.grid(lite?8:19,lite?5:12,(u,v)=>{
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

// Hazels bent over a loaded basket, and crossed cords for a tied parcel.
function handle({cord,rod,lite},x,y,z,r,h){
  const point=t=>[x+r*cos(Math.PI*t),y+.11+h*sin(Math.PI*t),z+.041*cos(Math.PI*t)]
  cord(lite?8:16,point,.014,0x835337)
  rod(point(.395),point(.605),.02,0xc39a6d)
}

function parcel({linen,cord,lite},x,y,z,width,height,depth,tint){
  const point=(s,t)=>[x+width*s,y+height*(1-.112*s**4-.082*t**4),z+depth*t]
  linen.grid(lite?6:14,lite?3:7,(u,v)=>{
    const s=2*u-1,t=2*v-1,p=point(s,t)
    p[1]+=.005*sin(14*s+3*t)+.004*cos(t*17)
    linen.vertex(p,tint,.84+.167*cos(11*s),u*2,v)
  })
  for(const direction of sides){
    for(const across of [false,true]){
      linen.grid(lite?6:14,4,(u,v)=>{
        const t=u*2-1,p=across?point(direction,t):point(t,direction)
        p[1]=y+(p[1]-y)*v
        p[across?0:2]+=direction*(.016*sin(v*3.14)+.005*sin(t*18+v))
        linen.vertex(p,tint,.58+.36*v+.175*cos(18*t+v*5),u*2,v)
      })
    }
    const top=t=>{const p=point(direction*.58,t);p[1]+=.009;return p}
    const shade=0xbf9b65
    cord(lite?4:8,t=>top(t*2-1),.009,shade)
    for(const edge of sides){
      const p=top(edge)
      cord(3,t=>[p[0],y+(p[1]-y)*t,p[2]+edge*(.024*sin(Math.PI*t)+.006)],.009,shade)
    }
  }
  cord(2,t=>[x+width*.58*(2*t-1),y+height+.011,z],.009,0xbf9b65)
  cord(lite?8:18,t=>[x+.065*sin(tau*t),y+height+.024*sin(tau*t)**2+.013,
    z+.04*sin(2*tau*t)],.007,0xa98458)
}

function shelf(w,side,y){
  const {beam}=w
  const x=side*.776
  beam([x-.31,y-.027,-.637],[x+.31,y-.027,-.637],.274,.051,.76)
  beam([x-side*.28,y-.29,-.775],[x-side*.28,boardRoof(w)?2.337:2.052,-.775],.045)
  beam([x-.307,y+.127,-.785],[x+.307,y+.127,-.785],.027,.261,.69)
  for(const i of sides)beam([x+.268*i,y-.241,-.762],[x+.268*i,y-.041,-.532],.039)
  return x
}

function balance({rod,oval,turn,lite},fish=false){
  const x=-.733,z=.624,brass=0xc09348
  rod([x,2.043,z+.071],[x,1.689,z],.01,0x9d773e)
  rod([x-.232,1.676,z],[x+.232,1.731,z],.012,brass)
  oval(x,1.703,z,.029,.034,.028,brass)
  for(const s of sides){
    const a=x+s*.225,h=1.346+.027*s
    for(let j=0;j<3;j++)rod([a,h+.356,z],[a+.126*cos(tau*j/3),h+.027,z+.126*sin(tau*j/3)],.004,0xac8d55)
    turn(a,h,z,[[0,0],[.009,.074],[.03,.133],[.036,.126],[.017,.068],[.009,0]],brass,lite?7:12)
    if(s<0&&!fish)oval(a,h+.069,z,.067,.057,.067,0xb73422)
    else if(s>0)turn(a,h+.01,z,[[0,.048],[.017,.044],[.036,.023],[.058,.018],[.058,0]],iron,8)
  }
}

function harvest(w){
  const {oval,rod,rand,lite,turn,cord,site}=w
  const divided=site==='montgomery',meal=site==='chepstow'||site==='coity'
  const travelling=site==='ogmore'||site==='newcastle'||divided
  const scale=!meal&&site!=='ogmore'
  for(const x of [-.74,0,.74])basket(w,x,.83,.31,.321)
  if(travelling)handle(w,-.74,.83,.24,.293,scale?.278:.404)
  if(divided)handle(w,.74,.83,.26,.293,.278)
  for(const x of divided?[-.74,0,.74]:[-.74,0]){
    // Under the staggered display, pack a second layer into the wicker.
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const tint=x?(meal?0x96903c:0x972e21):0xbb8b5e
      oval(x+i*.123,.913,.31+j*.098,.082,.069,.074,tint,lite?4:6)
    }
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){
      const dx=(col-2)*.104+rand(-.009,.009),dz=(row-1.5)*.103
      if(Math.abs(dx)>.19&&Math.abs(dz)>.14)continue
      const r=rand(.049,.064)
      const y=.931+.105*(1-(dx*dx+dz*dz)/.067)
      const a=x+dx,z=.31+dz
      if(x){
        oval(a,y,z,r,r,r,meal?(rand()<.5?0xc7a343:0x9ba543):rand()<.25?0xbc7837:rand()<.55?0xa62318:0xc44722,lite?5:8)
        if(!lite)rod([a,y+.042,z],[a+.012,y+.072,z+.002],.004,0x60472c)
      }else{
        const onion=site==='coity'||site==='newcastle'
        const subject=row===0&&col===3
        turn(subject?.101:a,subject?1.007:y,subject?.18:z,[[-r*.97,.004],[-r*.52,.89*r],[0,r],[.56*r,r*.86,onion?0xc29246:0xac8a78],
          [r,.38*r,0x844237],[1.6*r,.008,0x7d8945],[1.607*r,0,0x7d8945]],onion?0xdcb165:0xe8cc98,lite?5:8)
      }
    }
  }
  if(!divided)for(const [x,z,y] of [[.576,.24,.9],[.835,.235,.9],[.70,.391,.912],[.737,.311,1.04]]){
    cabbage(w,x,y,z,.14)
  }
  for(const x of meal?[-.98,-.783]:[-.956]){
    const z=scale?-.45:.654
    const [,top]=pitchedRail(w,x,z)
    cord(5,t=>[x+.021*sin(t*5),top-t*(top-(x<-.8?1.225:1.389)),z],.009,0x947240)
    for(let i=0;i<(x<-.8?10:7);i++){
      const a=i*2.4
      oval(x+.046*cos(a),1.772-.055*i,z+.047*sin(a),.054,.064,.057,
        x>-.8||divided?0xc08c4d:0xe2d3b3,lite?5:7)
    }
  }
  if(scale)balance(w)
  if(travelling){
    parcel(w,-.651,w.ground(-.65,.45),.451,.316,.241,.217,site==='ogmore'?0x786246:0xa99569)
  }else{
    // Bundles of leeks awaiting the next delivery.
    const y=w.ground(-.611,.438)
    basket(w,-.611,y,.438,.326)
    for(let j=0;j<10;j++){
      const x=-.774+.082*(j%5),z=.39+.124*(j%2)
      const h=y+rand(.24,.372),a=x+(x+.611)*.416
      rod([x,y+.043,z],[a,h,z+.015],.038,linenWhite,.023)
      for(const s of sides)w.stock.face([a,h-.034,z+.016],[a+.021,h-.043,z+.035],
        [a+.081*s,h+.213,z+.049],[a+.127*s,h+.184,z+.028],s>0?0x567446:0x3f683c)
    }
  }
}

function loaves(w){
  const {rod,turn,rand,lite,linen,site}=w
  const parcelled=['denbigh','dinefwr','tenby','white-castle'].includes(site)
  const dark=site==='castell-y-bere'||site==='harlech'
  const edge=site==='tenby'?0x356166:dark?0x614333:0xa34f32
  linen.face([-1,.832,.04],[1,.832,.04],[1,.832,.676],[-1,.832,.676],linenWhite)
  linen.grid(lite?12:46,10,(u,v,j,i)=>{
    const x=2*u-1,drop=site==='newcastle'?.552:parcelled?.368:.263
    linen.vertex([x,.832-v*(drop+.023*sin(8*x)),.676+v*(.024*sin(23*x)+.015*cos(34*x))],
      i===7||i===9||u<.04||u>.96?edge:linenWhite,.89+.106*cos(24*x),x*3,v*1.4)
  })
  function loaf(x,y,z,r,long=false){
    const crust=dark?0x975028:rand()>.46?0xb76429:0xc17d3b
    turn(x,y,z,[[0,r*.76,0x713b18],[r*.26,r,0x9e4f1a],[r*.58,r*.965],
      [.887*r,r*.812,crust],[1.037*r,r*.413,0xd5964b],[1.071*r,0,0xd89752]],
      0xc36d24,lite?7:14,long?1.48:.93)
    for(const d of sides){
      const tilt=.293*sin(x*26+z*15)
      w.stock.grid(lite?4:9,2,(u,v)=>{
        const k=u*2-1,f=.56*k
        const g=.226*d+tilt*k+(v-.5)*(.192-.161*k*k)
        const h=Math.hypot(f,g)
        const curve=h<.413?1.071-.082*h:1.037-.375*(h-.413)
        w.stock.vertex([x+r*f,y+r*(curve+.018+.024*(1-k*k)*sin(v*Math.PI)),z+r*g*(long?1.48:.93)],
          v===.5?0xffdf99:0xe7b05f)
      })
    }
    if(!lite)for(let k=0;k<11;k++){
      const a=rand(0,tau),d=rand(.18,.676)
      const p=[x+cos(a)*d*r,y+r*(d<.413?1.071-.082*d:1.037-.375*(d-.413)),
        z+sin(a)*d*r*(long?1.48:.93)]
      rod(p,[p[0]+.008,p[1]+.002,p[2]+.005],.0028,0xf2c976,.002,3)
    }
  }
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){
    if(i<2&&parcelled)continue
    const x=(i-2.5)*.324,z=.171+.314*row
    const chosen=!row&&i===3
    const r=chosen?(site==='denbigh'?.124:.146):rand(.114,.146)
    loaf(x,.837,z,r)
    if(row&&i===1&&!parcelled||row&&i===4&&dark)loaf(x,.837+r*1.025,z,.087)
  }
  if(parcelled)parcel(w,-.67,.839,.308,.292,.215,.23,site==='tenby'?0x788992:0xbdaa82)
  const base=w.ground(-.73,.38)
  basket(w,-.73,base,.38,.339)
  handle(w,-.73,base,.39,.3,.297)
  for(let i=0;i<5;i++)loaf(-.73+.166*cos(1.257*i),base+.07,.38+.109*sin(1.257*i),.103)
  if(!parcelled||site==='tenby'){
    const x=shelf(w,-1,1.28)
    for(const d of [-1,0,1])loaf(x+.191*d,1.28,-.629,.093,true)
    loaf(x-.091,1.349,-.63,.103)
    loaf(x+.102,1.349,-.63,.081)
  }
  for(const x of parcelled&&site!=='tenby'?[-.862,.862]:[.862]){
    const z=-.673
    for(let i=0;i<(lite?8:23);i++){
      const dx=rand(-.142,.142),dz=rand(-.116,.116),h=rand(1.08,1.489)
      const a=[x+dx,-.065,z+dz],b=[x+dx*.192,.615,z+dz*.192],c=[x+dx,h,z+dz]
      rod(a,b,.009,0xb6904a,.006,4)
      rod(b,c,.006,0xa67a35,.004,4)
      rod(c,[x+1.29*dx,h+.143,z+1.24*dz],.018,wheat,.003,5)
    }
    for(const h of [.56,.584,.633])w.hoop(x,h,z,.058,.061,.012,0x68462e,9)
  }
  // Wooden peel propped on the left beside the oven loaves.
  w.beam([-.79,-.069,-.372],[-.96,1.515,-.341],.041,.043)
  w.beam([-.945,1.375,-.341],[-.989,1.842,-.324],.227,.024)
}

function fishmonger(w){
  const {stock,beam,rod,oval,rand,lite,site}=w
  const river=['cilgerran','rhuddlan','skenfrith'].includes(site)
  const weigh=['skenfrith','flint'].includes(site)
  const light=site==='laugharne',catchOnRope=site==='tenby'||site==='criccieth'
  const silver=river?0xe4c890:0xdfe4d9,slate=river?0x575535:0x364856
  function fish(x,y,z,len,hanging,reverse=false){
    // Upturned forked tail, contrasting belly, gill stripe, dark eye.
    const p=(u,v,h)=>{
      if(hanging)return [x+h*len,y-u*len,z+v*len]
      const f=reverse?.5-u:u-.5
      return [x+h*len,y+(v-.32*f)*len,z+len*f]
    }
    const radii=[.034,.083,.126,.14,.128,.102,.067,.032,.012]
    oval(...p(.008,0,0),.036*len,.013*len,.022*len,0x492f27,lite?4:6)
    stock.grid(lite?6:10,8,(a,v,j,i)=>{
      const r=radii[i],d=cos(tau*a)
      const dorsal=sin(tau*a)
      stock.vertex(p(v*.817,d*r*.58,dorsal*r),
        i===2?0x906965:dorsal<-.39?slate:dorsal<.58?(river?0x9b955f:0x85b3be):silver,rand(.79,1.06))
    },true)
    for(const s of sides){
      stock.face(p(.767,0,.04*s),p(1,.01,.163*s),p(.914,0,.017*s),p(.801,0,-.017*s),slate)
      stock.face(p(.23,.022,.08*s),p(.4,.012,.195*s),p(.36,.035,.092*s),p(.25,.04,.055*s),slate)
      oval(...p(.131,.042*s,-.037),.014,.012,.012,0xd4ab62,lite?4:5)
      oval(...p(.13,.056*s,-.037),.008,.007,.008,0x201d1b,lite?3:5)
    }
    if(!lite)for(let i=0;i<6;i++){
      const u=.25+i*.06
      rod(p(u,.055,-.069),p(u+.016,.067,-.021),.002,slate,.001,3)
    }
  }
  // Slatted boards angle the pale bellies towards the customer. The two
  // sizes at Rhuddlan stand for the separate lots in the merchant's count.
  for(const x of [-.51,.51]){
    for(const s of sides){
      beam([x+.459*s,1.039,.04],[x+.459*s,.866,.591],.044,.073)
      const y=s<0?1.01:.855,z=.32+s*.27
      beam([x-.475,y,z],[x+.475,y,z],.037,s<0?.119:.079)
    }
    for(let i=0;i<6;i++){
      const a=x+(i-2.5)*.145
      beam([a,1.004,.051],[a,.844,.575],.142,.029,.68)
    }
    const count=light?3:river&&x<0?4:6
    for(let j=0;j<count;j++){
      const a=x+((j+.5)/count-.5)*.886
      const special=j===0&&x>0
      const length=special?.489:river&&x>0?rand(.339,.404):rand(.417,.519)
      fish(special?.14:a,.973,.317,length,false,!special&&j%3!==1)
    }
  }
  if(weigh)balance(w,true)
  const line=weigh?[.812,.962]:light?[-.874]:catchOnRope?[-.943,-.746,-.576,.921]:[-.94,-.747,.928]
  for(const x of line){
    const height=rand(1.78,1.921),depth=x>0?.092:.668
    const hook=x>0?pitchedRail(w,x,depth):[x,2.036,.704]
    rod(hook,[x,height-.034,depth],.006,0xd9c38a)
    fish(x,height,depth,rand(.392,.537),true)
  }
  // Catch basket or slab-sided timber box for the trip inland.
  if(river||site==='harlech'){
    const base=w.ground(-.684,.406)
    basket(w,-.684,base,.406,.33)
    handle(w,-.684,base,.41,.299,.319)
    for(let i=-1;i<=1;i++)fish(-.684+i*.132,base+.134,.412,.344,false,i===0)
  }else{
    const x=site==='kenfig'?.58:-.58,y=w.ground(x,.409)
    for(const s of sides){
      for(let j=0;j<3;j++)beam([x-.334,y+.063+j*.119,.394+s*.215],
        [x+.334,y+.063+j*.119,.394+s*.215],.034,.104,.67)
      for(const d of sides)beam([x+.3*d,y-.021,.394+s*.191],[x+.3*d,y+.396,.394+s*.191],.053)
      beam([x+.309*s,y+.186,.185],[x+.309*s,y+.186,.603],.026,.329)
    }
  }
  // The float line and knotted net hang over the left rail. Each strand
  // follows the same sag, including the heavier dip near the centre.
  const n=lite?6:12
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

// Distinguish linen set aside for a household from the stronger dyes
// of the public market. The sample lies between both speakers.
const lengths={
  candleston:[0x863739,0xb78341,linenWhite,0x6c3957,0x365744,0x9a4437],
  denbigh:[0x6e2c49,0x394c69,0xb29050,0x822a32,0x564067,0xb66d32],
  grosmont:[0x456170,linenWhite,0xe2d0b3,linenWhite,0x63756c,0xa69b81],
  kenfig:[0x7d3927,0x3f7268,0xaa7439,0x623447,0xa74a37,linenWhite],
  kidwelly:[0x4e6250,0xd5bb83,linenWhite,linenWhite,0xb78e56,0x5e302e],
  ogmore:[0x9c4331,0x785744,0x466374,0x76523a,0xd1b470,0x713737],
  raglan:[0x73344e,0xa87748,0xb4a989,0x4a5564,0xa36139,0x7c283a],
  swansea:[0x355f50,0x486b70,0xb48f4b,0xa13c2f,0x415141,linenWhite]
}
function draper(w){
  const {linen,beam,lite,rod,rand,site,cord}=w
  const palette=lengths[site]||lengths.candleston
  const fine=['candleston','grosmont','kidwelly'].includes(site)
  const border=fine?0x53463c:wheat
  const bundled=site==='ogmore'||site==='raglan'
  const order=site==='kidwelly'||site==='grosmont'
  for(let i=0;i<5;i++){
    const x=(i-2)*.401
    const length=order&&i>=2?.594:rand(.341,.681)
    const tint=palette[i]
    const point=(u,v)=>{
      const a=x+.39*(u-.5),fall=Math.max(0,(v-.5)*2)
      const ripples=sin(6.25*u*2+fall*.7+i)
      return [a,.847-length*fall+.009*ripples+.012*fall*cos(a*11),
        .069+1.266*Math.min(.5,v)+fall*(.028*ripples+.022*cos(u*26))]
    }
    linen.grid(lite?8:18,20,(u,v,j,k)=>{
      const stripe=k===18||k===16||u<.047||u>.953
      const colour=stripe?(i%2?border:palette[5]):tint
      linen.vertex(point(u,v),colour,.9+.126*cos(13*u+v+i),u*1.1,v*4)
    })
    // Raised lozenges and short fringes follow the folds at the hem.
    for(let j=0;j<5;j++){
      const u=.108+j*.196
      const mark=(a,b)=>{const p=point(a,b);p[2]+=.011;return p}
      if(!fine||i===2)linen.face(mark(u-.056,.85),mark(u,.816),
        mark(u+.056,.85),mark(u,.884),border)
      if(!lite)for(const s of sides){
        const p=point(u+s*.036,1)
        rod(p,[p[0]+.005,p[1]-.038,p[2]+.01],.004,tint,.006,4,linen)
      }
    }
    if(bundled&&i<2)continue
    if(order&&i>2){
      for(let j=0;j<(site==='kidwelly'?2:3);j++){
        const y=.882+.073*j
        for(const s of sides)rod([x-.169,y,.259+s*.111],[x+.169,y,.259+s*.111],.039,
          j===1?0xddd5c0:linenWhite,.039,lite?6:9,linen)
        beam([x-.169,y,.259],[x+.169,y,.259],.23,.071,1,j===1?0xded4bc:linenWhite)
      }
      continue
    }
    for(let j=0;j<(i%2?2:1);j++){
      const y=.926+.155*j
      rod([x-.18,y,.23],[x+.182,y,.23],.079,i===2?palette[2]:palette[(6-i+j)%6],.079,lite?7:16,linen)
      for(const s of sides)rod([x+s*.18,y,.23],[x+s*.194,y,.23],.024,0x805933)
    }
  }
  if(bundled)parcel(w,-.605,.856,.313,.355,.191,.217,site==='ogmore'?0x735039:0x9f734f)
  // The small notches on the measuring stick sit on the viewer's side.
  if(['candleston','kenfig','raglan','swansea'].includes(site)){
    beam([-.944,.864,.632],[.422,.864,.56],.044,.023)
    for(let j=0;j<=16;j++){
      const x=-.909+j*.082,z=.631-j*.00436
      rod([x,.876,z-.02],[x,.876,z+(j%4?.001:.02)],.003,iron)
    }
  }
  beam([-1.132,1.922,-.766],[1.132,1.922,-.766],.043)
  for(let i=0;i<6;i++){
    const inset=i===2||i===3
    if(inset&&!order)continue
    linen.grid(lite?5:11,10,(u,v,j,k)=>{
      const x=(i-3+u)*.336
      linen.vertex([x,1.922-v*(1.142+.158*sin(i)),.036*cos(35*x+2*v)-.765],
        k===9?border:palette[i],.78+.146*sin(35*x),x*3,v*3)
    })
  }
  // Loops of dyed yarn hang from one rail above the bundled goods.
  const left=site!=='ogmore'
  for(let i=0;i<3;i++){
    const x=(left?-1:1)*(.942-i*.113),z=left?.497:-.266
    rod([x,2.035,-.766],[x,2.035,.714],.011,0x80653e)
    const height=.227+i*.028
    for(let j=0;j<(lite?1:3);j++)cord(lite?8:17,t=>
      [x+.049*cos(tau*t+.15*j),2.041-height*(1+sin(tau*t)),z+j*.016+.012*sin(4*tau*t)],
      .012,palette[(i+3)%6])
    rod([x-.042,2.041-height,z+.037],[x+.043,2.041-height,z+.037],.014,wheat)
  }
}

function potter(w){
  const {turn,cord,rand,lite,site}=w
  const pair=site==='kenfig',packed=site==='pennard'||site==='swansea'
  const glazes=pair?[0x526f52,0x96552f,0x2e5452,0x7c3826,0xc2945f]:
    site==='flint'?[0x634632,0x476251,0x9f6e4c,0x805231,0x3e5555]:
    site==='swansea'?[0x9d5735,0x81523a,0x52735b,0xa38655,0x734438]:
    [0x995432,0x9b603d,0xba7c47,0x67331b,0x566359]
  function bowl(x,y,z,r,colour){
    const a=r/.131
    turn(x,y,z,[[0,.074*a],[.033*a,.093*a],[.068*a,.12*a],[.085*a,r,0xdac284],
      [.09*a,.121*a],[.066*a,.106*a],[.018*a,.06*a,colour,.61],[.016*a,0,colour,.45]],
      colour,lite?7:13)
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.303
    const match=i===3||pair&&i===2
    const tint=match?glazes[2]:glazes[i%5]
    const h=match?.292:rand(.209,.349),r=match?.121:rand(.096,.118)
    jug(w,x,.83,.177,r,h,tint)
    if(match&&!lite){
      cord(36,t=>{
        const y=.414+.04*cos(8*tau*t),radius=r*(1-.28*(y-.37))+.001
        return [x+radius*cos(tau*t),.83+h*y,.177+radius*sin(tau*t)]
      },.004,0xdeb579)
    }
    for(let j=0;j<(i%3)+1;j++)bowl(x,.83+.041*j,.475,.131,glazes[(i+2)%5])
  }
  const side=site==='flint'?1:-1
  const centre=shelf(w,side,1.331)
  for(const s of [-1,0,1])for(let j=0;j<(s===0?3:2);j++){
    bowl(centre+s*.195,1.331+.027*j,-.627,.093,glazes[(s+j+2)%5])
  }
  const base=w.ground(-.68,.435)
  if(packed){
    basket(w,-.68,base,.435,.351)
    for(let j=0;j<(lite?27:82);j++){
      const x=rand(-.936,-.421),z=rand(.298,.584)
      w.stock.face([x,base+.065,z],[x+.014,base+.061,z],
        [x+.059,base+.185,z+.041],[x+.072,base+.218,z+.045],j%2?wheat:0xac8842)
    }
    jug(w,-.682,base+.083,.439,.147,.319,glazes[3])
  }
  for(const x of packed?[-.132,.517]:[-.68,-.121,.469]){
    const h=rand(.401,.569),y=w.ground(x,.418)
    turn(x,y,.418,[[-.055,.115],[h*.22,.179],[h*.527,.215],[h*.752,.186],
      [h*.891,.107],[h,.13],[h,.105],[h*.86,.094,0x452b1e],[h*.78,0,0x23160c]],
      x>0?glazes[3]:glazes[0],lite?9:17)
    if(!lite)for(const s of sides)cord(12,t=>
      [x+s*(.104+.073*t+.103*sin(t*Math.PI)),y+h*(.902-.278*t),.418],.017,x>0?glazes[3]:glazes[0])
  }
}

export function market(w,colour){
  const rig=booth(w,colour)
  const seller={produce:harvest,bread:loaves,fish:fishmonger,pottery:potter,cloth:draper}
  seller[w.kind](w)
  return rig
}
