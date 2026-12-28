import {tau,sides} from './trade-workshop.js'
import {gardenTools} from './garden-tools.js'

const {sin,cos,PI}=Math

// Broad, cupped leaves with a creased spine, pale vein and a rippled
// edge. Only the tight inner leaves meet over the heart.
export function cabbage({stock,oval,lite,rand},x,y,z,r){
  const offset=rand(0,tau),n=lite?5:10
  const tints=[0x3a582c,0x658347,0x96ad55,0xc5ca78]
  oval(x,y+.62*r,z,.62*r,.612*r,.62*r,0xadc265,lite?5:9)
  for(let i=0;i<n;i++){
    const a=offset+i*2.4,k=i/n
    const rad=r*rand(.95,1.09)
    const c=cos(a),s=sin(a)
    stock.grid(lite?2:4,lite?3:6,(u,t)=>{
      const edge=2*u-1
      const bend=sin(PI*t*.88)
      const forward=rad*(.15+(.34+.18*k)*bend+t*(.798-.9*k)-edge*edge*.134)
      const across=rad*edge*(.075+.414*bend+.116*t)
      const fringe=edge*edge*(.201+.143*sin(17*t+i))+.11*Math.abs(edge)
      const h=rad*(t*(.27+k*.815)+.622*bend+fringe*bend)
      const rib=u===.5&&i%3!==1
      const colour=tints[Math.min(3,Math.floor(2.6*k)+(rib?1:0))]
      stock.vertex([x+c*forward-s*across,y+h,z+s*forward+c*across],colour,.45+.63*t)
    })
  }
}

// Fan the folded blades in opposing ranks. Older blades bend back
// towards the bed. Overlapping leaf bases sheath the white lower stem.
function leek({rand,stock,rod,lite},x,z,h){
  rod([x,.196,z],[x,.225+h*.13,z],.022,0x9baa71,.013)
  const face=rand(0,PI),count=lite?5:8
  for(let i=0;i<count;i++){
    const a=face+i*PI+rand(-.48,.48),age=(i+1)/count
    const width=rand(.019,.032),spread=h*(.058+.293*age)
    const length=h*rand(.84,1.05)
    stock.grid(2,lite?3:5,(u,t)=>{
      const edge=2*u-1,bend=edge*width*(1-.922*t**4)
      const d=.009+spread*t*t-.012*Math.abs(edge)
      const y=.213+length*(t-age*.51*t**3)+.007*edge*t
      stock.vertex([x+d*cos(a)+bend*sin(a),y,z+d*sin(a)-bend*cos(a)],
        t<.15?0xa1b176:t<.45?0x748e4c:edge?0x52805e:0x30624b,.71+.47*t)
    })
  }
}

function wattle({lite,rand,rod,stock,beam}){
  beam([-1.184,.064,0],[1.184,.064,0],1.475,.301,.83,0x503522)
  for(const s of sides)for(const along of [false,true]){
    const length=along?2.4:1.506,n=along?10:6
    const at=(t,y,b=0)=>along?[length*(t-.5),y,s*(.754+b)]:[s*(1.2+b),y,length*(t-.5)]
    for(let j=0;j<=n;j++){
      if(!along&&(!j||j===n))continue
      rod(at(j/n,-.112),at(j/n,rand(.292,.361),rand(-.012,.012)),.024,0x8e6441,.018)
    }
    for(let i=0;i<(lite?4:7);i++){
      const y=.014+(lite?.062:.036)*i
      // Continuous willow strands save the triangles spent capping
      // every bend, leaving room for more leaves at both resolutions.
      const r=lite?.027:.018
      stock.grid(lite?3:4,lite?n:2*n,(a,t)=>{
        const b=.027*cos(PI*(n*t+i))+r*sin(a*tau)
        stock.vertex(at(t,y+.007*sin(19*t)+r*cos(a*tau),b),i%2?0x987249:0x745431,
          .71+.26*t+.18*cos(a*tau))
      },true)
    }
  }
}

