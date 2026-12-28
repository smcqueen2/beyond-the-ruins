import {sculpt} from './stud-mesh.js'
import {contacts} from './ground-shadows.js'
import {hounds} from './hounds.mjs'

const {PI,sin,cos,abs,min,max,exp}=Math
const sides=[-1,1],sock=0xeedfc3,leather=0x46291f,black=0x191619
const soft=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const beat=(t,a,b,c,d)=>soft((t-a)/(b-a))-soft((t-c)/(d-c))
const mix=(a,b,t)=>a+(b-a)*t

// Transverse sections along the spine, measured up from the paws.
// A section can turn into the rising neck without kinking the throat.
function loft(m,sections,steps,n,put){
  const last=sections.length-1
  m.grid(steps*last,n,(k,t,u,s,c)=>{
    const j=min(last-1,Math.floor(k/steps)),f=k/steps-j
    const [z,y,w,h,p=0,weight=0]=sections[j].map((a,i)=>mix(a,sections[j+1][i],f))
    put(w*s,y+h*c*cos(p),z-h*c*sin(p),s,c,u,t,weight)
  },true)
}

function trunk(T,m,b,p){
  const {body,neck}=b,{base,back,white,colour,drop,bib}=p
  const {lite,vertex}=m
  const r=drop?1.12:1
  const sections=[
    [-.335,.542,0,0,0,0],[-.323,.54,.048,.071,0,0],[-.299,.53,.075,.105,0,0],
    [-.245,.532,.089,.134,0,0],[-.172,.541,.088,.135,0,0],[-.108,.555,.078,.122,0,0],
    [-.039,.55,.08,.121,0,0],[.005,.53,.089,.144,.05,0],[.074,.513,.1,.163,.084,0],
    [.118,.506,.11,.176,.11,0],[.17,.502,.11,.191,.13,0],[.222,.51,.098,.188,.18,0],
    [.246,.543,.093,.166,.4,.09],[.265,.593,.088,.131,.74,.28],
    [.291,.648,.078,.085,.95,.77],[.323,.712,.069,.071,1.04,1],
    [.343,.765,.062,.065,.98,1],[.376,.79,.043,.052,.81,1],[.395,.796,0,0,.55,1]
  ]
  loft(m,sections,lite?1:3,lite?16:38,(x,y,z,s,c,u,t,k)=>{
    const shade=.96+.12*c+.075*sin(38*z+2*s)-.12*exp(-((z-.187)**2)*395)*s*s
    const fleck=.047*sin(48*z+18*s)+.021*sin(94*z+37*s)
    const cape=soft((c+.54+fleck-.54*soft((z-.08)*4))*2)
    const blaze=soft((z-.142)*6)*soft((bib-c+fleck-.64)*5)
    colour.copy(base).lerp(back,cape).lerp(white,blaze)
    vertex(x*r,y-(drop?.025:0)*soft((.47-y)*8),z,colour,shade,.73,u,2.7*t,body,neck,k)
  })
  m.endTorso()
}

