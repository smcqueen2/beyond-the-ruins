import {packs,carts,parties,packLoad,cartLoad,baggage,curtains} from './stud-loads.js'
import {packDetail} from './stud-packs.js'
import {packLead} from './stud-feed.js'
import {trappings} from './trappings.js'
import {reins} from './ridden-tack.js'
import {draught,teamFor} from './draught.js'
import {roadFittings} from './road-fittings.js'

import {benchFor,axleOffset,coachAxles} from './wagon-seat.mjs'
import {cabin} from './wagon-interior.js'

// All dimensions in metres. These are illustrative fittings, without a
// heraldic attribution. The same poll weights hold the bit and moving reins.
const {sin,cos,PI,abs}=Math
const tau=2*PI
const leather=0x523323,dark=0x34241d,buff=0x855737,brass=0xc29b56,iron=0x474643
const linen=0xc3ab7c,oak=0x8c623b,sap=0x996f45,weather=0x604428
const metal=-1.3,hide=-.33
const sides=[-1,1]
function ring(m,bone,x,y,z,r,gauge,colour){
  const count=m.lite?8:14
  const path=Array.from({length:count+1},(_,i)=>[x,y+r*cos(tau*i/count),z+r*sin(tau*i/count)])
  m.cord(bone,colour,path,gauge,gauge,metal,m.lite?4:6)
}

function bridle(m,{body,poll},riding,drawing,halter,site){
  const {cord,grid,vertex,lite}=m
  const [skin,,alloy]=drawing?teamFor(site):[riding?dark:leather,null,0xd4ab61]
  // The narrow bevel is worn lighter than the face. A triangular
  // section on the distance model retains both edges and the underside.
  const lip=lite?[[-1,.66,1.16],[1,.66,.97],[0,-1,.46]]:
    [[-1,0,.55],[-.82,1,1.34],[.82,1,1.05],[1,0,.52],[.72,-1,.39],[-.72,-1,.39]]
  for(const s of sides){
    // Set the outward normal along each turn. Round cords can use
    // parallel transport, but the flat face must follow the skull.
    function strap(path,width){
      let u,v,w
      grid(path.length-1,lip.length,(i,t,a)=>{
        const [x,y,z,nx=1,ny=0,nz=0]=path[i]
        if(a===0){
          const p=path[i-1]||path[i],q=path[i+1]||path[i]
          const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
          // Both mirrored edges meet flush across the entire centre seam.
          u=x===0?0:dy*nz-dz*ny;v=dz*nx-dx*nz;w=dx*ny-dy*nx
          const k=width/Math.hypot(u,v,w)
          u*=k;v*=k;w*=k
        }
        const [r,h,light]=lip[Math.round(a*lip.length)%lip.length],d=.0047*h
        vertex(s*(x+u*r+nx*d),y+v*r+ny*d,z+w*r+nz*d,
          skin,light*(.96+.11*cos(t*13)),h>0?-.48:hide,a,t*2,poll)
      },s<0)
    }
    // Dished collars around the polished buttons. The last pair turns
    // towards the forehead with the browband instead of floating above it.
    function boss(x,y,z,angle,r,small=false){
      const nx=cos(angle),nz=sin(angle)
      const profile=lite?[[1,0,.63],[.82,.42,1.37],[0,.78,1.13]]:
        [[1,-.14,.47],[1,.24,1.42],[.67,.29,.73],[0,.82,1.63]]
      grid(profile.length-1,lite||small?4:8,(i,t,u,a,b)=>{
        const [radius,rise,light]=profile[i]
        const p=r*radius*a,d=r*rise
        vertex(s*(x+nx*d-nz*p),y+r*radius*b,z+nz*d+nx*p,
          alloy,light*(1+.23*b),metal,u,t,poll)
      },s<0)
    }
    // Turn the cheek strap over the poll behind the ear. Bring both
    // halves to the same level at the crest, just below the mane.
    const junction=[.102,1.842,.986,.95,.3]
    strap([[.094,1.439,1.239],[.096,1.464,1.239],[.099,1.492,1.22],
      [.107,1.578,1.165],[.131,1.678,1.094],[.129,1.76,1.047],
      [.115,1.806,1.012],junction,[.085,1.871,.958,.77,.64],
      [.052,1.896,.944,.45,.89],[0,1.904,.943,0,1]],.013)
    strap([junction,[.11,1.847,1.035],[.104,1.852,1.082,.93,0,.38],
      [.076,1.858,1.131,.69,0,.73],[.044,1.863,1.157,.38,0,.92],
      [0,1.866,1.169,0,0,1]],.015)
    strap([[0,1.442,1.159,0,-.51,-.86],[.054,1.455,1.177,.64,-.39,-.66],
      [.09,1.496,1.236],[.075,1.526,1.281,.79,.31,.53],
      [.041,1.542,1.308,.45,.45,.77],[0,1.552,1.32,0,.51,.86]],.014)
    ring(m,poll,.094*s,1.412,1.239,.032,.005,alloy)
    boss(.103,1.492,1.22,0,.011)
    boss(.135,1.698,1.084,0,.011)
    boss(.115,1.847,1.035,.09,.014)
    if(!lite){
      strap([[.13,1.74,1.059],[.146,1.647,1.037],[.099,1.554,1.014,.84,-.54],
        [0,1.524,1.019,0,-1]],.009)
      if(s>0)boss(0,1.866,1.173,PI/2,.008,true)
      boss(.023,1.864,1.167,1.34,.005,true)
      boss(.046,1.863,1.16,1.16,.005,true)
      boss(.078,1.858,1.134,.79,.005,true)
    }
    if(!halter&&!riding&&!drawing){
      const bit=[.11*s,1.414,1.215,1,poll]
      const path=[bit,[.222*s,1.251,.991,1,poll,body,.6],
        [.296*s,1.222,.754],[.323*s,1.27,.434],[.311*s,1.316,.181],
        [.229*s,1.427,.131],[0,1.504,.12]]
      cord(body,leather,path,.007,.009,hide)
    }
  }
}

