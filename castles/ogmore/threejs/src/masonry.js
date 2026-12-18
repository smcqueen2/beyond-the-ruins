import {panel,slit,slotted} from './courses.js'
import * as T from 'three'
import {option,axis,face,plan,pi,surface,tex,zone,sides,span} from './model.js'

// All dimensions are metres. Detail uses an independent stream, so changing a
// stone cannot change the vegetation, banners or contents of the courtyard.
let seed
function rnd(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
let lime,dress,grey,damp,wood,endgrain,strap,stud,bed,rock
export {block,rectangle,relief,ring,grain,dress,grey,rock,bed,wood,endgrain,strap,stud,damp}
export function prepare(){
 seed=87213
 const cut=(col,rough,scale=1.7)=>{
  const m=surface('rock_pitted_mossy',scale,col,0,rough)
  m.bumpMap=tex['rock_pitted_mossy-Diffuse'];m.bumpScale=.006
  return m
 }
 lime=cut(0x92adc5,.93)
 dress=cut(0xb1c9d8,.82)
 grey=cut(0x84abc9,.88,1.36)
 damp=cut(0x687986,.61,1.54)
 wood=surface('medieval_wood',1,0xd3b090,.73,.75)
 endgrain=surface('medieval_wood',1,0x94795c,.63,.56)
 strap=surface(null,1,0x615a53,0,.45);strap.metalness=.41
 stud=surface(null,1,0x867b6d,0,.38);stud.metalness=.58
 bed=surface('white_plaster_rough_01',1.63,0xb4ada6,0,.99)
 rock=cut(0x7797b9,.96)
}
const V=(f,p)=>f.pt(...p)
const delta=(p,q)=>q.clone().sub(p)
function shift(p,q,d){return p.clone().addScaledVector(delta(p,q).normalize(),d)}
// A recessed bed and a slightly uneven bevel, with independent end wear.
// The winding of the front polygon sets the direction of the exposed face.
function relief(f,m,points,recess,bevel,tone=1,grain=null){
 const p=points.map(a=>V(f,a)),n=p.length
 const u=delta(p[0],p[1]).normalize(),N=u.clone().cross(delta(p[0],p.at(-1))).normalize()
 const v=N.clone().cross(u)
 const pitch=bevel*rnd(.76,1.13)
 const inset=p.map((a,j)=>shift(shift(a,p[(j+1)%n],bevel*rnd(.6,1.55)),p[(j+n-1)%n],bevel*rnd(.6,1.55)))
 const shoulder=p.map(a=>a.clone().addScaledVector(N,-pitch))
 const base=p.map(a=>a.clone().addScaledVector(N,-recess))
 const offset=rnd(0,2),rise=rnd(0,1)
 const uv=q=>q.map(a=>{
  const d=delta(p[0],a)
  const x=d.dot(u),y=d.dot(v)
  return grain?grain(x,y):[x+offset,y+rise]
 })
 face(m,inset,tone,uv(inset))
 for(let i=0;i<n;i++){
  const j=(i+1)%n,q=[inset[i],shoulder[i],shoulder[j],inset[j]]
  face(m,q,tone*rnd(.91,1.06),uv(q))
  if(recess>pitch+.0005)face(m,[shoulder[i],base[i],base[j],shoulder[j]],tone*.86)
 }
}
function rectangle(f,m,x,y,z,w,h,d,b,t,grain){
 relief(f,m,[[x-w/2,y,z-h/2],[x+w/2,y,z-h/2],[x+w/2,y,z+h/2],[x-w/2,y,z+h/2]],d,b,t,grain)
}
function block(f,m,x,y,z,w,h,deep,t=1,b=.012){
 rectangle(f,m,x,y,z,w,h,deep,b,t)
}
function ashlar(f,left,right,low,high,rows,y,unit=.48){
 for(let i=0;i<rows;i++){
  const count=Math.max(1,Math.round((right-left)/unit+rnd(-.57,.57)))
  const step=(right-left)/count,height=(high-low)/rows
  let a=left
  for(let j=1;j<=count;j++){
   const b=j===count?right:left+step*(j+rnd(-.23,.23))
   const z=low+(i+.5)*height
   const t=rnd(.68,1.11),m=z<9.6?damp:rnd()<.65?grey:rock
   block(f,m,(a+b)*.5,y-rnd(.012,.029),z,b-a-.008,height-rnd(.006,.01),.055,t,rnd(.005,.012))
   a=b
  }
 }
}
function ring(f,r,z,a,b,inner,outer,front,d,m,t,wear){
 const point=(angle,radius)=>[Math.cos(angle)*radius,front,z+Math.sin(angle)*radius]
 relief(f,m,[point(a,r+inner),point(a,r+outer),point(b,r+outer),point(b,r+inner)],d,wear,t)
}
function portal(f,r,spring,foot,window=false){
 const b=window?.18:.327,N=window?11:19,rows=window?5:7
 const course=(spring-foot)/rows
 for(let s of [-1,1]){
  for(let i=0;i<rows;i++){
   const z=foot+(i+.5)*course
   const width=b+(i%2?.013:window?.05:.086)+rnd(-.01,.01)
   block(f,i===0&&!window?grey:dress,s*(r+width/2),window?-.105:rnd(-.176,-.14),z,width,course-.008,window?.26:.41,rnd(.78,1.08),window?.009:.015)
  }
  for(let [i,off] of [[0,-.074],[1,.002],[2,.058]]){
   const width=b+[.073,.127,.157][i]
   if(!window)block(f,dress,s*(r+b/2+.016),-.19-i*.027,spring+off,width,[.095,.049,.05][i],.4,.9,.007)
  }
 }
 for(let j=0;j<N;j++){
  const a=pi*(j+.013)/N,e=pi*(j+.987)/N,key=j===(N-1)/2
  const band=b+(key?b*.22:0)+rnd(-.009,.009)
  const y=(window?-.12:-.19)+rnd(-.014,.012)-(key?.038:0)
  const point=(k,l)=>[l*Math.cos(k*pi/N),spring+l*Math.sin(k*pi/N)]
  f.prism(bed,[point(j,r+.013),point(j,r+b+.028),point(j+1,r+b+.028),point(j+1,r+.013)],window?-.068:-.126,window?.178:.227)
  ring(f,r,spring,a,e,0,band,y,window?.27:.43,dress,rnd(.75,1.07),window?.008:.015)
  if(!window){
   ring(f,r,spring,a,e,.013,.069,y-.032,.06,dress,rnd(.75,.96),.007)
   ring(f,r,spring,a,e,b+.081,b+.156,-.119,.16,grey,rnd(.88,1.13),.009)
  }
 }
}
// Each radial section of the window has a narrow throat and a wider reveal
// towards the upper room. There is no backing plane across the opening.
function windowBay(f,w,top){
 const sill=13.89,spring=15.11
 const bands=[[0,.378],[.18,.378],[.82,.72]]
 for(let j=0;j<2;j++){
  const [a,r]=bands[j],[b,R]=bands[j+1]
  for(const s of [-1,1]){
   const points=[[s*r,a],[s*w/2,a],[s*w/2,b],[s*R,b]]
   if(s<0)points.reverse()
   const low=points.map(([x,y])=>[x,y,sill]),high=points.map(([x,y])=>[x,y,top])
   for(let i=0;i<4;i++){const k=(i+1)%4;f.face(i===3?lime:rock,[low[i],low[k],high[k],high[i]])}
  }
  const arc=(y,r,i)=>[r*Math.cos(i*pi/16),y,spring+r*Math.sin(i*pi/16)]
  for(let i=0;i<16;i++){
   const A=arc(a,r,i),B=arc(a,r,i+1),C=arc(b,R,i+1),D=arc(b,R,i)
   const high=([x,y])=>[x,y,top]
   f.face(lime,[A,B,C,D])
   f.face(rock,[B,A,high(A),high(B)])
   f.face(rock,[D,C,high(C),high(D)])
  }
 }
 // Continuous facing courses either side of the cut, lintel and projecting sill.
 for(const s of [-1,1]){
  const g=f.sub(s*(w/2+.57)/2,0)
  ashlar(g,-(w/2-.57)/2,(w/2-.57)/2,sill,top-.24,10,0,.44)
 }
 ashlar(f,-.57,.57,15.68,top-.24,3,0,.42)
 block(f,dress,0,-.213,sill-.091,1.34,.177,1.07,.99,.013)
 block(f,grey,0,-.143,sill-.207,1.13,.063,.23,.82,.007)
 portal(f,.36,spring,sill,true)
 for(let j=-1;j<=1;j++){
  const upper=spring+Math.sqrt(.378**2-(.19*j)**2)
  f.box(strap,j*.19,.21,(sill+upper)*.5,.026,.029,upper-sill)
 }
 for(const z of [14.28,15.065])f.box(strap,0,.19,z,.77,.029,.028)
}
function passage(g,d){
 const z=11.31,r=1.41
 // Radial lining with staggered joints along the barrel. The main shell backs the mortar.
 for(let row=0;row<8;row++){
  const y0=-d/2+.185+row*(d-.37)/8,y1=y0+(d-.37)/8-.012
  const count=13+row%2
  for(let j=0;j<count;j++){
   const a=pi*(j+.014)/count,b=pi*(j+.986)/count,R=r+rnd(-.006,.013)
   const point=(angle,y)=>[R*Math.cos(angle),y,z+R*Math.sin(angle)]
   relief(g,rnd()<.6?grey:lime,[point(a,y0),point(b,y0),point(b,y1),point(a,y1)],.133,.012,rnd(.73,1.06))
  }
 }
 for(const s of [-1,1]){
  const side=g.sub(s*1.495,0,-s*pi/2)
  ashlar(side,-d/2,d/2,9.2,z,8,-.037,.5)
  block(side,dress,0,-.148,z-.045,d,.104,.15,.85,.01)
 }
 // Slightly uneven paving, bedding beneath, aligned with the bridge surface.
 g.box(bed,0,0,9.08,2.99,d+.18,.266)
 for(let j=0;j<8;j++){
  const count=5+j%2
  const length=(d+.12)/8
  for(let i=0;i<count;i++){
   const a=(i/count-.5)*2.91+.006,b=((i+1)/count-.5)*2.91-.006
   const u=-d/2-.05+j*length,v=u+length-.009,h=rnd(9.231,9.243)
   relief(g,rnd()<.4?damp:rock,[[a,u,h],[b,u,h],[b,v,h],[a,v,h]],.062,.009,rnd(.65,1))
  }
 }
}

// The source timber grain runs along V. Only narrow grain strips are used
// so the photographed fixings do not substitute for the actual ironwork.
function grain(width){
 const u=(Math.floor(rnd(0,18))+.47)/18,v=rnd()
 return (x,y)=>[u+(x/width-.5)*.032,v+y/2.8]
}
function peg(f,x,y,z,r=.024,m=stud){
 const pt=(i,scale,d)=>[x+scale*r*Math.cos(i*pi/4),y+d,z+scale*r*Math.sin(i*pi/4)]
 const cap=Array.from({length:8},(_,i)=>pt(i,.72,-.012))
 f.face(m,cap)
 for(let i=0;i<8;i++)f.face(m,[cap[i],pt(i,1,.008),pt(i+1,1,.008),cap[(i+1)%8]])
}
function doors(g){
 for(const sign of [-1,1]){
  const f=g.sub(sign*1.278,-.846,-sign*pi/2)
  f.box(endgrain,0,.071,10.49,1.4,.11,2.46)
  for(let i=0;i<7;i++){
   const x=(i-3)*.2,h=2.46+rnd(-.007,.007)
   rectangle(f,wood,x,-.001,9.26+h/2,.196,h,.049,.005,rnd(.66,1.18),grain(.196))
  }
  for(let [i,z] of [9.53,10.42,11.44].entries()){
   const half=i===1?.487:.645
   rectangle(f,strap,0,-.036,z,2*half,.098,.047,.005,1)
   for(let j=-3;j<=3;j++)if(Math.abs(j*.2)<half)peg(f,j*.2,-.044,z,.022)
   for(const k of [-1,1]){
    const x=k*half
    f.face(strap,[[x,-.039,z-.094],[x+.06,-.039,z],[x,-.039,z+.094],[x-.06,-.039,z]])
   }
   if(i!==1)f.box(strap,sign*.663,-.012,z,.074,.168,.218)
  }
  // Forged pull ring on a diamond plate.
  const x=-sign*.425,z=10.56
  f.face(strap,[[x,-.043,z-.136],[x+.088,-.043,z],[x,-.043,z+.136],[x-.088,-.043,z]])
  peg(f,x,-.067,z+.025,.035)
  const p=j=>[x+.081*Math.cos(pi*j/9),-.093,z-.047+.081*Math.sin(pi*j/9)]
  for(let j=0;j<18;j++)f.beam(p(j),p(j+1),.018,stud)
 }
}
export function entrance(g,w,d,stone,battlements,banner,rand){
 const r=1.49,h=11.31,top=16.55
 g.box(stone,-3.32,0,10.35,1.62,2.44,7.55)
 battlements(g.sub(-3.31,-.91),1.64,14.1)
 for(const s of [-1,1])g.box(stone,s*(r+w/2)/2,0,9.445,w/2-r,d,8.89)
 for(let j=0;j<32;j++){
  const p=i=>[r*Math.cos(pi*i/32),h+r*Math.sin(pi*i/32)]
  g.prism(bed,[p(j+1),p(j),[p(j)[0],13.89],[p(j+1)[0],13.89]],-d/2,d/2)
 }
 for(const [f,len] of sides(g.sub(-3.32,0),1.62,2.44))panel('gate pier',f,len,6.6,14.1,[],1.13)
 g.box(endgrain,0,0,16.49,w-.07,d-.07,.117)
 for(let j=-1;j<=1;j++)g.box(wood,0,j*.72,16.34,w-.06,.145,.176)
 for(let [j,[f,l]] of sides(g,w,d).entries()){
  battlements(f.sub(0,.29),l,top)
  for(let i=0;i<5;i++){
   const step=(l+.21)/5
   block(f,dress,(i-2)*step,-.175,top-.14,step-.008,.2,.23,rnd(.69,.96))
  }
  if(j%2===0){
   // Consume the old arch and window joint stream to preserve the rest of the site.
   for(let i=0;i<48;i++)rand()
   for(const s of [-1,1]){
    const start=1.735
    const ext=f.sub(s*(start+w/2)*.5,0)
    ashlar(ext,-(w/2-start)/2,(w/2-start)/2,8.22,13.89,21,0,.426)
    // The opening narrows towards the crown. Fill its spandrels with ragstone.
    for(let k=0;k<9;k++){
     const low=11.31+.26*k
     const edge=Math.sqrt(Math.max(0,1.82**2-(low-11.31)**2))
     if(edge>=start-.11)continue
     const mate=f.sub(s*(start+edge)/2,0)
     ashlar(mate,-(start-edge)/2,(start-edge)/2,low,low+.26,1,0,.409)
    }
   }
   ashlar(f,-1.735,1.735,13.65,13.89,1,0,.48)
   portal(f,1.41,h,9.2)
   windowBay(f,l,top)
   for(const s of [-1,1])if(!j)banner(f,s*1.76,16,2.62)
  }else{
   slotted(f,l-.06,.76,13.89,16.55,[0],15.32,stone,'gate')
   panel('gate sides',f,l-.06,5.7,16.32,[slit(0,15.32)],1.07)
  }
 }
 passage(g,d)
 doors(g)
}
export function curtainStrip(f,l,w){
 const side=f.sub(0,w/2,pi)
 // The outer face runs away from the right jamb.
 ashlar(side,-l/2,l/2,8.39,13.41,19,0,.515)
 for(let j=0;j<4;j++)block(side,grey,(j-1.5)*l/4,-.123,13.493,l/4-.011,.184,.184,.82)
}
// Keep the lowered span as the diffuse bounce proxy for the offline export.
// Isolate its boards at runtime so all subsequent seeded stonework stays aligned.
export function bridgeDeck(br,l,width,stone,oak,dark,rand,turning=false){
 const deck=x=>9.245+Math.min(0,x+3)*.113
 // The span and both landing coordinates stay fixed.
 for(let j=0;j<77;j++){
  if(turning&&j===31)option('bridgeProxy')
  if(turning&&j===65)option()
  const x=-l/2+(j+.5)*l/77,t=rand(.7,1.08)
  if(j<51){
   br.box(oak,x,0,deck(x)-.083,l/77-.007,width,.162,t)
   continue
  }
  const z=deck(x)-.002,w=l/77-.007,a=x-w/2,b=x+w/2,c=width/2
  const wet=j%4===2||j>73
  relief(br,wet?endgrain:wood,[[a,-c,z],[b,-c,z],[b,c,z],[a,c,z]],.163,.005,t,grain(w))
  br.face(endgrain,[[a,c,z-.163],[b,c,z-.163],[b,-c,z-.163],[a,-c,z-.163]])
  for(const s of [-1,1]){
   const y=s*1.14
   br.box(strap,x,y,z,.029,.029,.008)
  }
 }
 for(const s of [-1,1]){
  const y=s*1.31
  const last=turning?4:7
  for(let i=0;i<=last;i++){
   const x=(i/10-.5)*l
   br.box(dark,x,y,deck(x)+.36,.165,.17,1.55)
   const f=br.sub(x,y-s*.085,s===1?0:pi)
   for(const z of [.5,1]){
    peg(f,0,-.009,deck(x)+z,.027)
    if(i===last||i===0)f.box(strap,0,0,deck(x)+z,.155,.014,.123)
   }
   br.box(endgrain,x,y,deck(x)+1.135,.182,.184,.042)
   if(i===last){
    if(turning)br.box(dark,x,y,(deck(x)+4)/2,.29,.27,deck(x)-4)
    continue
   }
   for(const z of [-.24,.5,1]){
    const A=br.pt(x,y,deck(x)+z),B=br.pt(x+l/10,y,deck(x+l/10)+z)
    const across=delta(A,br.pt(x,y+.07,deck(x)+z)),up=delta(A,B).normalize().cross(across).multiplyScalar(1.057)
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,k])=>across.clone().multiplyScalar(i).addScaledVector(up,k))
    for(let j=0;j<4;j++){
     const u=corners[j],v=corners[(j+1)%4],uv=grain(.14),L=A.distanceTo(B)
     face(wood,[A.clone().add(u),B.clone().add(u),B.clone().add(v),A.clone().add(v)],.93,[uv(0,0),uv(0,L),uv(.14,L),uv(.14,0)])
    }
   }
   if(i%2===0)br.box(dark,x,y,(deck(x)+4)/2,.29,.27,deck(x)-4)
  }
  const start=2.965,end=6.75
  br.box(stone,(start+end)*.5,s*1.68,7.2,end-start,.56,5.04)
  panel('bridge cheeks',br.sub((start+end)*.5,s*1.96,s===1?pi:0),end-start,5,9.69,[],1.18)
  for(const sign of [-1,1])panel('bridge ends',br.sub(sign===1?end:start,s*1.68,sign*pi/2),.56,5,9.69)
  const f=br.sub((start+end)*.5,s*1.4,s===1?0:pi)
  ashlar(f,-(end-start)/2,(end-start)/2,9.19,9.7,2,0,.47)
  for(let j=0;j<7;j++){
   const size=(end-start)/7,x=start+j*size+.005,X=x+size-.01
   const y=s*1.68,z=9.812+rnd(-.009,.008)
   relief(br,j%3?grey:lime,[[x,y-.33,z],[X,y-.33,z],[X,y+.33,z],[x,y+.33,z]],.129,.015,rnd(.79,1.08))
  }
 }
 if(!turning)br.box(stone,5.52,0,6.54,4.81,3,5.04)
 else{
  // Hollow masonry under the heel. The ramplike toe faces the ditch.
  br.box(stone,6.67,0,6.54,2.51,3,5.04)
  br.prism(stone,[[1.42,4.1],[2.66,4.1],[2.66,8.47],[2.21,8.47]],-1.49,1.49)
  br.box(stone,4,0,5.56,3.04,3,.45)
  for(const s of [-1,1])br.box(stone,2.58,s*1.69,6.45,.78,.56,4.04)
 }
 for(const [i,[side,len]] of sides(br.sub(5.52,0),4.81,3).entries()){
  if(turning&&i===3){
   // Project the existing coursing onto the splay after the stones have
   // been laid out. This preserves the random stream for the entire ward.
   const emit=side.face.bind(side)
   side.face=(m,points,...args)=>emit(m,points.map(([x,y,z])=>{
    const h=4.1+(z-4.1)*4.37/4.95
    return [x,y-.905-(8.47-h)*.79/4.37,h]
   }),...args)
  }
  panel('abutment',side,len,4.1,9.05,[],1.23)
 }
}
