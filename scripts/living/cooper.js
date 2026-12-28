import {workshop,tau,sides} from './trade-workshop.js'
import {catchFish} from './trade-fish.js'
import {band,vessels,vessel} from './cooper-vessel.js'

const {sin,cos,PI}=Math
const ash=0xd2a268,split=0xb87b43,bark=0x70452c,iron=0x4b4540,steel=0xaaa797,flax=0xe5c297

// Opaque furniture and wares use the workshop's existing two batches.
// The loose shadows follow the terrain in the same frame as the feet.
function shade(T,lite,ground){
  const xyz=[],ink=[],indices=[]
  function stamp(x,z,rx,rz,alpha,h){
    const base=xyz.length/3,n=lite?3:6
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const a=2*i/n-1,b=2*j/n-1
      const u=x+a*rx,v=z+b*rz
      xyz.push(u,h===undefined?ground(u,v)+.008:h+.0014,v)
      ink.push(.011,.006,.002,alpha*Math.max(0,1-a*a-b*b)**1.54)
      if(i&&j){
        const k=base+j*(n+1)+i
        indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
      }
    }
  }
  function add(root){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(ink,4))
    g.setIndex(indices)
    const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,
      polygonOffset:true,polygonOffsetFactor:-1})
    const contact=new T.Mesh(g,material)
    contact.name='Bench and tool contacts'
    root.add(contact)
  }
  return {stamp,add}
}

function trestle(w,x,width,y,rear,front){
  const {beam,rod,ground,stamp,rand,lite}=w
  const depth=front-rear,mid=(front+rear)/2
  const span=width*.5-.106
  for(const s of sides){
    const u=x+s*span
    for(const t of sides){
      const z=mid+t*(depth*.5-.113)
      const a=u+.024*s,b=z+.042*t
      beam([a,ground(a,b)-.009,b],[u,y-.038,z],.083,.084,.91)
      if(y>.44)beam([u,y-.352,z],[u-s*.153,y-.105,z],.043,.047,.85)
      stamp(a,b,.117,.116,.77)
    }
    beam([u,y-.093,rear+.015],[u,y-.093,front-.014],.092,.087,.85)
    if(y>.44){
      beam([u,.136,rear+.023],[u,.136,front-.022],.071,.08,.88)
      const p=x+s*(span+.081)
      beam([p,.087,mid],[p-.006*s,.202,mid],.027,.033,1,split)
    }
  }
  beam([x-width/2+.019,.131,mid],[x+width/2-.019,.131,mid],.082,.072,.86)
  const count=4
  for(let i=0;i<count;i++){
    const z=rear+(i+.5)*depth/count
    beam([x-width*.5+rand(-.008,.008),y-.031,z],[x+width*.5+rand(-.008,.008),y-.031,z],depth/count-.003,.062)
    if(!lite)for(const s of sides){
      const p=x+span*s
      rod([p,y-.008,z],[p,y+.0015,z],.009,bark,.008,7)
    }
  }
  stamp(x,mid,.52*width,.5*depth+.068,.57)
}

// Short curved drawknife with tangs running through both handles.
function drawknife(w,x,y,z){
  const {stock,rod,stamp,lite}=w
  const apex=t=>z+.031*sin(PI*t)
  stock.grid(lite?4:12,3,(t,u,j,i)=>{
    stock.vertex([x-.146+.292*t,y+.006+.004*sin(PI*u),apex(t)+.047*u],
      i===3?steel:iron,i===2?.67:1)
  })
  for(const s of sides){
    const p=x+.144*s
    rod([p,y+.008,z+.03],[p+.055*s,y+.012,z-.025],.009,iron)
    rod([p+.052*s,y+.015,z-.022],[p+.069*s,y+.019,z-.123],.013,bark,.021,8)
    rod([p+.052*s,y+.015,z-.022],[p+.056*s,y+.015,z-.041],.015,steel)
    stamp(p+.061*s,z-.072,.036,.083,.66,y)
  }
  stamp(x,z+.042,.207,.069,.67,y)
}

// A pair of dividers laid open on the tool board.
function dividers(w,x,y,z){
  const {rod,oval,stamp}=w
  for(const s of sides){
    rod([x,y+.017,z],[x+s*.072,y+.006,z+.173],.01,iron,.006)
    rod([x+s*.072,y+.006,z+.173],[x+s*.086,y+.002,z+.211],.006,steel,.001)
  }
  oval(x,y+.018,z,.021,.012,.021,iron,8)
  oval(x,y+.029,z,.009,.005,.009,0xd2a764,6)
  stamp(x,z+.089,.118,.158,.45,y)
}