function girth(m,{body},z){
  // Fit the strap directly between adjacent rib sections. The lower
  // edge curves forward just behind the elbow. Its sides turn under
  // the hide, leaving only a few millimetres above the coat.
  const {ribs,grid,vertex}=m
  const lip=[[-.036,-.003],[-.032,.004],[0,.006],[.032,.004],[.036,-.003]]
  const rows=ribs[0].length-1
  grid(rows,4,(i,t,u)=>{
    const a=t*tau,c=cos(a),s=sin(a)
    const [delta,h]=lip[Math.round(4*u)]
    const at=z+.038*Math.max(0,-c)**2+delta
    let j=1
    while(at>ribs[j][i][2])j++
    const [x,y,start]=ribs[j-1][i],[endX,endY,end]=ribs[j][i]
    const f=(at-start)/(end-start)
    const gain=(.84+.19*c)*(u===.5?.82:1.07)
    vertex(x+(endX-x)*f+s*h,y+(endY-y)*f+c*h,at,leather,gain,hide,u,5*t,body)
  },false,false)
}

function saddlecloth(m,{body},cloth,riding,site,turn){
  const {grid,vertex,cord,lite,oval,plank}=m
  // The cloth hugs the back and hangs clear beneath the knee. Pleats
  // deepen at the hem. A pair of narrow braid rows follow its real edge.
  function cut(t,u,extra=0){
    const z=-.484+.824*t
    const h=1.409+.258*z*z+(z>0?.137*z:0)
    const a=(u-.5)*3.58,c=cos(a),s=sin(a)
    const fold=(.0035*sin(38*t)+.004*cos(23*t+2.2*u))*(1-c)
    // The rump widens again behind the cantle. Keep the hem
    // outside the moving thigh at the corners of the cloth.
    const rear=Math.min(1,Math.max(0,(-z-.222)/.233))
    const x=(.343-.134*z*z+.026*rear*rear+fold+extra)*s*(1-.096*c)
    const y=1.035+c*(h-1.035+extra)+(.029*cos(2*PI*t)-.013*sin(16*t))*(1-c)
    return [x,y,z]
  }
  // The panniers hide the middle of the saddlecloth. Reserve its finer
  // tessellation for a rider, where both draped sides are exposed.
  grid(lite?10:riding?25:19,lite?10:riding?24:19,(_,t,u)=>{
    const [x,y,z]=cut(t,u)
    vertex(x,y,z,cloth,.81+.18*sin(PI*u)+.054*sin(23*t),.14,u*4,t*3,body)
  },true,false)
  grid(8,12,(_,t,u)=>{
    const [x,y,z]=cut(t,u,-.003)
    vertex(x,y,z,cloth,.49,.12,u*4,t*3,body)
  },false,false)
  for(const s of sides){
    for(const e of (lite?[.012]:[.012,.041])){
      const path=Array.from({length:27},(_,i)=>cut(i/26,s<0?e:1-e,.002))
      cord(body,e<.02?linen:brass,path,e<.02?.009:.005,.005,.04)
    }
    const facing=Array.from({length:21},(_,i)=>cut(s<0?0:1,i/20,.002))
    cord(body,linen,facing,.007,.006,.05)
    if(!lite)for(let i=1;i<=13;i++){
      const [x,y,z]=cut(i/14,s<0?.026:1-.026,.004)
      const h=.009
      cord(body,brass,[[x,y-h,z,.15],[x+.002*s,y,z],[x,y+h,z,.15]],.004,.009,.06,4)
    }
  }
  girth(m,{body},.144)
  const seat=[
    [-.248,1.407,0],[-.248,1.444,.142],[-.225,1.547,.164],[-.204,1.596,.163],
    [-.18,1.592,.15],[-.138,1.518,.151],[-.074,1.492,.147],
    [0,1.49,.134],[.082,1.498,.115],[.145,1.535,.112],
    [.178,1.579,.097],[.205,1.594,.102],[.232,1.53,.12],[.248,1.47,.143],[.248,1.407,0]
  ]
  grid(seat.length-1,lite?8:16,(i,t,u,s,c)=>{
    const [z,h,w]=seat[i]
    vertex(w*s,1.359+(h-1.359)*(.5+.5*c),z,leather,.8+.16*c,hide,u*3,t,body)
  },true)
  for(const s of sides){
    const flank=seat.map(([z,y,w])=>[s*w*.936,1.357+(y-1.357)*.69,z])
    cord(body,buff,flank,.008,.008,hide)
    if(!riding)continue
    // Follow the boot's slight toe-out at the ball of the foot.
    const a=s*.336
    cord(body,dark,[[s*.122,1.462,.06],[s*.229,1.354,.096],
      [s*.328,1.196,.143],[s*.366,1.024,.179],[s*.36,.96,.181]],.012,.023,hide)
    cord(body,iron,[[a-.069,.812,.18],[a-.065,.919,.18],[a-.032,.964,.18],
      [a+.032,.964,.18],[a+.065,.919,.18],[a+.069,.812,.18]],.008,.009,metal)
    plank(body,iron,[a-.074,.808,.18],[a+.074,.808,.18],.061,.014,metal)
    plank(body,0x68655c,[a-.074,.811,.209],[a+.074,.811,.209],.006,.008,metal)
    plank(body,buff,[a+.023*s,.971,.18],[a+.023*s,1.012,.177],.028,.025,hide)
    if(!lite){
      oval(body,brass,a+.037*s,.99,.177,.004,.006,.006,metal,0,6)
      for(const f of sides)plank(body,0x918977,[a+.038*f,.811,.211],[a+.059*f,.811,.211],.004,.004,metal)
    }
    for(let j=0;j<3;j++)oval(body,brass,.209*s,1.387,.074+j*.021,.009,.011,.011,metal,0,6)
  }
  if(riding&&site)trappings(m,body,cut,site,turn,cloth)
}

