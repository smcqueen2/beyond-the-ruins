import {tau,sides} from './trade-workshop.js'
import {catchFish} from './trade-fish.js'
import {cabbage} from './trade-garden.js'

const {sin,cos,PI,sqrt,abs}=Math
const cream=0xf4deb2,skin=0xbf7b3d,white=0xe2d7a0,green=0x557b35,leaf=0x759a44

// Fold each leaf over its midrib and give the two sides different
// incident light. Both the loose garnish and the herbs in the jug
// are cut from this blade, with a shorter petiole for the bowl.
function blade(w,x,y,z,a,length,width,up,tint,fold=.011){
  const c=cos(a),s=sin(a)
  w.stock.grid(2,w.lite?3:6,(u,t)=>{
    const k=u*2-1,f=sin(t*PI)
    const d=length*t+.0012*k*sin(t*14)
    const e=width*k*(.029+.92*f)*(1+.12*sin(t*19+a))
    w.stock.vertex([x+c*d-s*e,y+up*t+fold*(.38+.62*k*k)*f,z+s*d+c*e],
      u===.5?0x829d49:tint,.78+.31*t+.13*k)
  })
}

export function sprig(w,x,y,z,L,a){
  const c=cos(a),s=sin(a)
  const p=t=>[x+c*t*L*.69,y+t*L,z+s*t*L*.69]
  w.rod(p(0),p(1),.003,0x59823f,.001,4)
  for(let i=0;i<3;i++)for(const sign of sides){
    const f=.43+.239*i
    blade(w,...p(f),a+sign*(1.43-i*.37),.052-i*.004,.018-i*.002,
      .016+.011*cos(a),i%2?green:0x3f6428)
  }
}

function grain(w,x,y,z,r,i){
  const a=i*2.4
  const c=cos(a)*r,s=sin(a)*r
  w.rod([x-c,y,z-s],[x+c,y+.002,z+s],r*.53,i%3?0xe7c17e:0xc99d53,r*.42,4)
}

export function grainSack(w,x,y,z){
  const {lite,stock,cord}=w
  const shape=[[0,.116],[.031,.146],[.142,.153],[.188,.133],[.223,.121],
    [.253,.125],[.276,.14],[.277,.128],[.244,.115],[.224,.104],[.214,0]]
  const mat=lite?stock:w.linen
  mat.grid(lite?12:21,shape.length-1,(u,t,j,i)=>{
    const a=u*tau
    const [h,r]=shape[i]
    const d=r*(1+.032*cos(5*a+t)+.021*sin(9*a-7*t))
    mat.vertex([x+d*cos(a),y+h+.014*sin(3*a)*t,z+d*sin(a)],i>6?0xa37c46:0xcaac77,
      .82+.139*sin(4*a+7*t),u*5,t*2.3)
  },true)
  for(let i=0;i<2;i++)cord(lite?11:19,u=>[x+.135*cos(u*tau),y+.198+.011*i,z+.135*sin(u*tau)],.006,0x7c5132)
  w.oval(x,y+.231,z,.116,.024,.116,0xd4a55c,lite?9:14)
  if(!lite)for(let i=0;i<77;i++){
    const d=sqrt(i/77)
    grain(w,x+d*.101*cos(2.4*i),y+.256-.013*d*d,z+d*.101*sin(2.4*i),.007,i)
  }
}

function round(w,x,y,z,r,colour,gain=1){
  w.oval(x,y,z,r,r*.913,r,colour,w.lite?4:6,gain)
}

function bean(w,x,y,z,r,a,shelled,dye=0xb6bd65){
  // A flattened, kidney-shaped broad bean with a small dark hilum.
  if(!shelled){
    round(w,x,y,z,r,0x9eaf4a,.81+.22*sin(a))
    return
  }
  const c=cos(a),s=sin(a)
  w.stock.grid(w.lite?5:8,w.lite?3:5,(u,v)=>{
    const p=sin(v*PI)
    const d=r*1.27*cos(tau*u)*p
    const k=.83*r*sin(tau*u)*p+.24*d*d/r
    w.stock.vertex([x+c*d-s*k,y-.64*r*cos(v*PI),z+s*d+c*k],
      u>.64&&u<.82&&v>.25&&v<.75?0x624221:dye,.76+.38*v)
  },true)
}

