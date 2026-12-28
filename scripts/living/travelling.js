import {workshop,sides,tau} from './trade-workshop.js'

const {sin,cos,PI,abs}=Math
const gold=0xdeac52,bronze=0xaa7036,hide=0x74422a,dark=0x482719
const vellum=0xead19e,flax=0xd7b77a,ruby=0x9a2720,glass=0x326966
const end=.45

// All distances are from the seat, facing the same way as the passenger.
// Reserve the middle for the passenger's coat and arms. Most of the
// detail is on the upper faces seen from the other end of the wagon.
function block(w,x,y,z,a,h,b,tint,m=w.stock){
  const cut=Math.min(a*.12,b*.14,.006)
  const rim=Math.min(h*.18,.003,a*.29,b*.29)
  const points=[[-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],
    [a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]]
  const rows=[[0,-rim],[rim,0],[h-rim,0],[h,-rim]]
  const point=(j,k)=>{
    const [u,v]=points[j%8],[offset,r]=rows[k]
    return [x+u*(1+r/a),y+offset,z+v*(1+r/b)]
  }
  for(let j=0;j<8;j++){
    m.grid(1,w.lite?1:3,(u,v)=>{
      const k=v*3
      m.vertex(point(j+u,k),tint,.58+v*.54)
    })
    for(const k of [0,3]){
      const a=point(j,k),b=point(j+1,k)
      m.indices.push(m.vertex(a,tint),m.vertex(b,tint),m.vertex([x,a[1],z],tint))
    }
  }
}

function stud(w,x,y,z,r,tint=gold){
  w.oval(x,y,z,r,r*.67,r,tint,w.lite||r<.004?4:6,1.08,w.glass)
}

function binding(w,x,y,z,a,b,r,tint,mat=w.glass){
  for(const s of sides){
    w.rod([x-a,y,z+s*b],[x+a,y,z+s*b],r,tint,r,4,mat)
    w.rod([x+a*s,y,z-b],[x+a*s,y,z+b],r,tint,r,4,mat)
  }
}

// Low relief rosette. The same stamp leaves a softer impression in wax.
function rosette(w,x,y,z,r,stone,wax=false){
  const m=wax?w.stock:w.glass
  const tint=wax?0xa83e2c:gold
  const p=(a,d,h)=>[x+r*d*sin(a),y+r*h,z+r*d*cos(a)]
  const n=w.lite?12:30
  m.grid(n,4,(u,v,j,k)=>{
    const a=tau*u,b=.91+.09*cos(a*6)
    m.vertex(p(a,[1,b,.87,.77,0][k],[0,.117,.242,.213,.196][k]),k===3?wax?0x732120:bronze:tint)
  },true)
  for(let j=0;j<6;j++){
    const a=j*tau/6
    m.face(p(a,.09,.285),p(a-.251,.476,.25),p(a,.78,.277),p(a+.251,.476,.25),tint,1.33)
  }
  w.oval(x,y+.26*r,z,r*.318,r*.219,r*.318,stone,w.lite?5:9,1,m)
}

function tassel(w,x,y,z,tint){
  const {rod,lite,glass:metal}=w
  rod([x,y-.004,z],[x,y-.019,z],.005,bronze,.0076,lite?5:8,metal)
  stud(w,x,y-.006,z,.006)
  for(let i=0;i<(lite?6:15);i++){
    const a=tau*i*.382
    rod([x+.005*cos(a),y-.016,z+.005*sin(a)],
      [x+.012*cos(a),y-.05+.004*cos(i*32),z+.005*sin(a)],.002,i%4?tint:gold,.0025,3,w.linen)
  }
}