function sack(m,b,x,y,z,r,h,colour){
  const {grid,vertex,lite,cord}=m
  const profile=[[0,.12],[.011,.76],[.057,.93],[.173,1.012],[.37,1.05],[.58,1.012],[.713,.936],[.839,.693],[.91,.279],[.94,.222],[.985,.336],[1,.35],[.995,.191],[.97,0]]
  const phase=9*x+13*z
  function skin(i,a){
    const [v,w]=profile[i],crease=sin(9*a+3*v+phase)*v*v+.43*cos(5*a+v*17)
    const k=r*w*(1+.108*crease)
    return [x+k*sin(a)+.022*v*v,y+v*h+.009*crease,z+k*cos(a),crease]
  }
  grid(profile.length-1,lite?10:24,(i,t,u)=>{
    const [px,py,pz,crease]=skin(i,tau*u)
    vertex(px,py,pz,colour,.59+.37*t+.169*crease,.22,u*4,t*2,b)
  })
  if(!lite)for(const s of sides){
    const edge=profile.slice(1,-3).map((_,i)=>skin(i+1,s*1.57-.169).slice(0,3))
    cord(b,0x8f7650,edge,.004,.005,.15,4)
  }
  const path=Array.from({length:15},(_,i)=>[x+.02+.265*r*sin(tau*i/14),y+.935*h,z+.265*r*cos(tau*i/14)])
  cord(b,weather,path,.011,.009)
  const k=x+.022+.26*r
  cord(b,weather,[[k,y+.934*h,z],[k+.022,y+.911*h,z],[k+.051,y+.845*h,z+.023,.32]],.008,.007,.12,5)
}
function panniers(m,{body},site,cloth){
  const {cord,plank,lite}=m
  for(const s of sides){
    const x=.41*s
    plank(body,weather,[x,1.072,-.227],[x,1.072,.216],.317,.033)
    const kind=packs[site]?.[s>0?0:1]
    const woven=kind&&!['linen','wool','grain','fittings','chest','bedroll'].includes(kind)
    if(kind&&kind!=='grain')packLoad(m,body,x,kind,cloth)
    else sack(m,body,x,1.089,.012,.124,.503,s>0?0xb2946b:linen)
    for(const f of sides)plank(body,weather,[x+.126*s,1.048,.201*f],[x+.148*s,1.32,.201*f],.039,.036)
    for(let i=0;i<(woven?2:5);i++){
      const y=1.097+i*.05
      plank(body,i%2?oak:sap,[x+.153*s,y,-.24],[x+.153*s,y,.23],.026,.041)
      for(const f of sides)plank(body,oak,[x-.119*s,y,.226*f],[x+.159*s,y,.226*f],.024,.045)
    }
    for(const f of sides){
      const z=f*.164
      cord(body,leather,[[0,1.572,z],[s*.254,1.509,z],[x+.18*s,1.32,z],
        [x+.18*s,1.079,z],[x-.109*s,1.071,z]],.011,.026,hide)
      if(!lite)ring(m,body,x+.193*s,1.296,z,.023,.005,brass)
    }
  }
  if(packs[site])packDetail(m,body,site)
}