function billets(w,x,y,z,length,count){
  const {beam,cord,stamp}=w
  for(let i=0;i<count;i++){
    const u=x+.068*(i%3-1),h=y+.014+.027*Math.floor(i/3)
    const v=z+.009*cos(i*11)
    beam([u,h,v],[u+.014*sin(3*i),h,v+length],.067,.028,1,i%2?0xc08f5a:0xe9c689)
    if(!w.lite)beam([u-.017,h+.011,v+.01],[u-.012,h+.014,v+length-.013],.004,.002,1,ash)
  }
  const top=y+.027*Math.ceil(count/3)
  for(const d of [.081,length-.063]){
    for(let i=-1;i<=1;i++){
      const v=z+d+i*.011
      cord(4,t=>{
        const j=Math.round(4*t)
        return [x+(j===1||j===2?.112:-.112),j===1||!j||j===4?y+.003:top+.004,v]
      },.005,flax)
    }
  }
  stamp(x,z+length/2,.184,length*.67,.78,y)
}

function pail(w,spec){
  const y=spec.foot
  trestle(w,0,1.462,y,-.136,.602)
  billets(w,.482,y,-.057,.41,6)
  drawknife(w,-.064,y,.488)
  dividers(w,-.488,y,-.02)
  // Two smaller iron hoops wait for the next pail.
  for(let i=0;i<2;i++)band(w,-.502,y+i*.03,.383,.128,.128,.03,-.93+i*.42,.86)
  w.stamp(-.502,.383,.186,.188,.57,y)
  w.stamp(-.067,.14,.296,.27,.93,y)
}

function cask(w,spec){
  const {beam,ground,stamp,rod,cord,lite}=w
  const y=spec.foot
  // Heavy sleepers hold the cask while the cooper beds its head.
  for(const s of sides){
    const x=spec.x+.208*s
    beam([x,.083,-.139],[x,.083,.456],.116,.187,.87)
    stamp(x,.146,.207,.362,.76)
    for(const z of [-.042,.327])rod([x,y-.007,z],[x,y+.003,z],.013,iron)
  }
  for(let i=0;i<4;i++){
    const z=-.072+.146*i
    beam([-.437,y-.046,z],[.302,y-.046,z],.143,.092,1.02)
  }
  stamp(spec.x,.141,.344,.328,.84,y)
  // Spare heading strips and a gimlet on the stool.
  trestle(w,.636,.556,.528,-.086,.558)
  billets(w,.552,.528,-.041,.381,5)
  drawknife(w,.631,.528,.466)
  rod([.765,.544,.037],[.774,.545,.236],.009,iron,.006)
  rod([.701,.544,.044],[.829,.544,.032],.015,bark,.015,9)
  cord(lite?8:19,t=>[.774+.008*cos(10*PI*t),.545+.008*sin(10*PI*t),.232+.06*t],.004,steel)
  stamp(.769,.15,.054,.181,.53,.528)
  const x=-.707,z=.198,base=ground(x,z)
  for(let i=0;i<2;i++)band(w,x,base-.002+i*.044,z,.20,.20,.044,.29+i*.56,.94)
  // A second cask is at the setting-up stage. Start the staves on
  // the back arc, keeping both ends of each inside the truss hoop.
  const point=(a,r,h)=>[x+r*sin(a),base+h,z-r*cos(a)]
  for(let i=-4;i<=4;i++){
    const a=i*.361,h=.453+.041*sin(i*3)
    const shade=1.28+.197*cos(7*i)
    function edge(u,v,d=0){
      const r=.188+.021*v+.017*sin(PI*v)+.002*sin(PI*u)
      return point(a+(u-.5)*.358,r-d,h*v-.004)
    }
    for(const d of [0,.022])w.stock.grid(lite?2:4,3,(u,v)=>{
      const side=sin(PI*u)
      w.stock.vertex(edge(u,v,d),split,shade*(.38+.71*side)*(.69+.31*v))
    })
    w.stock.grid(3,1,(u,v)=>w.stock.vertex(edge(u,1,.022*v),ash,.91))
    if(i===-4||i===4)w.stock.grid(1,3,(u,v)=>w.stock.vertex(edge(i>0?1:0,v,.022*u),ash,.83))
  }
  for(let i=0;i<3;i++)cord(lite?11:24,t=>point((t-.5)*3.27,.219,.314+i*.01),.005,flax)
  cord(6,t=>[x+.224-.448*t,base+.321-.037*sin(PI*t),z+.021],.009,flax)
  stamp(x,z,.265,.263,.47)
}