function casket(w,rich){
  const {stock,lite,glass:metal}=w
  const x=-end,z=-.008,a=.095,b=.152
  const tint=rich?0x8a3340:0x335457,edge=rich?w.trim:0xc69a53
  // Leather stretched across a rounded lid. The bands continue down
  // the walls, with small hinge plates and a clasp on the front.
  block(w,x,0,z,a,.019,b,dark)
  block(w,x,.017,z,a-.003,.103,b,tint)
  block(w,x,.116,z,a,.009,b,bronze,metal)
  const lid=(u,v,d=0)=>[x+a*u,.131+.047*(1-u*u)+d,z+b*v]
  stock.grid(lite?8:20,4,(u,v)=>{
    const t=2*u-1
    stock.vertex(lid(t,2*v-1),tint,1.12-.24*t*t+.047*sin(47*t))
  })
  for(const s of sides){
    stock.grid(lite?8:20,1,(u,v)=>{
      const p=lid(2*u-1,s)
      p[1]=.124+v*(p[1]-.124)
      stock.vertex(p,tint,.72+.27*v)
    })
    const p=lid(s,-1)
    stock.face([p[0],.123,z-b],[p[0],.123,z+b],lid(s,1),p,tint)
    for(const f of sides){
      const q=x+s*(a-.011)
      block(w,q,.013,z+f*(b-.006),.012,.106,.008,bronze,metal)
      for(const h of [.028,.105])stud(w,q,h,z+f*(b+.002),.005)
    }
    metal.grid(lite?8:20,2,(u,v)=>{
      metal.vertex(lid(2*u-1,.65*s+(v-.5)*.144,.003),v===.5?edge:bronze)
    })
    for(const d of sides){
      block(w,x+d*a,.011,z+s*.65*b,.003,.126,.011,edge,metal)
      for(const t of [.27,.68,.928])stud(w,...lid(t*d,s*.65,.004),.0045)
    }
    if(!lite)for(const t of [.866,.906]){
      metal.grid(21,1,(u,v)=>{
        metal.vertex(lid(u*2-1,(t+v*.015)*s,.0015),edge)
      })
    }
  }
  block(w,x,.068,z+b+.002,.024,.064,.005,edge,metal)
  block(w,x,.079,z+b+.007,.014,.035,.002,bronze,metal)
  w.oval(x,.101,z+b+.01,.006,.006,.002,dark,6)
  block(w,x,.087,z+b+.01,.003,.012,.001,dark)
  for(const s of sides)stud(w,x+.017*s,.117,z+b+.006,.004)
  // Gilt lozenges following the curve, with an enamel centre.
  for(const s of sides){
    for(const d of sides){
      metal.grid(lite?4:11,1,(u,v)=>{
        metal.vertex(lid(s*(1-u)*.76,d*(u*.558+v*.033),.002),edge)
      })
    }
    if(!lite)for(let j=0;j<9;j++){
      const v=(j-4)*.136
      stud(w,...lid(.879*s,v,.001),.0023)
    }
  }
  rosette(w,x,.178,z,.028,rich?glass:0x416950)
  if(rich){
    // The same teal enamel appears at the clasp. The raised borders
    // flank a gilt lock plate and continue onto the curved top.
    for(const s of sides){
      const u=x+.046*s
      const p=(t,r)=>[u+.018*cos(t)*r,.065+.029*sin(t)*r,z+b+.00145]
      metal.grid(lite?8:18,1,(a,t)=>{
        const d=a*tau
        metal.vertex(p(d,(.82+.11*cos(d*4))*(.76+.24*t)),edge)
      },true)
      stud(w,u,.065,z+b,.007,glass)
      for(const d of sides){
        const h=.065+d*.034
        stud(w,u,h,z+b,.0035)
      }
      metal.grid(10,1,(u,v)=>{
        metal.vertex(lid(u*1.74-.87,s*(.932+.024*v),.003),edge)
      })
      if(!lite)for(let j=0;j<4;j++){
        const a=(j+.5)*tau/8
        stud(w,...lid(.431*cos(a),s*.286*sin(a),.002),.0036,j%2?0xefc878:glass)
      }
    }
  }
}