// A two-end skin runs from the moving bit ring to the coil in the
// groom's hand. In a stall, pass over the top rail before descending.
function lead(m,{poll,grip}){
  const {x,y,z}=grip.position
  const stall=abs(x)>1.12,side=Math.sign(x)
  const path=Array.from({length:17},(_,i)=>{
    const t=i/16,f=1-t
    const bow=stall?.139*sin(PI*t)*t*2-.045*sin(t*tau):-.104*sin(PI*t)
    return [.114*side*f+x*t,1.407*f+y*t+bow,1.257*f+z*t+.047*sin(t*PI),1,poll,grip,t]
  })
  m.cord(poll,0xa37e4c,path,.0095,.0095,.23)
  if(!m.lite){
    const twist=path.map(([x,y,z,...rest],i)=>[x,y+.008*sin(i*2),z+.008*cos(i*2),...rest])
    m.cord(poll,0xc39a60,twist,.003,.003,.13,4)
  }
  m.oval(poll,0x8f6a3e,.113*side,1.407,1.257,.016,.018,.022,.21)
  m.oval(grip,0x997346,x,y,z,.013,.018,.019,.21)
}

export function equipment(m,bones,mode,cloth,random,site,turn){
  const riding=mode==='mount',drawing=mode==='cart'||mode==='carriage'
  const led=mode==='pack'&&bones.grip
  if(riding||drawing||mode==='pack'||bones.grip)bridle(m,bones,riding,drawing,mode==='idle'||led,site)
  if(riding)bones.reins=reins(m,bones,turn)
  if(led)packLead(m,bones)
  else if(bones.grip&&!bones.feed)lead(m,bones)
  if(riding||mode==='pack')saddlecloth(m,bones,cloth,riding,site,turn)
  if(mode==='pack')panniers(m,bones,site,cloth)
  return drawing?vehicle(m,bones,mode==='carriage',cloth,random,site):[]
}

