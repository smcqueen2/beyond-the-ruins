import {panel,slit,slotted,refitCellar} from './courses.js'
import {facing} from './study.js'
import {option} from './model.js'
import {southRange,tower,dwelling as house,crown as battlements,roof,start,curtainDetails,stockade} from './architecture.js'
import {prepare,entrance,bridgeDeck,curtainStrip} from './masonry.js'
import * as T from 'three'
import {cloth,zone,scene,Frame,axis,sides,span,pi,plan,rand,surface} from './model.js'
import {height,palisade,wings} from './land.js'
let stone,trim,tile,oak,dark,iron,plaster,shadow,brass,red,wool
const R=rand
function palette(){
 stone=surface('old_stone_wall',2.98,0xf4f7f9,1.22)
 trim=surface('white_plaster_rough_01',1.4,0xfff3d9)
 tile=surface('roof_slates_03',3.25,0xa2aec0,1,.72)
 oak=surface('medieval_wood',2.25,0xe0bc99,.72)
 dark=surface('medieval_wood',1.8,0xa18b74,.6)
 iron=surface(null,1,0x312e2b,0,.5)
 brass=surface(null,1,0xd9a74b,0,.42);brass.metalness=.42
 plaster=surface('white_plaster_rough_01',1.8,0xf4e3c4)
 shadow=surface(null,1,0x161412)
 red=surface('white_plaster_rough_01',1.6,0xc52321)
 wool=surface(null,1,0xe7cf8c)
 red.fabric=wool.fabric=true
 prepare()
 start({stone,oak,dark,shadow,tile,plaster})
 stone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;')
  s.fragmentShader='varying vec3 wp;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 st=vec2(wp.x*.8+wp.z*.56,wp.y);
    float wear=texture2D(map,st/10.0+0.12).g;
    float wet=1.0-smoothstep(7.5,11.,wp.y+wear*3.);
    diffuseColor.rgb=mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb,vec3(.28,.57,.15))),.48);
    diffuseColor.rgb*=vec3(1.05,1.13,1.19)*(.62+2.18*wear)*mix(vec3(1.),vec3(.44,.51,.39),wet);
  `)
 }
}
function arch(f,x,z,r,h,door=false,band=.17){
 // Recess and radial voussoirs, with individual jambs.
 const a=h+z, n=13
 if(door!=='open'){
  const m=door?oak:shadow
  f.box(m,x,-.021,z+h/2,2*r,.05,h)
  for(let i=0;i<n;i++){
   const pt=j=>[x+r*Math.cos(j*pi/n),a+r*Math.sin(j*pi/n)]
   f.prism(m,[[x,a],pt(i),pt(i+1)],-.045,.012)
  }
  if(door){
   f.box(iron,x,-.052,z+h*.56,.035,.018,h*1.1)
   for(let k of [-1,1])for(let v of [.2,.82]){
    f.box(iron,x+k*r*.64,-.058,z+h*v,r*.72,.035,.065)
    f.box(brass,x+k*r*.35,-.083,z+h*v,.036,.025,.036)
   }
  }else{
   for(let k=-1;k<=1;k++)f.box(iron,x+k*r*.5,-.057,z+h*.5+r*.37,.031,.03,h+r*.74)
   f.box(oak,x,-.058,a-.18,2*r,.045,.045)
   f.box(trim,x,-.105,z-.072,2*r+band*2.6,.37,.14,.89)
  }
 }
 for(let k of [-1,1]){
  let count=Math.ceil(h/.32)
  for(let i=0;i<count;i++)f.box(trim,x+k*(r+band*.5),-.063,z+(i+.5)*h/count,band,.19,h/count-.008,R(.7,1))
  f.box(trim,x+k*(r+band*.5),-.078,a-.05,band+.09,.25,.105,.93)
 }
 for(let i=0;i<n;i++){
  const pt=(j,b)=>[x+(r+b)*Math.cos(pi*j/n),a+(r+b)*Math.sin(pi*j/n)]
  const t=band*(i==6?1.25:1)
  f.prism(trim,[pt(i,0),pt(i,t),pt(i+.98,t),pt(i+.98,0)],-.173,.025,R(.71,1))
 }
}
// Remove the speculative wall hangings. Retain the random sequence so
// mortar, roofs, yard furnishings and all other construction stay stable.
function banner(){for(let i=0;i<24;i++)R(.92,1)}
function pennant(f,z){
 option('flags')
 f.box(oak,0,0,z+2.75,.102,.102,5.9)
 f.box(brass,0,0,z+5.73,.17,.17,.23)
 const g=f.sub(0,0,1.06),top=z+5.48
 cloth({frame:g,top,length:2.04,flying:true})
 const point=(u,v)=>[u*2.04+.035,.18*Math.sin(u*9)*u+.08*Math.sin(u*14),top-.2*u+.08*Math.sin(u*9)-v*2.16]
 for(let i=0;i<36;i++){
  const a=i/36,b=(i+1)/36
  g.face(wool,[point(a,1),point(b,1),point(b,0),point(a,0)],1,[[a,0],[b,0],[b,1],[a,1]])
 }
 cloth(null);option()
}
function curtain(){
 for(let i=0;i<10;i++){
  let [f,l]=span(plan.ward[i],plan.ward[i+1]),w=i>=7?1.13:1.44,z=13.62+i*.003
  const outward=f.sub(0,w/2,pi),slots=[]
  if(i!==9)for(let x=-l/2+1.4;x<l/2;x+=3.95){
   if(l/2-x<.8||([5,7].includes(i)&&Math.abs(x-l*.23)<1.54))continue
   slots.push(-x)
  }
  slots.reverse()
  slotted(outward,l+.41,w,4,z,slots,11.94,stone,'curtain')
  if(i!==9)panel('curtain exterior',outward,l+.41,4.94,z-.243,slots.map(x=>slit(x,11.94)),1.29)
  panel('curtain interior',f.sub(0,-w/2),l+.41,5.46,z-.219,slots.map(x=>[-x,.395,11.175,.87,'slot']),1.24)
  for(const side of [-1,1])panel('curtain ends',f.sub(side*(l+.41)/2,0,side*pi/2),w,6,z-.22,[],1.23)
  f.box(trim,0,0,z-.124,l+.44,w+.18,.19,.66)
  battlements(f.sub(0,w/2-.295),l+.35,z)
  if(i===9)curtainStrip(f,l,w)

  if(i===5||i===7){
   const t=f.sub(l*.23,w/2+1.02,pi)
   for(const [k,[g,len]] of sides(t,2.48,2.33).entries()){
    slotted(g,len,.55,4.4,15,k===0?[0]:[],13.13,stone,'flank')
    panel('flank',g,len,5.8,14.98,k===0?[slit(0,13.13)]:[],1.13)
   }
   t.box(trim,0,0,14.64,2.64,2.5,.18,.68)

   roof(t,2.52,2.35,15,.83,.17)
  }
  if(i>=7){
   curtainDetails(f,l,w,z)
   f.box(oak,0,-w/2-.47,z-.11,l,.99,.18)
   for(let j=-l/2+.53;j<l/2;j+=1.7){
    f.box(dark,j,-w/2-.54,z-.27,.18,1.19,.17)
    f.beam([j,-w/2,z-1.46],[j,-w/2-1,z-.27],.153,dark)
   }
  }
 }
}
function gate(turning){
 const [a,d,w]=axis(plan.gate),g=a.sub(0,0,-pi/2)
 entrance(g,w,d,stone,battlements,banner,rand)
 zone('bridge')
 bridgeDeck(...axis(plan.bridge),stone,oak,dark,rand,turning)
}
// Cross-walls at the tidal ditch, on the two lines shown in Salter's plan.
// The level of the coping, stonework and the clear span are reconstructions.
function wingWalls(){
 for(const {start,end,throat,crest,rise} of wings){
  const [axis,length]=span(start,end),f=axis.sub(-length/2,0)
  const top=x=>crest+rise*Math.max(0,(x/length-.45)/.55)
  const r=.92,spring=6.03,left=throat-r,right=throat+r
  for(const side of [-1,1]){
   const g=f.sub(length/2,.55*side,side===1?pi:0)
   panel('wings',g,length,4,crest+rise,[[side*(length/2-throat),1.18,4,spring-4]],1.15,'',x=>top(length/2-side*x)-.015)
  }
  for(const [g,len] of sides(f,1.13,1.38))panel('wing pier',g,len,4,crest,[],1.19)
  const section=(a,b,lo,hi)=>f.prism(stone,[[a,lo],[b,hi],[b,top(b)],[a,top(a)]],-.55,.55,.89)
  section(-.19,left,3.7,3.7)
  section(right,length*.45,3.7,3.7)
  section(length*.45,length,3.7,3.7)
  // Through opening, with a recessed barrel and individually cut voussoirs.
  const pt=(a,d)=>[throat-d*Math.cos(a),spring+d*Math.sin(a)]
  for(let i=0;i<13;i++){
   const a=i*pi/13,b=(i+1)*pi/13,p=pt(a,r),q=pt(b,r)
   section(p[0],q[0],p[1],q[1])
   const outer=i===6?1.345:1.245
   f.prism(stone,[pt(a+.005,r-.012),pt(b-.005,r-.012),pt(b-.005,outer),pt(a+.005,outer)],-.643,.643,1.09+(i*7%5)*.058)
  }
  for(let s of [-1,1])for(let i=0;i<6;i++)
   f.box(stone,throat+s*(r+.154),0,spring-.145-i*.29,.332,1.28,.28,1.18+.06*(i%3))
  const count=Math.ceil(length/.61)
  for(let i=0;i<count;i++){
   const a=length*i/count,b=length*(i+1)/count-.009
   f.prism(stone,[[a,top(a)-.04],[b,top(b)-.04],[b,top(b)+.13],[a,top(a)+.13]],-.62,.62,1.08+(i*3%7)*.04)
  }
  // Masonry stop covers the last stake and steps down to the bank.
  f.box(stone,0,0,(crest+3.9)/2,1.13,1.38,crest-3.9)
  f.box(stone,0,0,crest+.145,1.26,1.49,.29,1.17)
 }
}
function bailey(entry){
 let [h,w,d]=axis(plan.hall)
 h=h.sub(-.28,-1.04)
 house(h,w-.65,d-.51,7.97,12.38,3.16)
 h.box(oak,1.6,0,15.67,2.25,1.6,1.35)
 for(let s of [-1,1])for(let j=0;j<4;j++)h.box(dark,1.6,s*.82,15.73+j*.16,2.12,.1,.082)
 roof(h.sub(1.6,0),2.24,1.61,16.35,.78,.17)
 zone('kitchen')
 house(new Frame(-10.1,19.41,-.49),6.16,5.68,8.4,11.43,2.37)
 let [e,ew,ed]=axis(plan.cellar)
 e=e.sub(0,0,pi/2)
 zone('lodging')
 house(e,ed,ew,11.55,14.83,2.65,true)
 option()
 let face=e.sub(0,ew/2,pi)
 arch(face,0,entry?.sill??8.86,.75,1.66,true)
 if(entry){
  refitCellar(entry.sill)
  // A low stone sill beds into the levelled earth and supports both jambs.
  face.box(trim,0,-.165,entry.sill-.085,1.96,.43,.17,.81)
 }

 zone('outer');option('house')
 house(...axis(plan.precursor),7.59,10.89,2.25,false,'house')
 option();zone('wings');wingWalls();zone('bailey')
 for(let i=0;i<plan.outer.length-1;i++){
  let [t,l]=span(plan.outer[i],plan.outer[i+1]),n=Math.ceil(l/.237)
  const u=i===0?palisade[0]:plan.outer[i],v=i===plan.outer.length-2?palisade.at(-1):plan.outer[i+1]
  const [a,len]=span(u,v)
  if(i===5){
   for(const side of [-1,1])stockade(a.sub(side*(len/4+.99),0),len/2-1.98)
  }else stockade(a,len)
  for(let j=0;j<n;j++){
   const x=(j+.5)*l/n-l/2,p=t.pt(x,0,0),y=height(p.x,-p.z)+R(2.06,2.23)
   if(i===5&&Math.abs(x)<1.96)continue
   // Preserve the original random stream for all subsequent buildings.
   const shade=R(.62,1.12)
   if((i===0&&p.x>palisade[0][0])||(i===plan.outer.length-2&&p.x>palisade.at(-1)[0]))continue
   t.box(oak,x,0,y-1.44,l/n-.009,.23,2.88,shade)
   t.prism(oak,[[x-l/n*.47,y],[x+l/n*.47,y],[x,y+.226]],-.107,.107)
  }
 }
 zone('yard');option('yard')
 // Yard furniture, market awning and coopered barrels
 for(let j=0;j<18;j++){
  const x=R(-2,2),y=R(-1,1)
  const angle=R(0,6)
  let t=(j<8?h.sub(5,-5.65):e.sub(1,5.65)).sub(x,y,angle),z=height(t.x,t.y)
  if(entry&&j>=8)[t,z]=entry.supply(j-8,angle)
  if(j%3===0)t.box(oak,0,0,z+.356,.87,.67,.74)
  else for(let i=0;i<12;i++){
   let a=t.sub(0,0,i*pi/6)
   a.box(oak,0,-.288,z+.41,.155,.081,.84,R(.77,1))
   for(let v of [.11,.68])a.box(iron,0,-.334,z+v,.183,.025,.057)
   a.face(dark,[[0,0,z+.82],[.09,-.3,z+.82],[-.09,-.3,z+.82]])
  }
 }
 let stall=h.sub(-5.52,-5.54)
 for(let s of [-1,1]){
  stall.box(oak,s*2,-1.35,9.11,.109,.112,2.85)
  stall.box(dark,s*2,1.8,9.57,.12,.12,3.39)
 }
 for(let i=0;i<11;i++){
  let a=(i-5.5)*.4,b=a+.4,m=i%2?wool:red
  stall.face(m,[[a,-1.44,10.42],[b,-1.44,10.42],[b,1.85,11.29],[a,1.85,11.29]])
  stall.box(m,a+.2,-1.44,10.32,.399,.04,.24)
 }
 stall.box(oak,0,-.99,8.31,3.78,.77,.93)
 provisions(stall)
}
export function castle({turning=false,entry}={}){palette();zone('keep');tower(banner,pennant);zone('curtain');curtain();zone('gate');gate(turning);zone('hall');bailey(entry);yard();option();southRange();facing();zone('')}

function yard(){
 const f=new Frame(4.48,13.52,.3)
 // Trestle tables and benches beside the market canopy.
 for(let j=0;j<2;j++){
  let a=f.sub(3.45*j-3,0,-.09*j),z=height(a.x,a.y)
  for(let s of [-1,1]){
   a.box(oak,0,s*.94,z+.45,2.65,.34,.092)
   for(let k of [-1,1]){
    a.box(dark,k*1.03,s*.94,z+.12,.169,.28,.59)
    a.beam([k*.96,s*.39,z-.1],[k*.96,-s*.21,z+.75],.125,dark)
   }
  }
  for(let k of [-1,0,1])a.box(oak,0,k*.31,z+.812,2.84,.297,.13)
  a.box(dark,0,0,z+.43,2.22,.109,.11)
 }
 // A two-wheel handcart, with rims, spokes and tilt shafts.
 const c=new Frame(9.3,9.31,-.89),z=height(c.x,c.y)
 for(let s of [-1,1]){
  let q=c.sub(0,s*.87)
  const point=(i,r)=>[Math.cos(pi*i/12)*r,0,z+.616+Math.sin(pi*i/12)*r]
  for(let i=0;i<24;i++){
   q.beam(point(i,.582),point(i+1,.582),.094,oak,.081)
   q.beam(point(i,.625),point(i+1,.625),.097,iron,.025)
   if(i%2===0)q.beam(point(i,0),point(i,.561),.046,oak)
  }
  c.beam([-.97,s*.49,z+.61],[2.6,s*.49,z+.13],.12,dark)
  for(let i=0;i<3;i++)c.box(oak,0,s*.66,z+.82+i*.186,1.89,.076,.166)
  for(let k of [-1,1])c.box(dark,k*.78,s*.708,z+.96,.08,.074,.73)
 }
 c.box(oak,0,0,z+.61,.2,2,.2)
 c.box(oak,0,0,z+.718,1.87,1.35,.12)
 logs(c,z+.775,7,3)
 // Family of small lathed pots and woven baskets, on the counter and floor.
 let clay=surface('white_plaster_rough_01',.68,0xce8150)
 for(let j=0;j<19;j++){
  const t=j<10?axis(plan.hall)[0].sub(-7.35+j*.333,-7.57):new Frame(8.55+((j-10)%3)*.68,18.89+Math.floor((j-10)/3)*.66)
  let h=j<10?8.78:height(t.x,t.y),r=R(.094,.151)*(j<10?1:1.9),steps=[.63,1,.94,.55,.56],m=j%3?clay:trim
  for(let k=0;k<12;k++){
   let pt=(i,b)=>[Math.cos(i*pi/6)*steps[b]*r,Math.sin(i*pi/6)*steps[b]*r,h+b*r*.51]
   for(let l=0;l<4;l++)t.face(m,[pt(k,l),pt(k+1,l),pt(k+1,l+1),pt(k,l+1)])
   t.face(shadow,[pt(k,4),pt(k+1,4),[0,0,h+r*2]])
  }
 }
}
// Supplies for the hearth. The cut ends sit flush with the bark.
function logs(f,z,count,rows){
 for(let j=0;j<rows;j++)for(let i=0;i<count-j;i++){
  const x=(i-(count-j-1)*.5)*.172,h=z+.081+.148*j,y=.06*Math.sin(3*i+j*7)
  const r=.085+.004*Math.cos(4*i+j)
  const pt=(k,b)=>[x+r*Math.cos(k*pi/4),y+b,h+r*Math.sin(k*pi/4)]
  const l=.52+.056*Math.sin(i*1.56+j)
  for(let k=0;k<8;k++){
   f.face(dark,[pt(k,-l),pt(k,l),pt(k+1,l),pt(k+1,-l)],.61+.25*Math.sin(i+4*k))
   for(let s of [-1,1])f.face(oak,[pt(k,s*l),pt(k+1,s*l),[x,y+s*l,h]],1.34)
  }
 }
}
function provisions(stall){
 const t=stall.sub(2.96,.45)
 logs(t,height(t.x,t.y)-.02,9,5)
 // Open osier baskets with alternating courses and arched handles.
 function basket(f,r,h){
  const z=height(f.x,f.y)-.028
  const pt=(i,j)=>{
   const a=pi*i/12,l=r*(.63+.37*Math.sin(j*.19))+.006*Math.cos(pi*(j+i))
   return [l*Math.cos(a),l*Math.sin(a),z+h*j/10]
  }
  for(let i=0;i<24;i++){
   for(let j=0;j<10;j++)f.face(oak,[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],.87+.23*Math.cos(i*pi+j*pi))
   f.beam(pt(i,10),pt(i+1,10),.032,oak)
   f.face(dark,[pt(i,0),pt(i+1,0),[0,0,z]])
   if(i%2===0)f.beam(pt(i,0),pt(i,10),.014,dark)
  }
  const a=j=>[r*Math.cos(pi*j/16),0,z+h-.015+.84*r*Math.sin(pi*j/16)]
  for(let i=0;i<16;i++)f.beam(a(i),a(i+1),.026,oak)
 }
 for(const [x,y,r] of [[-2.5,-.5,.37],[-2.75,.29,.3],[2.5,-1.1,.33],[3.21,-1.36,.28]])basket(stall.sub(x,y,x),r,r*1.21)
 // A wooden mallet and a folded length of cloth on the near trestle.
 const f=new Frame(4.48,13.52,.3).sub(.45,0,-.09),z=height(f.x,f.y)+.877
 f.beam([-.95,-.29,z+.031],[-.48,.17,z+.055],.053,oak)
 f.beam([-.581,.238,z+.074],[-.39,.042,z+.074],.146,dark)
 for(let i=0;i<4;i++)f.box(wool,.72,-.004+i*.011,z+.014+i*.027,.69,.66,.028,.65)
}