// A travelling book with stiff boards, raised spine bands, ragged
// vellum leaves and a thong carrying a marker over the seat edge.
function ledger(w,x,y,small=false){
  const {stock,lite,glass:metal,linen}=w
  const a=small?.078:.096,b=small?.119:.147,z=small?.025:.008
  const h=small?.038:.068,cover=small?0x835131:0x75332c
  const top=y+h
  for(const q of [y,top-.008])block(w,x,q,z,a,.008,b,cover)
  block(w,x,y+.008,z,a-.005,h-.016,b-.005,vellum)
  const n=lite?4:14
  for(let i=1;i<n;i++){
    const k=y+.008+i*(h-.016)/n
    const point=u=>[x+u*(a-.009),k+.0008*sin(7*u+i),z+b-.0044]
    const up=u=>{const p=point(u);p[1]+=.00055;return p}
    stock.face(point(-1),point(1),up(1),up(-1),0x926331,.81)
  }
  stock.grid(lite?6:12,1,(u,v)=>{
    const t=u*PI
    stock.vertex([x-a+.009-.015*sin(t),y+h*(.5+.49*cos(t)),z+b*(2*v-1)],cover)
  })
  for(const f of [-.81,-.39,.39,.81]){
    stock.grid(lite?6:12,1,(u,v)=>{
      stock.vertex([x-a+.008-.017*sin(u*PI),y+h*(.5+.5*cos(u*PI)),
        z+b*f+.011*(v-.5)],dark)
    })
  }
  binding(w,x+.007,top+.001,z,a-.025,b-.018,.0019,bronze)
  if(!lite)binding(w,x+.007,top+.001,z,a-.03,b-.024,.001,flax)
  for(const s of sides){
    for(const d of sides){
      const u=x+.006+d*(a-.026),v=z+s*(b-.02)
      stud(w,u,top+.003,v,.006)
      if(!lite)metal.face([u-.019*d,top+.001,v],[u,top+.001,v-.019*s],
        [u+.012*d,top+.001,v-.007*s],[u+.011*d,top+.001,v+.012*s],gold)
    }
    if(small&&s===-1)continue
    block(w,x+a-.013,top+.001,z+s*b*.39,.02,.005,.008,bronze,metal)
    block(w,x+a+.003,y+.008,z+s*b*.39,.003,h-.008,.008,bronze,metal)
    stud(w,x+a-.025,top+.006,z+s*b*.39,.004)
  }
  if(small){
    tallies(w,x,top,z)
    return
  }
  rosette(w,x+.002,top+.001,z,.026,glass)
  const path=[[z+b-.006,.037],[.181,.011],[.205,.003],[.222,.004],[.229,-.026],[.232,-.072]]
  linen.grid(2,path.length-1,(u,v,j,i)=>{
    const [d,k]=path[i]
    linen.vertex([x-.023+.013*u+.007*sin(v*4),k,d],j===1?0x395776:0x857544)
  })
  tassel(w,x-.021,-.07,.232,0x4a6179)
}

// A pair of notched sticks share one loop of cord on the steward's
// account book. Their marks describe no actual payment or sum.
function tallies(w,x,y,z){
  const {rod,lite}=w
  for(const s of sides){
    const u=x+.012*s
    block(w,u,y+.0005,z,.009,.011,.091,s===1?0xcc9652:0xb98646)
    for(const a of [-.059,-.052,-.041,-.034,.039,.057,.067]){
      if(lite&&a===-.052)continue
      rod([u-.009,y+.012,z+a],[u+.003,y+.012,z+a+.002],.0014,dark,.0005,3)
    }
  }
  for(const d of [-.022,-.016,.016,.022]){
    const p=t=>[x+t*.028,y+.014-.013*abs(t)**7,z+d]
    w.cord(lite?4:8,t=>p(t*2-1),.002,flax)
  }
  rod([x-.017,y+.015,z-.021],[x+.013,y+.015,z+.021],.0026,flax)
  stud(w,x+.012,y+.015,z+.022,.004,flax)
}