// Collar and traces take the two shafts outside both flanks. The body
// end of a strap breathes with the horse, the other rides on the frame.
function harness(m,{body,frame},deck,site){
  const [skin,facing,alloy]=teamFor(site)
  const {cord,plank,oval}=m
  girth(m,{body},.072)
  const spans=m.lite?20:28
  const loop=Array.from({length:spans+1},(_,i)=>{
    const a=tau*i/spans
    return [.273*sin(a)*(1-.092*cos(a)),1.264+.332*cos(a),.637-.14*cos(a)]
  })
  cord(body,weather,loop,.057,.061,.26)
  cord(body,facing,loop.map(([x,y,z])=>[x*1.092,y,z+.045]),.027,.029,hide)
  for(const s of sides){
    const x=s*.438
    plank(frame,oak,[x,.711,deck],[x,1.045,.42],.072,.08)
    plank(frame,iron,[x,1.022,.263],[x,1.046,.429],.084,.091,metal)
    oval(frame,brass,x+s*.043,1.025,.311,.013,.018,.019,metal,0,6)
    cord(body,leather,[[s*.285,1.196,.688],[s*.363,1.138,.527],
      [x,1.045,.374,1,frame],[x,.988,.314,1,frame]],.02,.04,hide)
    ring(m,frame,x+s*.047,1.018,.353,.056,.009,alloy)
    const path=[[0,1.43,.073],[s*.235,1.343,.084],[s*.346,1.219,.091],
      [x+s*.052,1.038,.074,1,frame],[x+s*.049,.949,.065,1,frame],
      [x-s*.054,.94,.056,1,frame],[s*.335,1.086,.088]]
    cord(body,buff,path,.014,.037,hide,6,[1,0,0])
    cord(body,leather,[[s*.294,1.234,.675],[s*.369,1.017,.097],
      [s*.388,.974,-.531],[s*.454,.899,-1.017,1,frame],
      [s*.488,.748,deck+.159,1,frame]],.016,.018,hide)
    // Breeching passes around the rump below the dock.
    cord(body,dark,[[s*.439,.968,-.137],[s*.364,.975,-.29],[s*.342,.984,-.55],
      [s*.29,.997,-.773],[s*.216,1.013,-.859],[s*.112,1.031,-.912],[0,1.043,-.933]],.014,.029,hide)
    cord(body,leather,[[0,1.457,-.526],[s*.157,1.414,-.536],[s*.289,1.29,-.543],[s*.34,1.123,-.555],[s*.344,.968,-.55]],.011,.024,hide)
    cord(frame,skin,[[s*.455,1.124,-.356],[s*.442,.935,-.36],[s*.462,.902,-.4]],.01,.016,hide)
  }
}

function wheelPair(m,{frame},z,r){
  const {grid,vertex,cord,plank,bone,lite}=m
  // Seat the entire axle on the crossfall while only the wheels roll.
  const seat=bone('Axle seat',0,0,0,frame)
  const x=axleOffset,axle=bone('Rolling axle',0,r,z,seat)
  plank(seat,weather,[-.87,r,z],[.87,r,z],.107,.108)
  for(const s of sides){
    const centre=x*s
    // The iron tyre wraps six wooden felloes around the spoke ends.
    // Keep the iron tyre profile and merge the inner lip of the
    // wooden felloes to leave room for straps and loading details.
    const section=[[-.047,r-.089,oak],[-.053,r-.021,sap],
      [-.055,r-.019,iron],[-.055,r-.003,iron],[-.047,r,iron],[.047,r,iron],
      [.055,r-.003,iron],[.055,r-.019,iron],[.053,r-.021,sap],
      [.047,r-.089,oak],[-.047,r-.089,oak]]
    grid(lite?24:44,section.length-1,(_,t,u)=>{
      const [dx,rad,colour]=section[Math.round(u*(section.length-1))]
      const a=t*tau
      const light=.88+.095*sin(t*31)+.056*cos(a*3)
      vertex(centre+dx,r+rad*cos(a),z+rad*sin(a),colour,light,colour===iron?metal:.15,u*2,t*7,axle)
    },true)
    for(let i=0;i<12;i++){
      const a=tau*i/12
      const p=(d,k)=>[centre,r+d*cos(a),z+d*sin(a),k]
      cord(axle,i%2?oak:sap,[p(.047,1.13),p(.172,.96),p(r-.08,.67)],.026,.033,.17,lite?4:6)
    }
    const hub=(start,end,w,colour)=>cord(axle,colour,[[centre+s*start,r,z,.01],
      [centre+s*start,r,z],[centre+s*end,r,z],[centre+s*end,r,z,.01]],w,w,
      colour===iron?metal:.1,lite?6:12,[0,1,0])
    hub(-.142,.135,.106,weather)
    hub(.069,.112,.112,iron)
    hub(.135,.172,.039,iron)
    plank(axle,iron,[s*.963,r-.067,z],[s*.963,r+.067,z],.017,.026,metal)
    if(!lite)for(let i=0;i<6;i++){
      const a=i*tau/6
      const p=d=>[centre,r+d*cos(a),z+d*sin(a)]
      cord(axle,weather,[p(r-.088),p(r-.018)],.054,.004,.05)
      m.oval(axle,iron,centre+.052*s,r+(r-.051)*cos(a+.08),z+(r-.051)*sin(a+.08),.007,.012,.012,metal,0,4)
    }
  }
  return {z,r,x,axle,seat}
}