function face(T,m,b,p){
  const {head,jaw,ears,eyes}=b,{drop,base,back,mask,white,colour,bib}=p
  const {oval,cord,lite,vertex}=m
  const sections=[
    [.313,.79,0,0],[.326,.792,.047,.049],[.343,.797,.062,.063],[.372,.799,.07,.072],
    [.398,.795,.071,.072],[.418,.79,.065,.068],[.434,.784,.057,.061],
    [.451,.777,.05,.049],[.466,.77,.046,.04],[.493,.765,.041,.034],
    [.521,.76,.036,.031],[.548,.758,.033,.028],[.561,.758,.024,.022],[.572,.759,0,0]
  ]
  const spread=drop?1.08:1
  loft(m,sections,lite?2:4,lite?18:44,(x,y,z,s,c,u,t)=>{
    const muzzle=soft((z-.431)*18)
    const mark=soft((c-.59+.13*sin(z*38))*.98)
    const stripe=soft((bib*(.94-.3*muzzle)-abs(s)+.045*sin(z*84))*7)*soft((c+.03)*6)
    colour.copy(base).lerp(back,mark).lerp(mask,muzzle*.9).lerp(white,stripe)
    const orbit=exp(-((z-.436)**2)*1760-((y-.804)**2)*1940)
    colour.lerp(white,soft((-c-.81)*8)*bib).lerp(mask,.72*orbit)
    const brow=exp(-((z-.426)**2)*2600)*soft((c-.16)*3)*.005
    vertex(x*spread*(1+orbit*.051),y+brow,z,colour,.89+.131*c+.045*sin(44*u+t*27),.68,u,t,head)
  })
  // Mouth seam, textured muzzle, split nostrils and mobile lower jaw.
  const mouth=0x341f20
  oval(head,mouth,0,.734,.495,.036,.006,.063,-.4,-.082,lite?8:14)
  oval(jaw,mask,0,.727,.484,.034,.014,.066,.6,-.076,lite?8:16)
  oval(jaw,mouth,0,.734,.499,.03,.009,.051,-.45,-.072,lite?8:14)
  // Join the chin to the throat as the jaw opens. The lower lip
  // follows the teeth, while the back of each cheek stays on the skull.
  const chin=bib>.4?white:base
  loft(m,[[.397,.752,.023,.011],[.425,.737,.041,.022],[.454,.724,.035,.017],
    [.485,.722,.03,.013],[.517,.723,.026,.011],[.535,.726,.017,.008],[.544,.727,0,0]],
    lite?1:2,lite?10:18,(x,y,z,s,c,u,t)=>{
      colour.copy(chin).lerp(mask,soft((c+.3)*1.8))
      vertex(x,y,z,colour,.77+.19*c,.65,u,t,head,jaw,soft((z-.409)*16))
    })
  oval(b.tongue,0xbb6963,0,.736,.53,.021,.0055,.04,-.47,-.11,lite?8:12)
  oval(head,black,0,.766,.56,.029,.019,.021,-.67,.09,lite?8:16)
  for(const [k,s] of sides.entries()){
    const x=s*.012
    oval(head,0x090709,x,.767,.577,.007,.004,.003,-.41,-.12,8)
    const e=s*.044*spread
    // Dark waterline, amber iris and the highlight move under the lids.
    oval(eyes[k],black,e,.807,.441,.0128,.0107,.013,-.21,0,lite?8:14)
    oval(eyes[k],0x673819,e+s*.002,.808,.447,.0102,.0083,.0111,-.78,0,lite?8:14)
    oval(eyes[k],0x0d0b0a,e+s*.0038,.808,.45,.007,.007,.0088,-1,0,lite?8:12)
    oval(eyes[k],0xfbf4df,e+s*.0085,.8114,.456,.00145,.00145,.00145,-.82,0,6,1.5)
    if(!lite){
      cord(head,p.dark,[[e+s*.013,.807,.437,.3],[e+s*.012,.801,.445],
        [e+s*.004,.799,.452],[e-s*.009,.805,.457,.3]],.003,.002,.42)
      cord(head,p.dark,[[e+s*.009,.811,.431,.4],[e+s*.008,.817,.44,1],
        [e-s*.001,.818,.45,1.1],[e-s*.012,.812,.457,.3]],.0041,.0029,.43)
      cord(head,p.drop?0xdca26a:base,[[e+s*.003,.827,.426,.6],[e-s*.005,.827,.444],
        [e-s*.016,.819,.456,.2]],.006,.0047,.7)
      cord(head,black,[[s*.025,.733,.543,.5],[s*.034,.736,.513,1],
        [s*.039,.736,.489],[s*.043,.74,.465,.32]],.0022,.003,.05)
      for(let j=0;j<9;j++){
        const z=.51+.011*(j%3),y=.75+.0052*Math.floor(j/3)
        const x=s*spread*(.038-(z-.51)*.175-.002*(y<.754))
        oval(head,0x281b18,x,y,z,.0018,.0015,.0023,.34,0,6)
        if(j%2===0)cord(head,p.dark,[[x,y,z],[x+s*.021,y-.004,z-.006,.8],
          [x+s*.046,y-.011,z-.018,.07]],.00047,.0004,.5,3)
      }
    }
    ear(m,ears[k],p,s)
  }
}

function ear(m,ear,p,s){
  // A folded pinna or a heavier hanging ear. The curved lip and inner
  // skin are part of the same closed grid as the outside of the ear.
  const {drop,back,base,colour}=p
  const shape=drop?[
    [.056,.84,.389,.006,.014],[.07,.847,.38,.016,.03],[.082,.821,.375,.013,.046],
    [.091,.79,.374,.011,.047],[.098,.754,.371,.01,.042],[.095,.719,.365,.009,.032],
    [.09,.699,.357,.006,.018],[.084,.693,.354,0,0]
  ]:[
    [.039,.826,.389,.016,.025],[.06,.855,.369,.02,.041],[.076,.868,.351,.018,.041],
    [.091,.861,.333,.016,.039],[.098,.842,.322,.013,.032],[.095,.814,.304,.009,.024],
    [.082,.795,.288,0,0]
  ]
  m.grid(shape.length-1,m.lite?8:16,(i,t,u,a,c)=>{
    const [x,y,z,w,h]=shape[i]
    colour.copy(back).lerp(base,.17+.21*t+.17*c).multiplyScalar(drop?.96:.71)
    m.vertex(s*(x+w*a-.013*c*c),y-.009*a*a,z+h*c,colour,.87+.17*a-.13*cos(7*c+t),.78,u,t,ear)
  },s>0)
}