// Individually pleated purse. A rounded cord runs through the gathers,
// tight around the neck and loose again at the scalloped opening.
function purse(w,x,y,z,colour){
  const {stock,lite,cord,linen}=w
  const shape=[[0,.046],[.011,.068],[.047,.077],[.093,.071],
    [.113,.059],[.128,.033],[.133,.033],[.151,.046],[.163,.057],
    [.161,.047],[.138,.023],[.127,0]]
  const n=lite?16:36
  linen.grid(n,shape.length-1,(u,v,j,i)=>{
    const [height,r]=shape[i],a=tau*u
    const fold=cos(8*a+v*3)+.33*sin(15*a)
    const radius=r*(1+fold*(.038+.104*v))
    const tint=i===8?gold:i<3?dark:colour
    linen.vertex([x+radius*cos(a),y+height+.006*v*sin(9*a),z+.893*radius*sin(a)],
      tint,(.78+.14*fold)*(.61+.57*sin(v*PI)),3*u,v)
  },true)
  const loop=t=>[x+.039*cos(t*tau),y+.131+.002*sin(t*2*tau),z+.036*sin(t*tau)]
  cord(lite?12:25,loop,.004,gold)
  for(const s of sides){
    const tail=t=>[x+s*(.012+.029*t),y+.133-.033*t*t,z+.034+.057*sin(t*PI*.58)]
    cord(lite?5:10,tail,.003,gold)
    tassel(w,...tail(1),colour)
  }
  if(lite)return
  for(let j=0;j<14;j++){
    const a=j*tau/14
    const radius=.077*(1+.062*cos(8*a+.65))
    stud(w,x+radius*cos(a),y+.059+.007*sin(a*5),z+.89*radius*sin(a),.004)
  }
  // Hand stitched seams rising from the darker sole.
  for(const s of sides)for(let j=0;j<5;j++){
    const a=.034+j*.012
    const p=t=>[x+.029*s,y+a+.006*t,z+.064+.003*sin(a*57)]
    w.rod(p(0),p(1),.0013,flax,.0013,3,stock)
  }
}

function dispatches(w){
  const x=end,y=.037,z=.066
  // A tied packet with a folded flap and a second seal in red wax.
  block(w,x,0,z,.084,.008,.096,hide)
  for(let i=0;i<5;i++)block(w,x+.0015*sin(i*4),.008+.0058*i,z+.003*cos(i*6),
    .081,.0056,.093,i%2?0xc2955d:vellum)
  w.stock.face([x-.08,y+.001,z-.093],[x+.08,y+.001,z-.093],
    [x+.014,y+.002,z+.029],[x-.018,y+.002,z+.029],0xe1bd83)
  for(const s of sides){
    const p=[x+.08*s,y+.002,z-.092]
    w.rod(p,[x+.014*s,y+.002,z+.028],.0016,0xb98b54,.001,3)
    const q=[x,y+.004,z+.023]
    const r=[x+.084*s,y+.001,z]
    w.rod(q,r,.0024,0x9a4132)
    w.rod(r,[r[0],.004,z],.0023,0x9a4132)
  }
  rosette(w,x,y+.004,z+.018,.022,0x973122,true)
  purse(w,x,0,-.106,0x45677e)
}