function barrel(m,b,x,y,z,r,h){
  const {grid,vertex,lite}=m
  const hoops=[.056,.265,.753,.938]
  const staves=lite?12:22
  for(let j=0;j<staves;j++){
    grid(7,2,(_,t,u)=>{
      const a=tau*(j+.012+.976*u)/staves
      const w=r*(.879+.12*sin(t*PI))
      vertex(x+w*sin(a),y+t*h,z+w*cos(a),oak,.78+.166*cos(4.1*j)-.13*abs(u-.5),2,u*.42,t*1.44,b)
    },false,false)
  }
  for(const t of hoops){
    grid(3,staves,(_,v,u,s,c)=>{
      const a=t+.055*(v-.5),w=r*(.877+.12*sin(a*PI)+.033*sin(v*PI))
      vertex(x+w*s,y+h*a,z+w*c,iron,.91+.081*s,metal,u,v,b)
    })
  }
  grid(1,staves,(_,t,u,s,c)=>{
    vertex(x+t*r*.885*s,y+h*.992,z+t*r*.885*c,sap,.92-.146*t,2,t*s,t*c,b)
  },true)
  if(!lite){
    for(let i=-2;i<=2;i++){
      const d=(i+.21)*r*.318,w=Math.sqrt((.847*r)**2-d*d)
      m.cord(b,weather,[[x+d,y+h*.992,z-w],[x+d,y+h*.992,z+w]],.0025,.0025,0,4)
    }
    m.oval(b,weather,x+r*.45,y+h*.992,z+r*.31,.025,.006,.025,.16)
  }
}

// The load is tied to iron rings on each side. Give the lashing an
// actual contact on both barrel lids and each shoulder of the flax sacks.
function cargo(m,{frame},cloth,rolls){
  const {cord,oval,lite}=m
  const rope=0xb69863
  barrel(m,frame,-.276,.829,-3.294,.263,.69)
  barrel(m,frame,.265,.829,-3.31,.248,.615)
  for(const s of sides){
    sack(m,frame,.257*s,.827,-2.72,.231,.556,linen)
    sack(m,frame,.25*s,.827,-2.136,.226,.708,s>0?0xb39769:linen)
  }
  if(rolls){
    for(let i=0;i<2;i++){
      const z=-2.592-i*.261
      const bundle=[[-.455,1.416,z,.05],[-.451,1.416,z,.98],[-.327,1.416,z,1.04],
        [.216,1.416,z,.97],[.434,1.416,z],[.436,1.416,z,.01]]
      cord(frame,i===0?cloth:linen,bundle,.121,.122,.155,lite?10:18,[0,1,0])
      for(const d of [-.298,.27]){
        const band=Array.from({length:15},(_,j)=>[d,1.416+.123*sin(j*tau/14),z+.127*cos(j*tau/14)])
        cord(frame,weather,band,.016,.008,.18)
      }
    }
  }else sack(m,frame,.024,1.178,-2.671,.193,.552,0xb89f70)
  for(const s of sides)for(const rear of [false,true]){
    const x=s*.665,z=rear?-3.36:-2.011
    oval(frame,iron,x*.944,.914,z,.032,.021,.021,metal,0,6)
    ring(m,frame,x,.902,z,.043,.007,iron)
    const path=[[x,.936,z],[x,1.294,z],[x,1.372,z],[x*.929,1.391,z]]
    if(rear){
      const h=s>0?1.452:1.523
      path.push([.47*s,h,-3.36],[.196*s,h,-3.354],[0,1.496,-3.346])
    }else path.push([.419*s,1.413,z],[.257*s,1.462,z],[0,1.451,z])
    cord(frame,rope,path,.012,.012,.22)
    if(lite)continue
    const knot=Array.from({length:18},(_,j)=>[x+.017*sin(j*1.17),.933+.0043*j,z+.017*cos(j*1.17)])
    knot.push([x*1.036,.938,z-.013],[x*1.033,.837,z-.06,.51])
    cord(frame,rope,knot,.008,.008,.21,5)
  }
}