function peas({rod,cord,rand,lite,stock,tall}){
  for(let i=-2;i<=2;i++){
    const x=.475*i,h=tall?1:rand(.955,1.073)
    rod([x,.165,-.47],[x+.008,h,-.56],.022,0x855e36,.013)
    const height=tall?rand(1.17,1.5):rand(.742,h-.041)
    const phase=rand(0,tau),length=lite?5:tall?12:9
    const curve=t=>[x+.046*sin(14*t+phase),.212+t*height,-.45-.11*t+.049*cos(t*14+phase)]
    cord(lite?8:17,curve,.006,0x617638)
    // Side shoots spread along the open trellis. Inside the greenhouse
    // the growth follows the strings up to the eaves instead.
    if(!tall)for(const s of sides){
      const [ax,ay,az]=curve(s<0?.36:.62)
      const reach=.182*s,rise=rand(.091,.181)
      const arm=t=>[ax+reach*t,ay+rise*t*t,az+.067*sin(PI*t)]
      cord(lite?2:4,arm,.004,0x718541)
      for(const d of sides){
        const [lx,ly,lz]=arm(d<0?.48:.83)
        stock.grid(2,lite?2:4,(u,t)=>{
          const edge=u-.5,fold=sin(PI*t)
          stock.vertex([lx+edge*.118*fold,ly+fold*(.036+.037*edge)-.026*t,
            lz+.136*t*d],u===.5?0x83a23d:0x4f773b,.84+.21*t)
        })
      }
      if(!lite){
        const [cx,cy,cz]=arm(1)
        cord(8,t=>[cx+s*.027*sin(8*t),cy+.026*(1-cos(8*t)),cz+.031*t],.0024,0xb9be68)
      }
    }
    for(let j=0;j<length;j++){
      const t=(j+1)/length,[a,y,z]=curve(t)
      const dx=rand(.131,.199)*(1-.187*t),rise=rand(-.042,.069)
      for(const sign of sides){
        const reach=dx*rand(.75,1),turn=rand(-.079,.11)
        stock.grid(2,lite?2:4,(u,v)=>{
          const k=sin(PI*v)**.65,edge=u-.5
          stock.vertex([a+reach*sign*v,y+.035*k+(rise+turn*.32)*v+.086*edge*k,
            z+edge*.159*k+turn*v],u===.5?0x7d9d47:0x3e6c36,.77+.39*v)
        })
      }
      if(j<2||j%3!==1)continue
      if(t>.78){
        // Pale pea flowers sit above the heavier pods.
        for(const sign of sides)stock.face([a,y,z],[a+.029*sign,y+.016,z+.028],
          [a+.023*sign,y+.042,z+.019],[a,y+.039,z-.004],0xffebcf)
      }else{
        const sign=i%2?1:-1
        stock.grid(lite?3:5,lite?3:6,(u,v)=>{
          const taper=.014*sin(PI*v)**.68*(1+.085*cos(20*v))
          stock.vertex([a+sign*(.021*sin(PI*v)+.041*v)+taper*cos(tau*u),
            y-.108*v,z+.043*v+taper*sin(tau*u)],0x8ead35,.87+.19*v)
        },true)
      }
    }
  }
  for(let i=0;i<3;i++)
    cord(14,t=>[1.90*(t-.5),.542+i*.188-.022*sin(t*PI*4),-.524],.008,0x966d40)
}

// Optional speculative growing frame. The right sash is propped open.
function frame({beam,rod,glass,rand}){
  for(const s of sides){
    beam([s*1.182,.174,-.718],[s*1.182,1.027,-.718],.061)
    beam([s*1.182,.178,.707],[s*1.182,.73,.707],.061)
    beam([s*1.182,1.013,-.718],[s*1.182,.717,.707],.061)
    for(let j=0;j<4;j++){
      const at=(i,t)=>[s*1.182,.228+t*(.794-.30*i/4),-.717+1.424*i/4]
      if(j)rod(at(j,0),at(j,1),.011,0x79512f)
      glass.face(at(j,0),at(j,1),at(j+1,1),at(j+1,0),0x9dd2cd)
    }
  }
  for(const s of sides){
    const at=(i,t)=>[-1.182+2.364*i/8,.228+(s<0?.794:.497)*t,s<0?-.718:.707]
    for(const y of [0,1])beam(at(0,y),at(8,y),.06)
    for(let j=0;j<8;j++){
      if(j)rod(at(j,0),at(j,1),.013,0x805b3c)
      glass.face(at(j,0),at(j,1),at(j+1,1),at(j+1,0),0xb8dcca,rand(.82,1.21))
    }
  }
  for(const s of sides){
    const at=(u,v)=>[.593*s+.288*(u-2),1.066+(s<0?-.289:.281)*v,-.718+1.425*v]
    for(let j=0;j<=4;j++){
      beam(at(j,0),at(j,1),j===0||j===4?.052:.022,.045)
      if(j<4)for(let i=0;i<4;i++){
        const a=i*.25,b=(i+1)*.25
        glass.face(at(j,a),at(j,b),at(j+1,b),at(j+1,a),0xc2ebe1,rand(.8,1.25))
      }
      if(s>0&&(j===0||j===4)){
        const [x]=at(j,1)
        beam([x,.726,.64],at(j,.84),.031)
      }
    }
    for(let j=0;j<=4;j++)beam(at(0,j*.25),at(4,j*.25),j%4?.022:.051,.041)
  }
}