function satchel(w){
  const {stock,glass:metal,lite,rod}=w,x=end
  block(w,x,0,-.027,.089,.149,.121,0x6d4027)
  // Edge binding and the curved flap pulled down by a central tab.
  const profile=[[-.147,.025],[-.155,.141],[-.138,.164],[-.081,.169],
    [-.024,.169],[.044,.165],[.089,.157],[.099,.143],[.104,.115],[.103,.094]]
  const cover=(u,v,d=0)=>{
    const [z,y]=profile[v]
    const bulge=.007*(1-u*u)
    return [x+.091*u,y+(v>6?-.014*u**4:bulge)+d,z+(v>6?bulge+d:0)]
  }
  stock.grid(lite?6:12,profile.length-1,(u,v,j,i)=>{
    stock.vertex(cover(2*u-1,i),0x98633b,.91+.072*cos(u*9))
  })
  for(const s of sides){
    const p=j=>cover(.957*s,j,.001)
    for(let i=1;i<profile.length;i++)rod(p(i-1),p(i),.0026,dark)
    if(!lite&&s===1)for(let i=0;i<18;i++){
      const t=(2*i-17)/19
      rod(cover(t,9,.002),cover(t+.067,9,.002),.0011,flax,.0011,3)
    }
    stud(w,x+s*.063,.083,.105,.0068)
    const loop=t=>[x+.094*s,.119+.017*sin(t*tau),-.011+.018*cos(t*tau)]
    w.cord(lite?7:12,loop,.003,gold)
    block(w,x+.091*s,.057,-.011,.005,.051,.012,hide)
    stud(w,x+.096*s,.071,-.011,.005)
  }
  block(w,x,.02,.11,.016,.09,.004,hide)
  for(const s of sides){
    rod([x+s*.022,.046,.118],[x+s*.022,.075,.118],.003,gold,.003,5,metal)
    rod([x-.022,.061+.015*s,.118],[x+.022,.061+.015*s,.118],.003,gold,.003,5,metal)
  }
  rod([x,.045,.119],[x,.065,.116],.0023,gold,.0018,5,metal)
  for(const y of [.032,.058,.071])w.oval(x,y,.114,.002,.002,.001,dark,5)
  stud(w,x,.088,.117,.005)
  // Strap caught in both brass rings. The loop folds back over the
  // bag. A second pass over the crown lies under the keeper.
  const folds=[[-.094,.12],[-.097,.153],[-.084,.178],[-.052,.184],[.044,.182],
    [.078,.183],[.08,.205],[.048,.211],[-.042,.212],[-.067,.202],[-.058,.192],
    [.048,.191],[.087,.182],[.097,.153],[.094,.12]]
  const point=(j,u)=>{
    const [d,h]=folds[j]
    return [x+d,h,-.012+u*.016+.007*sin(.81*j)]
  }
  stock.grid(3,folds.length-1,(u,v,j,k)=>{
    stock.vertex(point(k,2*u-1),j===0||j===3?dark:hide)
  })
  for(const side of sides){
    for(let j=1;j<folds.length;j++){
      rod(point(j-1,side),point(j,side),.0019,0xc69258,.0019,3)
    }
    const p=s=>[x+.017*s,.214,-.015+side*.019]
    rod(p(-1),p(1),.0024,gold,.0024,5,metal)
    rod(p(1),[x+.017,.176,p(1)[2]],.0024,gold,.0024,5,metal)
  }
  block(w,x-.017,.177,-.015,.007,.038,.02,0x6b402b)
  stud(w,x-.017,.216,-.015,.003)
}