function pulses(w,y,broad){
  // The split halves cradle the peas or beans. A second, unopened
  // pod behind them has shallow bulges over its individual seeds.
  const {stock,lite}=w
  for(const row of [0,1]){
    const x=.611,z=.192-row*.081,L=broad?.276:.244
    function curve(t){
      return [x+(t-.5)*L,y+.001+.002*(1-sin(t*PI)),z+.012*sin(t*PI)+.023*(t-.5)]
    }
    stock.grid(lite?5:10,lite?8:20,(u,t)=>{
      const [a,h,b]=curve(t)
      const edge=u*2-1,amp=(broad?.033:.027)*sin(PI*t)**.51
      const r=amp*(1+.058*sin(tau*(broad?4:6)*t))
      const across=row?cos(tau*u)*r*.73:r*edge
      const rise=row?r*(.53+.56*sin(tau*u)):amp*edge*edge*.79
      stock.vertex([a,h+rise,b+across],row?green:abs(edge)>.81?leaf:0xc5ce78,.89+.15*sin(t*14))
    },!!row)
    w.rod(curve(.99),[x+L*.5+.027,y+.018,z+.022],.005,green,.002)
    if(!row){
      const n=broad?4:6
      for(let i=0;i<n;i++){
        const [a,h,b]=curve(.163+.676*i/(n-1))
        bean(w,a,h+.01,b,broad?.018:.014,i*.09,broad)
      }
    }
  }
  for(let i=0;i<(broad?6:11);i++){
    const a=i*2.4,d=.016*sqrt(i)
    bean(w,.832+1.05*d*cos(a),y+.009,.199+d*sin(a),broad?.014:.011,i,broad)
  }
  for(let i=0;i<3;i++)blade(w,.722,y+.002,.083,2.9+i*.41,.09+i*.016,.018,.003,green)
}

function onion(w,x,y,z,r){
  const {turn,lite,stock}=w
  turn(x,y,z,[[0,.38*r],[.24*r,.841*r],[.59*r,r],[1.28*r,.822*r],[1.49*r,.48*r],
    [1.62*r,.23*r],[1.92*r,.127*r,0x886735],[2.086*r,.041*r,0x877535]],skin,lite?7:13)
  for(let j=0;j<(lite?2:6);j++){
    const a=j*4.29
    stock.grid(1,6,(u,v)=>{
      const theta=a+(u-.5)*.45+.32*v
      const radius=r*(.52+sin(v*PI)*.54-.237*v)
      stock.vertex([x+cos(theta)*radius,y+r*(.096+1.48*v),z+sin(theta)*radius],0xe1a356,.94)
    })
  }
  // A loose strip of peel curls back on itself.
  stock.grid(2,lite?5:11,(u,t)=>{
    const a=5.87*t
    stock.vertex([x-r*.82-r*.62*t,y+r*(.248-.245*cos(a)+.08*u),z+.8*r+r*.23*sin(a)+.025*u],
      u===1?0x965b2b:0xde984b)
  })
}

// A set of horizontal cut ends. Pale leaf bases become blue-green
// fans towards the nape. Fine roots remain on the unsliced plant.
function leeks(w,y){
  const {rod,stock,lite}=w
  for(let n=0;n<2;n++){
    const z=.095+.101*n
    const base=[.449,y+.021,z]
    const joint=[.656,y+.029,z+.011]
    rod(base,joint,.022,0xe2dfb5,.028,9)
    for(let k=0;k<5;k++){
      const lean=(k-2)*.019
      stock.grid(2,lite?3:7,(u,t)=>{
        const f=u*2-1
        const x=.572+(.295+.041*cos(k*3))*t
        const h=.037+(.019+.007*k)*sin(t*PI)+.027*abs(lean)*t
        stock.vertex([x,y+h+.007*abs(f)-.019*t*t,z+.012+lean*(.25+t)+f*(.014-.007*t*t)],
          t<.25?0xbbb978:t<.6?0x6e8b49:0x406443,.87+.12*f)
      })
    }
    for(let k=0;k<(lite?3:8);k++)rod(base,[.416-.011*sin(k*9),y+.004,
      z+.022*sin(13*k)],.0016,white,.0006,3)
  }
  for(let j=0;j<5;j++){
    const x=.555+.052*j,z=.243+.008*sin(j*3)
    w.turn(x,y,z,[[0,.021],[.012,.023],[.014,.02,0x567637],[.015,.018,0xd3d797],
      [.015,.011,leaf],[.015,.008,0xdad899],[.015,0,cream]],leaf,lite?6:10)
  }
}

function fish(w,y,sea){
  const {stock}=w
  // Reuse the actual market fish, turning its spine across the
  // cook's board. Its gills, fins, skin and scales stay together.
  const lot=sea?[[.64,.108,.331,'silver',.046],[.659,.201,.377,'barred',-.056]]:
    [[.656,.162,.431,'olive',.134]]
  for(const [x,z,length,type,lean] of lot){
    const start=stock.positions.length
    catchFish(w,{x,y,z,length,type,reverse:!sea,bend:.011,skew:0})
    const a=PI*.5+lean,c=cos(a),s=sin(a)
    for(let j=start;j<stock.positions.length;j+=3){
      const u=stock.positions[j]-x,v=stock.positions[j+2]-z
      stock.positions[j]=x+c*u+s*v
      stock.positions[j+2]=z-s*u+c*v
    }
  }
  if(!sea)onion(w,.886,y,.09,.039)
  for(let i=0;i<3;i++)blade(w,.46,y+.003,.068,2.2+i*.53,.054,.013,.01,green)
}