// An explicitly imaginary walk-up greenhouse, open at the front so
// the gardener can reach the plants. Keep the wattle bed underneath.
function greenhouse({beam,rod,glass,rand,lite}){
  const iron=0x433c32
  const ridge=2.31,eave=1.79,width=1.18,depth=.755
  function panes(point,rows,cols){
    for(let j=0;j<=rows;j++){
      beam(point(0,j/rows),point(1,j/rows),j===0||j===rows?.052:.023,.033,.81)
      if(j===rows)break
      for(let i=0;i<cols;i++){
        const a=i/cols,b=(i+1)/cols
        glass.face(point(a,j/rows),point(b,j/rows),point(b,(j+1)/rows),point(a,(j+1)/rows),0x9bc8bb,rand(.81,1.19))
      }
    }
    for(let i=1;i<cols;i++)beam(point(i/cols,0),point(i/cols,1),i%2?.027:.047,.034,.73)
  }
  const across=lite?4:8
  panes((u,v)=>[width*(2*u-1),.267+v*(eave-.267),-depth],lite?2:4,across)
  for(const side of sides){
    panes((u,v)=>[side*width,.267+v*(eave-.267),depth*(2*u-1)],lite?2:4,lite?2:4)
    panes((u,v)=>[width*(2*u-1),ridge+(eave-ridge)*v,side*depth*v],lite?1:3,across)
    for(const s of sides){
      const x=s*width,z=side*depth
      beam([x,-.10,z],[x,eave+.026,z],.077)
      beam([x,eave,z],[x,ridge,0],.066)
      beam([x,1.35,z],[x-.354*s,eave,z],.046)
      beam([x-.044*s,1.61,z+.038*side],[x+.044*s,1.61,z+.038*side],.012,.086,.97,iron)
      if(!lite)rod([x,1.61,z+.042*side],[x,1.61,z+.059*side],.013,0x9e926f)
    }
    const x=side*width
    beam([x,eave,0],[x,ridge,0],.044)
    for(const s of sides){
      const z=s*depth
      // Triangular end lights and a short solid kickboard.
      glass.face([x,eave,0],[x,eave,z],[x,ridge-.009,0],[x,ridge,0],0x9bc8bb)
      beam([x,.06,z],[x,.06,0],.05,.21,.79)
    }
  }
  beam([-width,eave,depth],[width,eave,depth],.066)
  beam([-width-.061,ridge+.02,0],[width+.061,ridge+.02,0],.089,.06,.69)
  // Tie the pea strings to the roof, clear of the outer leaves.
  for(let j=-2;j<=2;j++){
    const x=j*.475
    rod([x,1,-.554],[x,1.801,-depth],.004,0xb7a678)
  }
}

