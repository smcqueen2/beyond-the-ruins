import {workshop,jug,tau,sides} from './trade-workshop.js'
import {provisions,trencher,loaf,sprig,grainSack} from './scullery-food.js'

// Table dimensions in the cook's frame. The vacant back corner leaves
// room for the cook's free hand between the hearth and the ingredients.
const {sin,cos,PI}=Math
const iron=0x494238,horn=0x563b27,wheat=0xe5bd78,flax=0xe7d9b6
const mid=.673,front=.799
// Slipware, liquid, table stripe, serving side and tall vessel.
// The serving colours follow the corresponding pots in cookfire.js.
// These are imagined menus. Nothing in the colours identifies a maker.
const settings={
  coity:[0x6f793a,0x98632d,0x607545,-1,'water'],
  flint:[0x824323,0xa97338,0x465d73,1,'herbs'],
  kenfig:[0x9f542e,0x939240,0x865537,-1,'pair'],
  kidwelly:[0x577350,0xd5861c,0x903e40,1,'spices'],
  newcastle:[0x824229,0x617735,0x786149,-1,'herbs'],
  rhuddlan:[0x685337,0x977041,0x713c36,1,'barley'],
  tenby:[0x647455,0x904723,0x3a6063,-1,'water']
}

// Splayed legs are seated individually. A lower board carries the spare
// trenchers, leaving the long stretcher and its keyed ends visible.
function trestle(w,y,ground){
  const {beam,rod,rand,lite}=w
  const shelf=y-.476
  for(const z of [-.22,.67]){
    for(const s of sides){
      const x=mid+s*.255
      const floor=ground(x,z)
      beam([x,floor-.026,z],[mid+s*.209,y-.048,z],.078,.085,.82)
      beam([x-.018*s,shelf-.048,z],[x-.109*s,y-.095,z],.042,.048,.78)
      if(!lite)for(const h of [y-.106,shelf-.047]){
        rod([x-s*.071,h,z],[x+.026*s,h,z],.011,0x5f3a21,.011,7)
      }
    }
    for(const h of [y-.1,shelf-.066]){
      beam([.372,h,z],[.974,h,z],.086,.089,.89)
      for(const s of sides){
        const x=mid+.214*s
        rod([x,h,z-.048],[x,h,z+.048],.012,0x6c4828)
      }
    }
  }
  beam([mid,shelf-.082,-.339],[mid,shelf-.082,.787],.086,.074,.76)
  for(const z of [-.294,.746]){
    beam([mid,shelf-.135,z],[mid,shelf-.019,z-.009],.031,.032,1.04)
  }
  for(const s of sides){
    const x=mid+s*.096
    beam([x,shelf-.017,-.266],[x,shelf-.017,.723],.188,.034,.76)
    if(!lite)beam([mid+.253*s,y-.099,-.279],[mid+.253*s,y-.099,.735],.038,.072,.86)
  }
  for(let j=0;j<4;j++){
    const x=mid+.166*(j-1.5)
    beam([x,y-.029,-.346+rand(-.011,.011)],[x,y-.029,front+rand(-.002,.002)],.164,.058)
    for(const z of [-.216,.663])rod([x,y-.018,z],[x,y+.001,z],.012,iron,.009,6)
  }
  return shelf
}

// The linen drops in folds over the serving end. Shading under each
// vessel belongs to the fabric, so it stays visible in compact mode.
function towel(w,y,edge,stripe,seat){
  const {lite,phase,stock}=w
  const cloth=lite?stock:w.linen
  const n=lite?14:30
  const path=[[.364,.002],[.409,.003],[.584,.003],[.724,.003],[.802,.005],
    [.811,-.003],[.814,-.034],[.816,-.104],[.815,-.156],[.81,-.166],[.809,-.184],[.808,-.19]]
  function point(u,i){
    const [z,h]=path[i],hang=Math.max(0,-h*5)
    const x=.38+u*.586
    const ripple=.016*sin(22*u+phase)+.008*cos(56*u+.2*i)
    return [x+.015*hang*cos(14*u),y+h+hang*(.019*sin(7*u)+.003*cos(22*u)),z+ripple*hang]
  }
  cloth.grid(n,path.length-1,(u,v,j,i)=>{
    const p=point(u,i)
    const side=Math.min(j,n-j)
    const shade=1-.56*Math.exp(-(((p[0]-seat)/.137)**2+((p[2]-.59)/.157)**2))
      -.44*Math.exp(-(((p[0]-(2*mid-seat))/.132)**2+((p[2]-.59)/.169)**2))
    const dye=i===8||side===1?edge:i===10||side===3?stripe:flax
    cloth.vertex(p,dye,shade*(.94+.094*cos(22*u+phase)+.055*sin(i*4)),u*3,v*4)
  })
  if(!lite)for(let j=0;j<=n;j++){
    const p=point(j/n,path.length-1)
    w.rod(p,[p[0]+.005*sin(12*j),p[1]-.022-.005*cos(j*5),p[2]+.004],.0028,
      j%3?flax:edge,.0007,3,cloth)
  }
}