function carrier(w,spec,colour){
  const {beam,lite,stamp,stock}=w,y=spec.foot
  trestle(w,0,1.748,y,-.126,.516)
  drawknife(w,-.049,y,.386)
  dividers(w,-.639,y,-.011)
  stamp(spec.x,.113,.426,.238,.89,y)
  // The first delivery waits in a separate slatted tray beyond the
  // repair. The two colours echo the existing fishmonger's stock.
  const x=.602,z=.179
  for(let j=-1;j<=1;j++)beam([x+j*.111,y+.015,z-.22],[x+j*.111,y+.015,z+.22],.108,.03)
  for(const sign of sides){
    const u=x+sign*.172
    beam([u,y+.048,z-.221],[u,y+.048,z+.221],.021,.086)
    beam([x-.165,y+.046,z+sign*.217],[x+.165,y+.046,z+sign*.217],.018,.078)
  }
  stock.grid(lite?6:12,10,(u,v,j,i)=>{
    const rise=.003*cos(i*4+u)+.002*sin(j*7+v)
    stock.vertex([x+.313*(u-.5),y+.035+rise,z+.411*(v-.5)],i===1||i===9?colour:flax,.86)
  })
  for(const s of sides){
    const a=x+s*.073
    catchFish(w,{x:a,z,y:y+.037,length:.348,reverse:s<0,type:s<0?'olive':'gold',bend:.004,skew:.007})
    stamp(a,z,.081,.19,.66,y+.039)
  }
  stamp(x,z,.232,.294,.9,y)
  towel(w,x,y,colour)
  for(let i=0;i<3;i++)band(w,-.641,y+.021*i,.326,.104,.103,.021,1+i*.31,.93)
  stamp(-.641,.326,.16,.17,.63,y)
}

// A spare strip of striped linen slips out under the tray's near rail.
function towel({stock,lite},x,y,dye){
  const width=lite?10:25
  const fold=[[.398,0],[.493,.003],[.511,.002],[.522,-.018],[.527,-.086],
    [.537,-.145],[.542,-.169],[.544,-.184],[.544,-.2],[.545,-.208],[.545,-.226]]
  stock.grid(width,fold.length-1,(u,v,j,i)=>{
    const [z,h]=fold[i]
    const ripple=.012*cos(27*u+v)+.006*sin(54*u-v)
    const low=Math.max(0,v-.25)
    const col=i===6||i===8?dye:i===10?0xccac7d:0xe3c894
    const drop=low*(.021*sin(5*u)+.009*cos(16*u)+.005*sin(28*u))
    stock.vertex([x+.36*(u-.5)+.025*low,y+.003+h+drop,z+ripple*low],col,.83+11*ripple)
  })
}

// Plane curls and chips fall onto the paving in the open strip in
// front. Keep them on the actual ground rather than averaging a slope.
function chips(w,spec){
  const {stock,rand,lite,ground}=w
  // Some curls are still caught between the tools.
  const fresh=spec.kind==='cask'?[.855,.066,.286,.528]:
    spec.kind==='carrier'?[.293,.264,.449,spec.foot]:[.242,.051,.389,spec.foot]
  const [u,start,end,desk]=fresh
  const total=lite?22:66
  for(let j=0;j<total+(lite?5:13);j++){
    const onBoard=j>=total
    const x=onBoard?u+rand(-.032,.032):rand(-.85,.85)
    const z=onBoard?rand(start,end):rand(.593,.762)
    const a=rand(0,tau),length=rand(.014,.074),width=rand(.004,.023)
    const curl=j%3===0,r=rand(.009,.021),base=rand(-.49,.49)
    const count=curl?(lite?6:13):2
    stock.grid(count,1,(t,u)=>{
      const turn=t*PI*2.19+base
      const d=curl?r*sin(turn)+.021*t:length*(t-.5)
      const across=width*(u-.5)*(1-.61*t)
      const px=x+d*cos(a)+across*sin(a),pz=z+d*sin(a)-across*cos(a)
      const height=curl?r*(1-cos(turn)):.006*sin(PI*t)
      stock.vertex([px,(onBoard?desk+.001:ground(px,pz)+.004)+height,pz],j%4?flax:split,.76+.23*u)
    })
  }
}

export function cooper(T,{site,seed=1,colour=0x455e62,tex,lite=false,ground=()=>0}={}){
  const spec=vessels[site],w=workshop(T,'cooper',seed,lite,tex)
  const {stamp,add}=shade(T,lite,ground)
  Object.assign(w,{stamp,ground})
  const support={pail,cask,carrier}[spec.kind]
  support(w,spec,colour)
  vessel(w,spec)
  chips(w,spec)
  const root=w.finish()
  add(root)
  return {root}
}