// Planting plans are illustrative. Each tuple gives the local root and
// mature leaf spread (height for leeks). Keep the hoe's short furrow and
// the near corner for the tools clear in every stage of growth.
const beds={
  candleston:{
    kale:[[-.89,-.12,.21],[-.43,-.19,.24],[-.15,.13,.185]],
    head:[[.22,-.14,.25],[.74,-.04,.29]],
    turnip:[[-.91,.36,.182],[-.69,.18,.13],[-.41,.097,.11],[.29,.34,.16],[.54,.45,.13]],
    leek:[[-.21,.49,.27],[.03,.57,.35],[.063,.35,.29],[.51,-.23,.38],[.95,-.27,.39]]
  },
  coity:{
    head:[[-.84,-.078,.276],[-.39,-.19,.205],[.035,-.132,.247],[.424,.201,.189]],
    beet:[[-.9,.365,.186],[-.12,.246,.155],[.038,.487,.19],[.316,.534,.123]],
    kale:[[.836,.026,.259]],
    leek:[[-.64,.152,.307],[-.77,.535,.277],[.46,-.204,.456],[.69,-.227,.334],[.964,-.216,.418]]
  },
  chepstow:{
    head:[[-.886,-.116,.214],[-.387,-.102,.276],[.147,-.192,.196]],
    kale:[[-.912,.336,.174],[.103,.212,.231]],
    beet:[[-.674,.174,.142],[-.224,.429,.124],[.527,.332,.198],[.812,.142,.155],[.29,.535,.113]],
    leek:[[.446,-.146,.41],[.633,-.217,.447],[.762,-.057,.32],[.98,-.162,.43],[.97,.064,.26]]
  },
  laugharne:{
    chard:[[-.878,-.041,.249],[-.429,-.083,.201],[-.102,.167,.198]],
    head:[[.103,-.181,.209],[.628,-.079,.268]],
    turnip:[[.342,.205,.151],[.602,.389,.133],[.899,.219,.138],[-.894,.385,.152]],
    leek:[[-.64,.202,.325],[-.169,.51,.277],[.023,.474,.39],[.207,.515,.382],[.94,-.209,.321]]
  },
  greenhouse:{
    head:[[-.85,-.07,.24],[-.364,-.14,.222],[-.562,.303,.224],[.715,.037,.287]],
    turnip:[[-.14,.208,.171],[-.173,.524,.135],[-.037,.386,.082],[.688,.467,.17],[.982,.452,.115]],
    leek:[[-.916,.361,.41],[-1.02,.154,.29],[.043,-.172,.369],[.255,-.24,.464],[.294,.002,.335],[.991,-.181,.421]]
  },
  sash:{
    head:[[-.881,-.437,.215],[-.384,-.4,.246],[.109,-.45,.187]],
    chard:[[.534,-.401,.193],[.9,-.452,.145],[.795,-.069,.182]],
    turnip:[[-.905,.039,.137],[-.583,.066,.164],[-.241,.037,.144],
      [.106,-.041,.134],[.43,.025,.149],[.641,.391,.115],[.918,.412,.154]],
    shoot:[[.26,.405,.058],[.411,.401,.047],[.215,.277,.058],[.447,.274,.056],[.178,.568,.065]],
    leek:[[-.954,.446,.282],[-.784,.422,.303],[-.568,.516,.371],[-.368,.35,.292],[-.137,.498,.243],[.003,.322,.27]]
  }
}

// Lower leaves are splayed and shadowed. The upper whorl stands more
// upright. A contrasting midrib and rolled margins follow each blade.
const crop={
  head:  [0x385f42,0x739153,0xc2d48e],
  kale:  [0x204d3b,0x4f815a,0x98af67],
  chard: [0x34552a,0x648739,0xdc8140],
  beet:  [0x443035,0x68723c,0xb44247],
  turnip:[0x40682c,0x8a9e3b,0xbacc80],
  shoot: [0x6a903e,0x92b54a,0xc6d984]
}
function rosette({stock,lite,rand,oval,turn},kind,x,z,r){
  const [outside,inside,vein]=crop[kind]
  const head=kind==='head',curly=kind==='kale',small=kind==='shoot'
  const bulb=kind==='turnip'||kind==='beet'
  const count=small?4:(head||curly?10:7)-(lite?3:0)
  const phase=rand(0,tau),y=.216
  if(head)oval(x,y+.528*r,z,.48*r,.51*r,.48*r,0x94ab59,lite?6:8)
  if(bulb){
    const dark=kind==='beet',d=r*(dark?.354:.409)
    turn(x,y,z,[[-d,d*.35],[-d*.21,d],[d*.319,d],[d*.58,d*.876,dark?0x853846:0xd59991],
      [d*.82,d*.56,dark?0x86314d:0x8e4c66],[d*.86,0]],dark?0x572f41:0xe4d7ad,lite?5:9)
  }
  for(let i=0;i<count;i++){
    const k=i/count,a=phase+i*2.4,c=cos(a),s=sin(a)
    if(head&&k>=.3){
      // Wrap successive leaves around the cabbage heart. The open lips
      // travel farther over the crown towards the centre of the whorl.
      stock.grid(lite?3:6,lite?4:7,(u,t)=>{
        const edge=2*u-1,lip=edge*edge
        const phi=.03+(1.55+1.528*k)*t
        const azimuth=a+edge*(.37+.696*sin(PI*t))+.118*sin(phi*2)
        const dist=r*(.714-.136*k+.042*lip*sin(i+13*t))
        const h=.537*r-dist*cos(phi)+.061*r*lip*sin(i+8*t)
        const tint=u===.5?vein:k<.5?0x446940:k<.75?0x789b4c:0xa9bd6b
        stock.vertex([x+dist*cos(azimuth)*sin(phi),y+h,z+dist*sin(azimuth)*sin(phi)],
          tint,.46+.59*t+.112*lip)
      })
      continue
    }
    const radius=r*rand(.889,1.081)
    const width=radius*(head?.449:curly?.335:.256)
    const height=head?.17+1.08*k:curly?.77+.77*k:kind==='chard'?.781+.751*k:.526+.71*k
    const tone=rand(.83,1.12)
    stock.grid(lite||small?2:4,lite||small?3:curly?8:6,(u,t)=>{
      const edge=u===.25||u===.75?(2*u-1)*.384:2*u-1,lip=edge*edge
      const f=.5-.5*cos(PI*t)
      const wave=sin(t*(curly?23:15)+i)
      const blade=sin(PI*t)**.66*(.391+.859*f)
      const curl=blade*lip*(.061+(curly?.128:.054)*wave)
      const reach=head?f*(1-.736*k)+(.127+.318*k)*sin(PI*f):f**1.36*(.936-.557*k)
      const forward=radius*(.019+reach-.076*lip*blade)
      const across=width*(edge*(.051+blade*(1+.148*wave))+.14*f*sin(i+6*t))
      const lift=radius*(height*f+curl+(head?.292:.443)*sin(PI*f)*(.96-.39*k))
      const tint=u===.5&&t<.84||!head&&t<.24?vein:k<.44?outside:inside
      stock.vertex([x+c*forward-s*across,y+lift,z+s*forward+c*across],tint,
        tone*(.41+.63*t+.126*lip))
    })
  }
}