function block(w,y,site){
  const {beam,stock,rand,lite,rod}=w
  const top=y+.045
  // Worn, slightly nicked cutting surface.
  const outline=[[.367,.046],[.388,.018],[.919,.018],[.968,.064],
    [.97,.31],[.941,.347],[.396,.347],[.372,.322]]
  const count=outline.length
  stock.grid(count,3,(u,t,j,i)=>{
    const [x,z]=outline[j]
    const d=[.98,1,1,.967][i]
    stock.vertex([mid+(x-mid)*d,y+[0,.006,.036,.045][i],.181+(z-.181)*d],
      i===3?0xdbad6d:0xad713d,.77+.18*t+.059*cos(j*3))
  },true)
  const slices=lite?9:19
  // End grain and shallow knife scores on the upper face.
  const centre=stock.vertex([mid,top,.181],0xd1a065)
  const begin=centre-count
  for(let j=0;j<count;j++)stock.indices.push(centre,begin+j,begin+(j+1)%count)
  for(let j=0;j<slices;j++){
    const x=rand(.425,.884),z=rand(.065,.21)
    const dx=rand(-.069,.078),dz=rand(.028,.121)
    const p=[x,top+.0006,z],q=[x+dx,top+.0006,z+dz]
    stock.face(p,[x+.0018,p[1],z],q,[q[0]-.001,p[1],q[2]],j%3?0x936238:0xe5bb7f,.84)
  }
  // A short tang, rivets and bright cutting bevel. The point tucks
  // towards the board rather than projecting above the work surface.
  const reverse=site==='tenby'||site==='newcastle'||site==='coity'
  const sign=reverse?-1:1
  const p=(x,z,h=0)=>[mid+x*sign,top+h,.299+z+x*.058*sign]
  const metal=0x8f8c80
  const blade=[[-.194,.014],[-.126,-.019],[-.061,-.024],[.052,-.022],
    [.052,.023],[-.118,.022]]
  const bladeStart=stock.positions.length/3
  blade.forEach(([x,z],i)=>{
    stock.vertex(p(x,z,.003),metal,i%2?.86:1.14)
    if(i>=2)stock.indices.push(bladeStart,bladeStart+i-1,bladeStart+i)
  })
  stock.face(p(-.194,.014,.005),p(-.11,.014,.006),p(.052,.018,.006),p(.052,.024,.005),0xe0e0cd)
  beam(p(.047,0,.013),p(.197,0,.013),.033,.025,.94,horn)
  for(const x of [.058,.182])beam(p(x,-.017,.014),p(x,.017,.014),.009,.026,.91,0xc2a164)
  if(!lite)for(const x of [.082,.148])rod(p(x,0,.023),p(x,0,.027),.004,0xd9b568)
  return top
}

// Plain and slip-decorated bowls share a foot ring, an inner lip and
// a broad rim. Nesting them exposes a little of each successive band.
function bowl(w,x,y,z,r,dye,full=false,nested=false){
  const h=.68*r,band=0xe1b678
  const profile=[[0,.42*r],[.072*h,.46*r],[.135*h,.427*r],[.19*h,.547*r],
    [.53*h,.863*r],[.756*h,.942*r,dye],[.78*h,.954*r,band],[.832*h,.969*r,band],
    [.85*h,.964*r,dye],[.955*h,r],[h,.99*r,0xe7bf84],[h,.925*r],
    [.91*h,.911*r],[.58*h,.786*r,dye,.74],[.206*h,.412*r,dye,.59],[.206*h,0,dye,.52]]
  const rings=nested?[profile[0],profile[4],...profile.slice(5,12)]:profile
  w.turn(x,y,z,rings,dye,w.lite?8:full?21:13)
  if(full&&!w.lite){
    for(let i=0;i<19;i++){
      const a=i*tau/19
      const p=(f,d)=>[x+d*r*cos(a+f),y+(.53+(d-.865)*.226/.079)*h,z+d*r*sin(a+f)]
      w.stock.face(p(-.067,.916),p(0,.886),p(.067,.916),p(0,.939),band)
    }
  }
  return y+.887*h
}