// A covered travelling wagon, with raised benches and a bowed fabric
// tilt over an open body. The valance follows the same sag as the roof.
function canopy(m,{frame},front,rear,cloth,party,seat){
  const {grid,vertex,cord,plank,lite}=m
  const [roof,lining,skirt,edgeDye,count]=party||[cloth,cloth,cloth,brass,4]
  // A laced-up side panel gives the occupied end an outward view.
  // Follow the same scallop at bow feet, ties, valances and roof edge.
  const high=seat?seat.z+(seat.dir>0?.492:.231):0
  const arch=z=>seat ? .337*Math.exp(-(((z-high)/.596)**4)) : 0
  const over=(t,u)=>{
    const a=(u-.5)*PI
    const z=rear-.076+(front-rear+.152)*t
    const drape=.041*sin(PI*count*t)**2
    return [.671*sin(a),1.873+.481*cos(a)-drape+.009*sin(a*29)+arch(z)*(1-cos(a)),z]
  }
  const panels=count*(lite?4:8)
  for(const outside of [true,false])grid(panels,lite?12:24,(_,t,u)=>{
    const [x,y,z]=over(t,u)
    const light=(outside?.89:.43)+.13*cos((u-.5)*PI)+.036*sin(29*PI*u)
    const hem=party&&Math.abs(t*count-Math.round(t*count))<.01
    const dye=party&&!outside&&Math.abs(u-.5)>.42?skirt:outside?roof:lining
    vertex(x,y,z,dye,hem?light*.68:light,.24,u*6,t*7,frame)
  },outside,false)
  for(let i=0;i<=count;i++){
    const t=i/count
    const n=party?(lite?12:18):22
    const bow=Array.from({length:n+1},(_,j)=>over(t,j/n))
    cord(frame,i===0||i===count?brass:buff,bow,.021,.024,hide,party?(lite?4:5):6,[0,0,1])
    for(const s of sides){
      const x=.644*s,z=bow[0][2]
      plank(frame,weather,[x,.838,z],[.671*s,1.882+arch(z),z],.053,.061)
      if(i===0||i===count)continue
      cord(frame,brass,[[.676*s,1.832+arch(z),z],[.676*s,1.676+arch(z),z,.1]],.026,.026,.1)
    }
  }
  for(const s of sides){
    const x=s*.677
    const band=[]
    for(const outside of [true,false])grid(2,panels,(_,t,u)=>{
      const [,y,z]=over(u,s>0?1:0)
      const a=PI*u*count
      // Lift the scallops above the side opening beside the guest.
      const raised=arch(z)/.337
      const edge=y-(.102-.074*raised)-(.076-.055*raised)*sin(a)**2
      if(t===0&&outside)band.push([x,edge,z])
      vertex(x-.006*s*t,edge+t*(y-edge+.009),z,skirt,(outside?.85:.47)+.1*t,.27,t,u*6,frame)
    },outside===(s>0),false)
    cord(frame,edgeDye,band,.013,.012,.16)
    if(party)continue
    for(const f of sides){
      const z=f>0?front+.056:rear-.056
      const a=[x*.92,1.31,z-.046*f],b=[x*.98,1.846,z]
      const path=[b,[x,1.61,z-.081*f,.57],a]
      cord(frame,cloth,path,.047,.137,.22,8)
      if(!lite)for(let j=0;j<5;j++){
        const d=(j-2)*.042
        cord(frame,cloth,[[x,1.842,z+d],[x*1.036,1.618,z-.08*f+.44*d],[x*.984,1.33,z-.046*f+d]],.022,.026,.245,5)
      }
      cord(frame,brass,[[x*1.052,1.61,z-.17*f],[x*1.052,1.61,z]],.009,.021,.08)
    }
  }
  if(party){
    baggage(m,frame,party,front,rear,cloth)
    curtains(m,frame,party,front,rear,arch)
    cabin(m,frame,seat,party,front,rear,arch)
    return
  }
  for(const z of [front-.351,rear+.351]){
    plank(frame,weather,[-.585,1.065,z],[.585,1.065,z],.447,.206)
    plank(frame,linen,[-.585,1.194,z],[.585,1.194,z],.43,.06)
  }
}