// Folded length with a silk end falling over the front of the seat.
// A row of gold lozenges follows the actual folds, including the turn
// onto the vertical face. Everything below the seat clears its edge.
function mantle(w,x,dye,rich){
  const {linen,lite,rod}=w
  const layers=rich?3:2
  const h=.021
  for(let k=0;k<layers;k++){
    const tint=k===0?0x945434:k===1?0xd9bb80:dye
    block(w,x,k*h,-.004,.095-.004*k,h,.158-.007*k,tint,linen)
  }
  const y=layers*h
  const path=[[-.157,y],[-.144,y+.018],[-.11,y+.021],[-.054,y+.016],
    [.018,y+.012],[.074,y+.017],[.127,y+.013],[.151,y+.007],
    [.167,y*.42],[.18,.009],[.205,.008],[.222,.006],[.228,-.012],
    [.23,-.041],[.231,-.077],[.232,-.109],[.233,-.121],[.233,-.137]]
  function point(u,v,r=0){
    const i=Math.min(path.length-2,Math.floor(v)),t=v-i
    const u1=2*u-1,a=12*u1+.31*v
    const bend=.004*cos(a)+.002*sin(2.1*a)+.0018*sin(6.8*u1)
    const fold=bend+r
    const [z0,y0]=path[i],[z1,y1]=path[i+1]
    const vertical=Math.max(0,Math.min(1,v-10))
    return [x+u1*(.092-.006*sin(v*.41))+.004*sin(a*.47),
      y0+(y1-y0)*t+fold*(1-vertical)+.009*vertical*sin(u1*6),
      z0+(z1-z0)*t+vertical*fold*.59]
  }
  const n=lite?12:31
  // Sample the same triangles as the woven surface. This keeps narrow
  // embroidery on the silk when it follows several successive pleats.
  function silk(u,v){
    const i=Math.floor(u*n),j=Math.floor(v),a=u*n-i,b=v-j
    const p=point(i/n,j),q=point((i+1)/n,j),r=point(i/n,j+1),s=point((i+1)/n,j+1)
    const position=p.map((c,k)=>a+b<=1?
      c*(1-a-b)+q[k]*a+r[k]*b:s[k]*(a+b-1)+q[k]*(1-b)+r[k]*(1-a))
    position[v>11?2:1]+=.0018
    return position
  }
  linen.grid(n,path.length-1,(u,t,j,i)=>{
    const edge=j===1||j===n-1||i===15
    linen.vertex(point(u,i),edge?gold:dye,.89+.13*cos(24*u+.31*i),u*2,t*5)
  })
  for(const i of [14,16])for(let j=0;j<n;j++){
    rod(point(j/n,i,.001),point((j+1)/n,i,.001),.0016,flax,.0016,3,linen)
  }
  for(const i of [3,5,13.38])for(let j=0;j<6;j++){
    const u=(j+1)/7
    // Touching triangles of coloured thread form a border of lozenges.
    for(const side of sides){
      linen.grid(lite?2:5,1,(a,v)=>{
        const p=silk(u+.046*(a*2-1),i+side*v*.38*(1-abs(a*2-1)))
        linen.vertex(p,j%2&&!rich?0xe7c57f:0xf4d599)
      })
    }
    if(!lite){
      const p=silk(u,i)
      p[i>11?2:1]+=.0009
      stud(w,...p,.0022,rich?0x8e3224:glass)
    }
  }
  if(!lite)for(const row of [2.5,5.5,12.78,14.08]){
    for(let j=0;j<27;j++){
      const u=.09+.03*j
      rod(silk(u,row),silk(u+.019,row),.0009,flax,.0009,3,linen)
    }
  }
  for(let j=0;j<n;j++){
    const [a,b,c]=point((j+.5)/n,17)
    rod([a,b,c],[a+.003*cos(j),b-.019+.004*sin(j),c+.001],.002,j%3?flax:dye,.0015,3,linen)
  }
  if(rich)rosette(w,x,y+.021,.012,.026,glass)
}