function stores(w,y,dye,kind){
  const {lite,turn,cord,oval}=w
  if(kind==='pair'){
    for(const z of [.166,.494])jug(w,.635,y,z,.107,.251,dye)
  }else{
    const n=lite?2:4
    for(let i=0;i<n;i++)bowl(w,.674,y+.037*i,.455,.143,i%2?0x955033:dye,false,i<n-1)
    turn(.663,y,.04,[[0,.07],[.034,.09],[.116,.133],[.198,.11],[.223,.083],[.229,.091],
      [.24,.09,wheat],[.246,.079],[.222,.065,dye,.56],[.193,0,dye,.24]],dye,lite?7:15)
    if(!lite){
      cord(17,t=>[.663+.124*cos(t*tau),y+.156,.04+.124*sin(t*tau)],.005,wheat)
      oval(.663,y+.231,.04,.082,.021,.082,0x945832,12)
      oval(.663,y+.258,.04,.021,.021,.021,0x754329,8)
    }
  }
}

function vessels(w,y,dye,kind){
  const {lite,turn,oval,rod}=w
  const x=.819,z=-.164
  // Back corner stays low for the approaching hand.
  if(kind!=='pair')bowl(w,.515,y,-.153,.114,dye)
  if(kind==='barley'){
    grainSack(w,x,y,z)
  }else if(kind==='spices'){
    // A stone mortar with a pestle resting against its mouth.
    const stone=0x948477
    turn(x,y,z,[[0,.074],[.026,.105],[.062,.094],[.145,.135],[.168,.142],
      [.184,.132],[.184,.112,0xc3b9a4],[.109,.078],[.064,0,stone,.4]],stone,lite?10:21)
    rod([x,y+.079,z],[x+.163,y+.318,z-.093],.029,0xb9a994,.023,10)
    oval(x+.163,y+.318,z-.093,.023,.023,.023,0xb9a994,8)
    oval(x,y+.109,z,.079,.014,.079,0xc97518,12)
    for(const side of sides){
      rod([x+.114*side,y+.095,z],[x+.158*side,y+.095,z],.029,stone)
    }
  }else{
    jug(w,x,y,z,.115,kind==='herbs'?.204:.287,dye)
    if(kind==='herbs'){
      for(let k=0;k<(lite?2:5);k++)sprig(w,x,y+.177,z,.107+.021*sin(k*2),k*2.4)
    }
    if(kind==='pair')jug(w,.562,y,-.154,.081,.189,dye)
  }
  if(kind==='pair')return
  if(w.site==='coity'||w.site==='newcastle'){
    for(let i=0;i<3;i++){
      const a=i*tau/3+.3,x=.515+.049*cos(a),z=-.153+.049*sin(a)
      turn(x,y+.032,z,[[0,.015],[.017,.039],[.048,.038],[.068,.021],
        [.076,.009],[.093,.003,0x926927]],i%2?0xcd8c42:0xdca45c,lite?6:9)
    }
    return
  }
  const salt=kind==='spices'?0xaf401d:kind==='barley'?0xaa8a46:0xe4d6b3
  oval(.515,y+.047,-.153,.081,.015,.081,salt,lite?6:12)
  if(!lite)for(let i=0;i<12;i++){
    const a=i*2.4,r=.066*Math.sqrt(i/12)
    oval(.515+r*cos(a),y+.062-.007*(r/.066)**2,-.153+r*sin(a),.004,.003,.005,salt,4)
  }
}

export function scullery(T,{site,seed=1,ground=()=>0,lite=false,tex,colour}={}){
  const [dye,soup,edge,side,kind]=settings[site]||settings.coity
  const w=workshop(T,'Scullery',seed,lite,tex)
  w.site=site
  const y=ground(mid,.226)+.758
  const shelf=trestle(w,y,ground)
  stores(w,shelf,dye,kind)
  vessels(w,y,dye,kind)
  const top=block(w,y,site)
  provisions(w,site,top)
  const seat=mid+.155*side
  towel(w,y,edge,colour??edge,seat)
  const level=bowl(w,seat,y+.004,.589,.161,dye,true)
  trencher(w,site,seat,level,.589,soup)
  const bread=mid-.167*side
  if(kind==='spices'){
    const h=bowl(w,bread,y+.004,.589,.132,0x9b5637,true)
    trencher(w,site,bread,h,.589,soup,.82)
  }else{
    loaf(w,bread,y+.004,.597,site)
  }
  const root=w.finish()
  root.name='Scullery'
  return {root}
}