function earth({stock,rand,lite,tall,kind},layout){
  const open=kind==='garden'
  const furrow=open?-.49:tall?.27:.34
  const roots=Object.values(layout).flat()
  function level(x,z){
    const access=z>.31&&(Math.abs(x-furrow)<.18||open&&x>.74)
    if(access)return .224
    return .23+.005*sin(18*x+7*z)+.006*cos(21*z)+.002*cos(43*x-25*z)
  }
  stock.grid(lite?18:38,lite?12:26,(u,v)=>{
    const x=2.32*(u-.5),z=1.46*(v-.5)
    let shade=.85
    for(const [a,b,r] of roots){
      shade=Math.min(shade,.36+.67*Math.hypot(a-x,b-z)/Math.min(r,.225))
    }
    const damp=z>.329&&Math.abs(x-furrow)<.148
    stock.vertex([x,level(x,z),z],damp?0x563922:0x77543c,rand(.69,1.39)*shade)
  })
  // Crumbs of earth, pebbles and a few straw fragments. Keep the blade
  // and the base of the tool basket clear of the larger pieces.
  for(let i=0;i<(lite?42:172);i++){
    const x=rand(-1.097,1.097),z=rand(-.66,.66),y=level(x,z)
    if(z>.29&&(Math.abs(x-furrow)<.249||open&&x>.692))continue
    const r=rand(.009,.053),shade=rand(.67,1.27)
    if(i%4){
      const tint=i%7?0x5d412d:0x937861
      stock.grid(5,1,(u,t)=>{
        const d=r*(t?.391:1)
        stock.vertex([x+d*cos(tau*u),y-.012+t*(.02+.39*r),z+.771*d*sin(tau*u)],tint,shade)
      },true)
      const j=stock.positions.length/3-5
      stock.indices.push(j,j+2,j+1,j,j+3,j+2,j,j+4,j+3)
    }else{
      const dx=rand(-.09,.09)
      stock.face([x,y+.006,z],[x+.01,y+.008,z],[x+dx+.006,y+.012,z+.051],[x+dx,y+.009,z+.051],
        0xad8349,shade)
    }
  }
}

export function garden(w){
  const {kind,lite,stock}=w
  const layout=w.tall?beds.greenhouse:kind==='glasshouse'?beds.sash:beds[w.site]||beds.chepstow
  wattle(w)
  if(w.tall){greenhouse(w);peas(w)}
  else if(kind==='glasshouse')frame(w)
  else peas(w)
  earth(w,layout)
  for(const [crop,plants] of Object.entries(layout)){
    if(crop==='leek')continue
    for(const [x,z,r] of plants)rosette(w,crop,x,z,r)
  }
  if(kind==='garden')gardenTools(w)
  const startOfLeeks=stock.positions.length
  for(const [x,z,h] of layout.leek)leek(w,x,z,h)
  if(lite||kind==='glasshouse')return
  const {phase,dynamic}=w
  return ()=>{
    const p=stock.mesh.geometry.attributes.position
    const rest=p.array.slice(startOfLeeks)
    p.setUsage(dynamic)
    return seconds=>{
      const gust=.68+.32*sin(1.42*seconds+phase)
      for(let i=0;i<rest.length;i+=3){
        const h=Math.max(0,rest[i+1]-.36)
        const a=2.45*seconds+phase+rest[i]*3
        p.array[startOfLeeks+i]=rest[i]+gust*.27*h*h*sin(a)
      }
      p.clearUpdateRanges()
      p.addUpdateRange(startOfLeeks,rest.length)
      p.needsUpdate=true
    }
  }
}