function vehicle(m,bones,covered,cloth,random,site){
  const party=parties[site],trimDye=party?.[3]??brass
  const {frame}=bones,{plank,oval,lite}=m
  const front=-1.588,rear=covered?-4.269:-3.742
  const wheels=covered?coachAxles.map(([z,r])=>wheelPair(m,bones,z,r)):[wheelPair(m,bones,-2.73,.607)]
  harness(m,bones,front,site)
  bones.draught=draught(m,bones,site)
  for(const {z,r} of wheels){
    plank(frame,weather,[-.634,.694,z],[.634,.694,z],.169,.112)
    for(const s of sides){
      plank(frame,dark,[.444*s,r,z],[.444*s,.719,z],.151,.142)
      plank(frame,iron,[.502*s,r-.046,z],[.502*s,.752,z],.039,.072,metal)
    }
  }
  for(let j=0;j<8;j++){
    const x=.155*(j-3.5)
    plank(frame,oak,[x,.791,rear],[x,.791,front],.15,.073,.12,.84+.21*random())
  }
  for(const s of sides){
    const x=s*.607,z=s>0?front:rear
    plank(frame,weather,[.452*s,.723,front],[.452*s,.723,rear],.107,.116)
    for(let j=0;j<4;j++){
      const y=.884+.126*j,colour=covered?cloth:(j%2?sap:oak)
      plank(frame,colour,[x,y,rear],[x,y,front],.051,.114,.18,.88+.2*random())
      plank(frame,colour,[-.613,y,z],[.613,y,z],.055,.115,.21,.88+.2*random())
    }
    plank(frame,weather,[x,1.344,rear-.043],[x,1.344,front+.043],.086,.07)
    for(let i=0;i<5;i++){
      const u=i/4,p=rear+(front-rear)*u
      plank(frame,weather,[.647*s,.726,p],[.647*s,1.395,p],.045,.076)
      if(!lite)for(const y of [.882,1.273])oval(frame,iron,.671*s,y,p,.011,.017,.017,metal,0,party?4:6)
      if(covered&&i>0){
        for(const y of [.84,1.294])plank(frame,brass,[.635*s,y,p-(front-rear)/4],[.635*s,y,p],.023,.022,metal)
        const centre=p-(front-rear)/8
        const style=party?.[6]
        const motif=style==='round'?Array.from({length:13},(_,j)=>[.134*sin(j*tau/12),.134*cos(j*tau/12)]):
          style==='bar'?[[-.241,0],[-.116,0],[0,.073],[.116,0],[.241,0]]:
          [[0,.156],[.164,0],[0,-.156],[-.164,0],[0,.156]]
        const line=motif.map(([a,b])=>[.644*s,1.061+b,centre+a])
        m.cord(frame,trimDye,line,.012,.017,.12,lite||party?4:6,[1,0,0])
        oval(frame,brass,.639*s,1.061,centre,.021,.055,.055,metal,0,party?(lite?4:8):(lite?6:10))
      }
    }
  }
  if(covered)canopy(m,bones,front,rear,cloth,party,benchFor(site))
  else{
    const rolls=random()>.48
    const bays=carts[site]
    if(bays){
      cartLoad(m,frame,cloth,bays[0],false,sack,barrel)
      cartLoad(m,frame,cloth,bays[1],true,sack,barrel)
    }else cargo(m,bones,cloth,rolls)
  }
  roadFittings(m,frame,site,cloth)
  return wheels
}