function orchard(w){
  const {stock,rod,cord,lite}=w,x=-end
  const point=(t,h,r)=>[x+r*.097*cos(t*tau),h,r*.151*sin(t*tau)]
  // Two tones of split willow. Alternating bands pass in front of the
  // stakes on even courses, behind on odd ones.
  const n=lite?12:32,rows=lite?6:13
  stock.grid(n,rows,(u,v,j,k)=>{
    const offset=(j+k)%2?.024:-.024
    const r=.78+v*.22+offset
    stock.vertex(point(u,.002+v*.127,r),k%2?0xae7846:0x946539,
      .61+.39*v+offset*4)
  },true)
  for(let j=0;j<n;j+=2){
    const a=j/n
    rod(point(a,.002,.798),point(a,.128,1.011),.0036,flax)
  }
  for(const [h,r] of [[.009,.81],[.127,1]])cord(n,t=>point(t,h,r),.0066,0xbe9256)
  w.oval(x,.092,0,.091,.027,.141,0x704326,lite?8:15)
  for(let i=0;i<7;i++){
    const a=i*tau/6+PI/2
    const u=i<6?.057*cos(a):.002
    const v=i<6?.099*sin(a):.009
    const y=(i<6?.135:.191)+.003*cos(i*31)
    const r=i===6?.04:.041+.002*sin(i*21)
    // Russet cheeks, a shallow dimple at the stem and a curling leaf.
    const red=i===2?0xa2a135:i%2?0xb42421:0xdb4f2b
    const body=[[0,-.79],[.63,-.71],[.94,-.31],[1,.16],
      [.881,.59],[.502,.806],[.16,.644],[0,.617]]
    stock.grid(lite?6:12,body.length-1,(s,t,j,k)=>{
      const [d,h]=body[k],q=tau*s
      const radius=r*d*(1+.044*sin(q*5+4*i))
      stock.vertex([x+u+radius*cos(q),y+r*h,v+radius*sin(q)],
        k===6?0x9b621f:sin(q+i*4)>.76?0xda9137:red,.65+.63*t+.086*cos(q*3))
    },true)
    const p=[x+u,y+.57*r,v]
    const tip=[x+u+.005*cos(i),y+r*1.025,v+.004]
    rod(p,tip,.0023,dark,.0017,4)
    if(lite||(i%2===0&&i!==6))continue
    stock.grid(2,4,(a,t)=>{
      const d=(a-.5)*.019*sin(t*PI)
      stock.vertex([tip[0]-.023*t*sin(i)+d*cos(i),tip[1]+.003*sin(t*PI)-abs(d)*.42,
        tip[2]+.019*t*cos(i)+d*sin(i)],a===.5?0x889340:0x416237)
    })
  }
  for(const s of sides){
    cord(lite?7:14,t=>[x+s*.092,.125+.065*sin(t*PI),.045*cos(t*PI)],.0054,0x91572e)
  }
}

function beads(w){
  const {lite,rod,oval}=w,x=end
  const n=lite?13:29
  const along=t=>[x+.076*cos(t*tau),.009,.089+.076*sin(t*tau)]
  for(let i=0;i<n;i++){
    const p=along(i/n)
    rod(p,along((i+1)/n),.0017,dark,.0017,3)
    const tone=i%5?0xd6c59a:0x5c7c7a
    oval(...p,.007,.007,.007,tone,lite?4:6)
  }
  rosette(w,x,.002,.164,.017,ruby)
}

export function travelling(T,{site,seed=1,colour=0x733646,trim=gold,tex,lite=false}={}){
  const w=workshop(T,'belongings',seed,lite,tex)
  w.trim=trim
  w.stock.name='Travel goods'
  Object.assign(w.stock.options,{roughness:.55,bumpScale:.00081})
  w.linen.name='Travel fabrics'
  w.linen.options.roughness=.75
  w.glass.name='Clasps and mounts'
  w.glass.options={roughness:.35,metalness:.36,map:w.stock.options.map}
  if(site==='chepstow'){
    casket(w,false)
    dispatches(w)
  }else if(site==='denbigh'){
    ledger(w,-end,0)
    satchel(w)
  }else if(site==='kidwelly'){
    mantle(w,-end,0x455d77,false)
    purse(w,end,0,-.074,colour)
    beads(w)
  }else if(site==='laugharne'){
    orchard(w)
    block(w,end,0,.005,.094,.02,.154,0xc9ac79,w.linen)
    ledger(w,end,.02,true)
  }else if(site==='raglan'){
    casket(w,true)
    mantle(w,end,colour,true)
  }
  const root=w.finish()
  root.name='Travelling effects'
  return {root}
}