function collar(m,b,p){
  const {cord,oval}=m
  const ring=(a,h,r=1)=>[.078*r*sin(a),.706+h*.862+.0389*r*cos(a),.32+h*.507-.066*r*cos(a)]
  for(const h of [-.015,0,.015]){
    const path=[]
    const n=m.lite?14:36
    for(let j=0;j<=n;j++)path.push(ring(j*2*PI/n,h))
    cord(b.neck,h?leather:p.collar,path,h?.006:.016,h?.006:.016,.23,m.lite?5:8,[0,.861,.508])
  }
  for(let i=0;i<10;i++){
    const [x,y,z]=ring(PI*i/5,0,1.193)
    oval(b.neck,p.drop?0xa67639:0xe4bb73,x,y,z,.005,.005,.005,-1.45,0,m.lite?4:8)
  }
  const link=[]
  for(let i=0;i<=14;i++){
    const a=i*PI/7
    link.push([.02*cos(a),.636+.021*sin(a),.401])
  }
  cord(b.neck,0xc9a35d,link,.003,.003,-1.51,m.lite?4:6,[0,0,1])
}

function limb(m,b,p,s,front){
  const {bone,grid,vertex,oval,lite}=m
  const {base,back,white,colour,bib,drop}=p
  const x=s*(front?.076:.071)*(drop?1.09:1)
  const z=front?.229+.028*s:-.328+.05*s
  const label=(front?'Fore':'Hind')+(s<0?' left':' right')
  const knee=bone(label+' bend',x,.325,front?.131:-.166,b.root)
  const paw=bone(label+' paw',x,.032,z,b.root)
  // A hound stands on its toes. The narrow shank behind the stifle
  // runs back towards the hock and then down to the heel of the pad.
  const rings=front?[
    [.026,z+.026,.018,.024,0],[.042,z+.01,.026,.036,0],[.066,z,.021,.029,0],
    [.089,z-.006,.022,.022,0],[.11,z-.005,.019,.021,.02],[.148,z-.005,.017,.018,.14],
    [.218,mix(z,.178,.55),.018,.021,.47],[.296,.171,.021,.025,.91],
    [.335,.149,.025,.034,1],[.372,.148,.032,.042,1.12],[.415,.174,.039,.06,1.4],
    [.484,.206,.049,.07,1.84],[.535,.214,.045,.073,2],[.589,.194,.039,.054,2],
    [.633,.167,.027,.032,2],[.65,.16,0,0,2]
  ]:[
    [.025,z+.022,.018,.024,0],[.044,z+.01,.024,.032,0],[.062,z,.017,.023,0],
    [.122,z-.006,.014,.017,.07],[.157,z-.014,.018,.023,.18],[.18,z-.021,.023,.027,.24],
    [.204,z-.013,.021,.025,.34],[.239,mix(z,-.166,.27),.026,.034,.53],
    [.279,mix(z,-.166,.59),.031,.042,.73],[.331,-.185,.037,.058,1],
    [.387,-.19,.043,.079,1.34],[.45,-.213,.055,.1,1.73],[.51,-.229,.056,.094,1.96],
    [.557,-.24,.049,.075,2],[.612,-.241,.04,.056,2],[.645,-.234,.023,.035,2],[.655,-.232,0,0,2]
  ]
  const cuff=.056+.18*bib*(s<0?1:.78)
  grid(rings.length-1,lite?9:18,(j,t,u,a,c)=>{
    const [y,v,w,d,f]=rings[j]
    const high=f>1,weight=high?f-1:f
    const pinch=.98-.24*soft((y-.53)*9)
    const far=soft((y-.27)*3.7)
    const whiteTip=soft((cuff-y+.013*sin(19*u))*40)*min(1,bib*3)
    colour.copy(base).lerp(back,far*(.81-.17*c)).lerp(white,whiteTip)
    const mass=drop?1.19:1.075
    vertex(x*pinch+a*w*mass,y,v+c*d*mass,colour,.87+.13*s*a+.065*cos(17*y),.71,u,t*2,
      high?knee:paw,high?b.body:knee,weight)
    if(!lite&&y>.4&&a*s>0)m.soften(.61,0,undefined,.005,1140)
  })
  const foot=colour.copy(base).lerp(white,min(1,bib*3))
  oval(paw,foot,x,.028,z+.022,.031,.026,.039,.75,-.085,lite?6:10)
  for(let i=0;i<4;i++){
    const dx=(i-1.5)*.014,dz=z+.052-.009*abs(i-1.5)
    oval(paw,foot,x+dx,.019,dz,.0108,.018,.024,.62,-.063,lite?6:10,.94)
    if(!lite)oval(paw,0x473a30,x+dx,.009,dz+.021,.0045,.005,.01,.18,.21,6)
  }
  const raise=front&&s===-1
  return {front,paw,knee,x,z,raise}
}