function milling(w,y){
  const {rod,cord,lite}=w
  // Dried ears, a short tie and a handful of spilled barley.
  for(let k=0;k<(lite?3:5);k++){
    const a=.096+.032*k
    const h=y+.004+.009*sin(k*PI/4)
    rod([.519,h,a],[.747,h,.155+(a-.16)*.52],.003,0xc4994d)
    for(let j=0;j<(lite?4:8);j++){
      const x=.507+.011*j
      const d=j%2?-.005:.005
      rod([x,h,a],[x-.024,h+.01,a+d*1.8],.007,0xdeaf55,.0037,4)
      if(!lite)rod([x,h,a+d],[x-.045,h+.018,a+d*2.11],.0016,0xd0ae5c,.0005,3)
    }
  }
  cord(lite?7:12,t=>[.671,y+.014+.013*cos(t*tau),.157+.062*sin(t*tau)],.004,0x9b7032)
  if(!lite)for(let i=0;i<19;i++)grain(w,.454+.199*(i%7)/6,y+.004,.214+.037*sin(i*36),.006,i)
  cabbage(w,.849,y,.15,.102)
}

function spices(w,y){
  const {rod,turn,cord,lite,stock}=w
  // Rolled bark, scattered pepper and a shallow dish of threads.
  for(let j=0;j<3;j++){
    const z=.123+.031*j,h=y+.018+(j===1?.017:0)
    rod([.437,h,z],[.619,h,z+.027],.014,0x954928,.016,9)
    rod([.431,h+.011,z],[.62,h+.013,z+.029],.005,0xc47640,.004,5)
  }
  cord(lite?8:14,t=>[.536,y+.025+.024*cos(t*tau),.167+.047*sin(t*tau)],.004,cream)
  turn(.827,y,.144,[[0,.04],[.016,.058],[.054,.087],[.059,.078,0xf1c480],
    [.041,.066],[.035,.06,0x9f3219],[.034,0,0x842d13]],0xbe823c,lite?8:14)
  for(let i=0;i<(lite?10:42);i++){
    const x=.827+.043*sin(i),z=.145+.034*cos(i*2.4)
    stock.face([x,y+.036,z],[x+.004,y+.036,z],[x+.01,y+.05,z+.013],[x+.007,y+.047,z+.012],
      i%2?0xe68c1c:0xba3714)
  }
  for(let k=0;k<10;k++)round(w,.683+.028*sin(k*7),y+.006,.172+.039*cos(k*9),.006,0x3a271c)
}

export function provisions(w,site,y){
  if(site==='flint'||site==='tenby')fish(w,y,site==='tenby')
  else if(site==='kenfig')leeks(w,y)
  else if(site==='rhuddlan')milling(w,y)
  else if(site==='kidwelly')spices(w,y)
  else{
    pulses(w,y,site==='coity')
    if(site==='coity')onion(w,.899,y,.091,.043)
    else for(let i=0;i<6;i++)blade(w,.862,y+.004,.091,2.76+i*.196,.110,.023,.018,green)
  }
}