function brush(m,b,p){
  // A chain down the stern. Dampen motion towards the root and
  // delay the sweep at the tip so the tail follows a change of mood.
  const nodes=[]
  const path=[]
  let parent=b.body,y=.55,z=0
  for(let i=0;i<=12;i++){
    const f=i/12,u=-.298-.392*f+.018*sin(2*PI*f)
    const v=.565-(p.drop?.286:.372)*f-.038*sin(PI*f)+(p.drop?.134:.052)*f**4
    const bone=m.bone('Tail '+i,0,v-y,u-z,parent)
    const size=.78*(1-f)**.72+.24*(1-f)+.05
    path.push([0,v,u,size,bone])
    nodes.push(bone)
    parent=bone;y=v;z=u
  }
  m.cord(nodes[0],p.back,path,p.drop?.032:.026,.029,.76,m.lite?7:12)
  if(!m.lite){
    for(let j=-2;j<=2;j++){
      const locks=path.map(([x,y,z,r,joint],i)=>[x+.009*r*j,y-.009*r,z+.002*sin(i*.3),r,joint])
      m.cord(nodes[0],Math.abs(j)===2?p.base:p.back,locks,.009,.012,.77,5)
    }
  }
  if(p.bib>.31)m.cord(nodes[9],sock,path.slice(9).map(([x,y,z,r,joint])=>[x,y,z,r*1.21,joint]),.031,.031,.76,m.lite?6:10)
  return nodes
}

// Paint across the leg seams in the bind pose. Each light patch has a
// dark hairline at the edge and follows the body as the dog moves.
function coat(g,neck,p,site){
  const patches={
    'carreg-cennen':[[.18,.54,.109,.23],[-.04,.537,.142,.222]],
    criccieth:[[-.164,.47,.095,.144],[.067,.536,.048,.103]],
    dolforwyn:[[.084,.56,.116,.14],[-.039,.485,.038,.045]],
    dolwyddelan:[[-.014,.465,.177,.197],[-.183,.552,.055,.082]],
    swansea:[[-.12,.56,.176,.228],[.135,.492,.08,.123]],
    'castell-y-bere':[[.186,.633,.067,.089]],
    skenfrith:[[-.184,.455,.2,.164],[.05,.389,.13,.062]]
  }[site]
  const {position,color,skinIndex}=g.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    if(y<.28||z<-.326||z>.281||y>.69||skinIndex.getX(i)===neck.userData.index)continue
    const noise=.079*sin(95*z+12*x+21*y)+.1*sin(76*x+38*z+54*y)
    let mark=0
    for(const [a,b,w,h] of patches||[]){
      const r=((z-a+.13*x)/w)**2+((y-b)/h)**2+noise
      mark=max(mark,soft((1.12-r)*3.4))
    }
    const fade=soft((.685-y)/.095)*soft((y-.28)/.083)*soft((z+.326)/.052)*soft((.28-z)/.057)
    const stripe=site==='pennard'||site==='grosmont'?
      .34*soft((sin((z-.23*y)*112+.76*sin(42*y)+noise)+.24)*1.5):0
    const col=p.colour.fromBufferAttribute(color,i)
    col.lerp(p.white,mark*.91*fade).multiplyScalar((1-stripe*fade)*(.986+.17*noise))
    color.setXYZ(i,col.r,col.g,col.b)
  }
}

export function hound(T,{site,seed,lite=false,ground=()=>0}){
  const [,,dark,side,snout,bib,scale,drop,hue]=hounds[site]
  const root=new T.Group()
  root.name='Hound'
  const m=sculpt(T,lite)
  const p={base:new T.Color(side),back:new T.Color(dark),white:new T.Color(sock),
    mask:new T.Color(snout),colour:new T.Color(),dark,bib,drop,collar:hue,phase:hounds[site][9]}
  const {bone}=m
  const base=bone('Stance'),body=bone('Ribs',0,.55,0,base)
  const neck=bone('Neck',0,.013,.207,body)
  const head=bone('Skull',0,.216,.153,neck)
  const jaw=bone('Jaw',0,-.04,.077,head)
  const tongue=bone('Tongue',0,0,.048,jaw)
  const ears=sides.map(s=>bone('Ear '+s,s*.06,.058,.016,head))
  const eyes=sides.map(s=>bone('Eye '+s,s*.051,.028,.083,head))
  const b={root:base,body,neck,head,ears,jaw,tongue,eyes}
  trunk(T,m,b,p)
  face(T,m,b,p)
  collar(m,b,p)
  const legs=sides.flatMap(s=>[limb(m,b,p,s,true),limb(m,b,p,s,false)])
  const tail=brush(m,b,p)
  const dog=m.finish()
  coat(dog.geometry,neck,p,site)
  dog.name='Yard dog'
  dog.scale.setScalar(scale)
  dog.boundingSphere=new T.Sphere(new T.Vector3(0,.49,0),1.16)
  root.add(dog)
  const shadows=contacts(T,root,6,'Paw contacts')
  function slope(x,z){
    return [(ground(x+.04,z)-ground(x-.04,z))/.08,(ground(x,z+.04)-ground(x,z-.04))/.08]
  }
  function patch(x,z,w,d,o){
    const [a,b]=slope(x,z)
    shadows.add(x,ground(x,z),z,w*scale,d*scale,1,0,a,b,o)
  }
  function update(time){
    const t=time*(.93+.017*(seed%11))+p.phase,u=t%13
    const listen=beat(u,1.65,2.12,3.56,4.23)
    const wind=beat(u,4.6,5.4,7.1,7.59)
    const sniff=beat(u,8.26,9.38,10.91,11.85)
    const perk=beat(u,11.66,12.05,12.4,12.9)
    const pulse=sin(t*3.65)
    const breath=.6*pulse+.4*sin(t*5.19)
    const pant=(1-sniff)*(.5+.5*sin(5.44*t))*(1-listen)
    const lift=listen*(drop?.88:1)
    const facing=hounds[site][10]?-1:1
    body.scale.set(1+.014*breath,1+.009*breath,1)
    body.position.set(.017*lift,.55-.006*sniff+.003*pulse,-.009*lift)
    neck.rotation.set(.04+.034*pulse+.89*sniff-.12*wind,
      facing*(-.105-.19*listen+.29*wind-.11*perk),.04*sniff,'YXZ')
    head.rotation.set(.023*breath-.098*listen-.26*wind+.26*sniff+.062*sin(13*t)*sniff,
      facing*(-.31+.063*sin(2.25*t)-.57*listen+.39*wind+.23*sniff*sin(4.2*t)-.53*perk),
      .027*sin(t*2)+.32*listen-.097*perk,'YXZ')
    jaw.rotation.x=.021+.217*pant+.03*wind
    tongue.position.z=.048+.026*pant
    tongue.rotation.x=.17*pant
    const blink=beat(t%3.94,2.12,2.19,2.24,2.37)
    for(const [j,s] of sides.entries()){
      eyes[j].scale.y=1-.944*blink
      const flick=beat((t+1.9*j)%4.91,1.75,1.84,1.94,2.22)
      ears[j].rotation.set(-.09*sniff+.19*flick,-s*(.259*listen+.167*perk+.14*flick),
        s*(.025*sin(3*t)+.092*wind+.23*listen+.043*flick))
    }
    for(const [i,joint] of tail.entries()){
      const wag=(.042+.081*perk+.047*listen)*sin(t*(5.7+seed%11*.14)-i*.17)
      joint.rotation.set(.013*pulse+.054*perk-.022*sniff+.012*sin(t*5-i*.3),wag,0)
    }
    shadows.begin()
    patch(0,.035,.22,.506,.26)
    patch(0,.116,.135,.26,.19)
    for(const leg of legs){
      const {x,z,raise,front,paw,knee}=leg
      const high=raise?lift:0
      const u=x*scale,v=z*scale
      const h=ground(u,v+.021*scale)/scale
      const [a,d]=slope(u,v)
      paw.position.set(x,.032+h+.166*high,z+.082*high)
      paw.rotation.set(.86*high-Math.atan(d),0,Math.atan(a))
      knee.position.y=.325+h*.57+.062*high
      knee.position.z=(front?.131:-.166)+.058*high
      patch(u,v+.025*scale,.064,.096,.73*(1-high)**3)
    }
    shadows.end()
  }
  update(0)
  return {root,update}
}