// A torn half-loaf. The same outline closes the crust and the pale
// crumb, just inside the dark rim. Crumbs lead back to the knife.
export function loaf(w,x,y,z,site){
  const {stock,lite,rand}=w
  const dark=site==='newcastle'||site==='tenby'
  if(site==='rhuddlan'||site==='coity'||site==='flint'){
    const pair=site==='flint'
    const r=pair?.081:.124
    for(const sign of pair?sides:[0]){
      const a=x+sign*.041,b=z-sign*.073
      const crust=site==='rhuddlan'?0x86411e:0xbc662c
      w.turn(a,y,b,[[0,.72*r],[.21*r,.94*r],[.39*r,r],[.605*r,.93*r],
        [.83*r,.714*r],[.97*r,.43*r,0xd39047],[1.02*r,0,0xd19a54]],crust,lite?9:18)
      for(const side of sides){
        stock.grid(lite?5:10,2,(u,t)=>{
          const v=u*2-1
          const d=.49*v,e=d*side+(t-.5)*(.105-.075*v*v)
          const k=sqrt(d*d+e*e)
          const h=r*(k>.43?.982-.49*(k-.43):1.032-.116*k)
          stock.vertex([a+r*d,y+h,b+r*e],t===.5?0xffdda3:0xdf9951)
        })
      }
      if(!lite)for(let i=0;i<12;i++){
        const u=rand(-.063,.063),v=rand(-.063,.063)
        const k=sqrt(u*u+v*v)/r
        if(k>.681)continue
        const h=r*(k>.43?.973-.49*(k-.43):1.02-.116*k)
        grain(w,a+u,y+h,b+v,.005,i)
      }
    }
    return
  }
  const r=dark?.116:.12
  const n=lite?10:22
  const bands=[[-.126,0],[-.125,.14],[-.115,.604],[-.086,.88],[-.038,.99],[.037,1],[.069,.96],[.073,.857]]
  const crust=dark?0x91441e:0xc47529
  function point(a,i){
    const [offset,rad]=bands[i],s=sin(a)
    const width=rad*r*(1+.022*sin(a*5))
    return [x+width*cos(a),y+.048+width*(s<0?.408:.677)*s,z+offset+.002*cos(a*7)]
  }
  stock.grid(n,bands.length-1,(u,v,j,i)=>{
    const a=u*tau
    stock.vertex(point(a,i),i===7?cream:i===6?0x88401b:sin(a)>.69?0xdb9345:crust,
      .92+.104*cos(a*7+3*v))
  },true)
  const start=stock.positions.length/3-n
  const c=stock.vertex([x,y+.054,z+.073],cream)
  for(let i=0;i<n;i++)stock.indices.push(c,start+i,start+(i+1)%n)
  if(!lite)for(let i=0;i<24;i++){
    const a=tau*rand(),d=.077*sqrt(rand())
    w.oval(x+d*cos(a),y+.058+.54*d*sin(a),z+.074,.003+.002*rand(),.003,.0015,0xcd9854,4)
  }
  for(const d of [-.046,.014]){
    stock.grid(lite?5:9,2,(u,t)=>{
      const k=2*u-1
      const h=y+.048+r*.67*sqrt(1-.49*k*k)
      stock.vertex([x+r*k*.694,h+.004-.004*k*k,z+d+.019*k+.015*(t-.5)*(1-k*k)],
        t===.5?0xffdda0:0xe6963d)
    })
  }
  for(let i=0;i<(lite?5:15);i++){
    const a=rand(-.098,.095),h=rand(.002,.007)
    w.oval(x+a,y+h,z+.088+rand(0,.045),h,.78*h,h,0xda9d57,4)
  }
}

// A thin, uneven surface carries highlights and the ingredients of
// this particular bowl. The facing lip remains clear of the food.
export function trencher(w,site,x,y,z,soup,scale=1){
  const {lite,stock,phase}=w
  const r=.146*scale
  stock.grid(lite?10:21,4,(u,v)=>{
    const a=tau*u
    stock.vertex([x+r*v*cos(a),y-.001*sin(4*a+phase)*v,z+r*v*sin(a)],soup,
      .99-.23*v**4+.045*sin(7*a+v*8))
  },true)
  const lot=lite?7:14
  for(let i=0;i<lot;i++){
    const a=i*2.4+phase+.248*sin(23*i+phase),d=r*sqrt(i/lot)*(.74+.085*sin(i*7))
    const u=x+cos(a)*d,v=z+sin(a)*d
    if(site==='coity'||site==='newcastle')bean(w,u,y,v,(site==='coity'?.014:.011)*(1+.19*cos(i*7)),a,site==='coity',i%3?0xcc9d5e:0x9b5135)
    else if(site==='flint'||site==='tenby'){
      w.oval(u,y,v,.017+.004*sin(a*3),.008,.009+.003*cos(a),i%3?site==='tenby'?0xeab292:cream:0x7b7746,lite?4:6)
    }else if(site==='kenfig'){
      w.turn(u,y,v,[[0,.014],[.005,.015],[.007,.011,0xb8c564],[.007,0,0xd7d18d]],0x799933,lite?5:8)
    }else if(site==='kidwelly'){
      const p=[u,y+.001,v]
      w.rod(p,[u+.01,y+.004,v+.016*sin(a)],.002,0xb03e11,.001,3)
      if(i%2)w.oval(u,y,v,.01,.004,.007,cream,6)
    }else grain(w,u,y+.002,v,.008,i)
  }
  const verdant=site==='newcastle'||site==='rhuddlan'
  for(let k=0;k<(verdant?7:3);k++){
    const a=k*2.21+phase,d=verdant?.061:.02
    blade(w,x+d*cos(a),y+.002,z+d*sin(a),a+.54,.048*scale,.014,.006,green,.006)
  }
  for(let k=0;k<(lite?3:10);k++){
    const a=2.42*k,d=r*(.39+.37*sin(a))
    w.oval(x+d*cos(k),y+.0003,z+d*sin(k),.006,.001,.004,0xe9be62,4)
  }
}
