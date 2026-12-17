import {offices} from './offices.js'
import {panel,slit,slotted,turret} from './courses.js'
import {pi,axis,plan,sides,zone,option} from './model.js'
import {block,rectangle,relief,ring,grain,dress,grey,rock,bed,wood,endgrain,strap,stud,damp} from './masonry.js'
import {openingSlit,mouths} from './study.js'
let seed
const R=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
let stone,oak,dark,shadow,tile,plaster
export function start(palette){
 seed=319728
 ;({stone,oak,dark,shadow,tile,plaster}=palette)
}
// Split the wall into solid piers, lintels and curved spandrels. Recesses
// are open from the outside to a short return inside each building.
function opening(g,r,sill,spring,material,depth,door,shutters,scale,through){
 const trim=door?.235:.163
 const count=door?13:9
 const h=spring-sill
 const pt=(a,d)=>[d*Math.cos(a),spring+d*Math.sin(a)]
 const rise=spring+r+.027
 for(let i=0;i<count;i++){
  const a=i*pi/count,b=(i+1)*pi/count
  const p=pt(a,r),q=pt(b,r)
  g.prism(material,[q,p,[p[0],rise],[q[0],rise]],0,depth)
  ring(g,r,spring,a+.005,b-.005,-.012,trim+(i===(count>>1)?.044:0),-.119-R(0,.023),.27,dress,R(.78,1.06),.009)
 }
 const back=door?.275:depth+.92
 // Dark floorboards, lime reveals, back wall and joists visible through the throat.
 if(!door){
  if(through){
   // Walkable room behind the embrasure. Carry the sill through to the inside.
   g.box(grey,0,depth-.102,sill-.065,r*2+.154,.398,.129,.81)
  }else{
   g.box(endgrain,0,depth+.47,sill-.083,r*3.6,1.1,.17,.48)
   g.box(shadow,0,back,rise-.5*(rise-sill),r*3.7,.09,rise-sill+.16)
   g.box(dark,0,depth+.47,rise+.04,r*3.6,1.04,.11,.44)
   g.box(endgrain,0,depth+.55,spring-.14,r*3.2,.17,.143,.56)
  }
  g.box(wood,0,.28,spring-.08,2*r,.098,.076,.82)
  for(let s of [-1,1]){
   if(!through)g.box(bed,s*(r+.42),depth+.475,(sill+rise)/2,.11,1.04,rise-sill,.38)
   g.box(strap,s*r*.45,.245,sill+(h+r*.85)/2,.033,.053,h+r*.85)
  }
  if(r>.37)g.box(wood,0,.26,(sill+rise)/2,.067,.128,rise-sill,.82)
 }else{
  const n=Math.ceil(2*r/.17),b=2*r/n
  g.box(dark,0,back+.081,(sill+rise)/2,2*r+.015,.115,rise-sill,.4)
  for(let i=0;i<n;i++){
   const x=(i+.5)*b-r,H=h+Math.sqrt(r*r-x*x)+.075
   rectangle(g,wood,x,back,sill+H/2,b-.007,H,.065,.005,R(.67,1),grain(b))
  }
  g.box(endgrain,0,back-.023,sill+h/2,.053,.051,h,.76)
  for(let s of [-1,1]){
   for(const y of [.2,.82])hinge(g,r*s,back-.049,sill+h*y,-s*.81*r)
   g.box(stud,s*.15,back-.08,sill+1.08,.067,.075,.148)
  }
 }
 const rows=Math.ceil(h/.325)
 for(const s of [-1,1]){
  for(let i=0;i<rows;i++){
   const b=trim+(i%2?.014:.074)
   block(g,dress,s*(r+b/2-.006),-.103-R(0,.019),sill+(i+.5)*h/rows,b,h/rows-.008,.265,R(.76,1),.01)
  }
  g.box(grey,s*(r+.5*trim),-.058,spring-.046,trim+.094,.212,.112,.92)
  if(shutters){
   const a=g.sub(s*(r+trim+.049),-.16,-s*(.12+.28*scale))
   for(let i=0;i<3;i++)rectangle(a,wood,s*r*(i+.5)/3,0,sill+h*.49,r/3-.005,h*.96,.069,.005,R(.62,.95),grain(r/3))
   for(const v of [.17,.78])hinge(a,0,-.021,sill+h*v,s*r*.9)
   a.box(strap,0,0,sill+h*.48,.037,.047,h*.87)
  }
 }
 const width=2*(r+trim+.109)
 g.box(grey,0,.066,sill-.093,width,.6,.185,.86)
 block(g,dress,0,-.253,sill-.06,width+.024,.122,.098,.86,.009)
 if(!door)for(let s of [-1,1])g.box(grey,s*r,-.045,sill-.246,.139,.25,.16,.79)
}
function hinge(g,x,y,z,length){
 g.box(strap,x+length*.5,y,z,Math.abs(length),.035,.054)
 g.box(strap,x,y,z,.046,.062,.155)
 for(let u of [.18,.76,.94])g.box(stud,x+u*length,y-.021,z,.028,.015,.026)
}
function wall(g,l,base,top,mat,depth,bays,through=false){
 const fill=(a,b,z,h)=>{
  if(b-a>.0001&&h-z>.0001)g.box(mat,(a+b)/2,depth/2,(z+h)/2,b-a,depth,h-z)
 }
 let left=-l/2
 for(const [x,r,z,h,kind,scale=.5] of bays){
  fill(left,x-r,base,top)
  fill(x-r,x+r,base,z)
  if(kind==='slit'){
   fill(x-r,x+r,z+h,top)
   openingSlit(g,mat,depth,x,z+h/2)
   left=x+r;continue
  }
  fill(x-r,x+r,z+h+r+.027,top)
  opening(g.sub(x,0),r,z,z+h,mat,depth,kind==='door',kind==='shutters',scale,through)
  left=x+r
 }
 fill(left,l/2,base,top)
}
// Alternate the long and short faces of each corner stone.
function quoins(g,l,low,high,side){
 const n=Math.ceil((high-low)/.37),step=(high-low)/n
 for(let i=0;i<n;i++)for(const s of [-1,1]){
  const width=((i+(s>0?1:0))%2?.34:.555)+R(-.055,.066)
  block(g,i%7===2?grey:dress,s*(l/2-width/2+.054),-R(.068,.105),low+step*(i+.5),width,step-.009,.18,R(.67,1.02),.012)
 }
}
function course(g,l,h,b,depth,unit=.94){
 const n=Math.ceil(l/unit),step=l/n
 for(let i=0;i<n;i++)
  block(g,grey,(i+.5)*step-l/2,-depth,h,step-.009,b,depth+.034,R(.76,1.06),.011)
}
export function crown(g,w,z){
 const n=Math.max(1,Math.round(w/2.04)),step=w/n
 g.box(stone,0,0,z+.33,w,.59,.66)
 for(const side of [-1,1])panel('parapet',g.sub(0,side*.295,side===1?pi:0),w,z+.015,z+.59,[],1.18)
 for(let i=0;i<n;i++){
  const x=(i+.5)*step-w/2,b=step*.594
  g.box(grey,x,0,z+.653,step-.006,.66,.117,R(.77,.98))
  g.box(stone,x,0,z+1.133,b,.59,.894,R(.83,1))
  for(const side of [-1,1]){
   panel('merlon',g.sub(x,side*.295,side===1?pi:0),b-.396,z+.715,z+1.53)
   panel('merlon return',g.sub(x+side*b/2,0,side*pi/2),.59,z+.715,z+1.53)
  }
  for(let s of [-1,1])for(let j=0;j<3;j++){
   const u=j===1?.205:.287
   g.box(grey,x+s*(b/2-u/2+.014),0,z+.85+j*.291,u,.635,.28,R(.74,1.06))
  }
  // Sloped, overhanging weather caps with a thin shadow line beneath.
  const a=g.sub(x,0,pi/2)
  a.box(grey,0,0,z+1.571,.68,b+.077,.077,.73)
  a.prism(dress,[[-.37,z+1.608],[.37,z+1.608],[.37,z+1.684],[0,z+1.746],[-.37,z+1.684]],-b/2-.052,b/2+.052,R(.72,.95))
 }
}
export function roof(f,w,d,z,h,e=.32){
 const W=w/2+e,D=d/2+e,pitch=Math.hypot(D,h),rows=Math.ceil(pitch/.262)
 for(let s of [-1,1]){
  const g=s===1?f:f.sub(0,0,pi)
  // Overlapping slate courses. UV V is true distance up the pitch.
  const slope=(x,u,off)=>[x,(u-1)*D-off*h/pitch,z+h*u+off*D/pitch]
  for(let i=0;i<rows;i++){
   const a=i/rows,b=(i+1)/rows
   const strip=(u,o)=>[slope(-W,u,o),slope(W,u,o)]
   const A=strip(a,.028),B=strip(b,0),C=strip(a,-.014)
   const v=a*pitch,off=(i%2)*.113
   g.face(tile,[A[0],A[1],B[1],B[0]],R(.87,1.04),[[off,v],[2*W+off,v],[2*W+off,b*pitch],[off,b*pitch]])
   g.face(tile,[C[0],C[1],A[1],A[0]],.56)
  }
  g.box(endgrain,0,-D+.054,z-.088,2*W,.126,.169)
  for(let x of [-W,W])g.beam([x,-D,z-.067],[x,0,z+h-.067],.142,dark,.15)
  for(let x=-w/2+.16;x<w/2;x+=.585)g.beam([x,-D+.07,z-.093],[x,-D+.86,z-.093+.79*h/D],.097,oak,.132)
  const t=f.sub(s*w/2,0,s*pi/2)
  t.prism(plaster,[[-d/2,z-.12],[d/2,z-.12],[0,z+h-.036]],0,.141)
  t.box(dark,0,-.074,z,d,.162,.2)
  for(let x=-Math.floor(d/2);x<=d/2;x++){
   let rise=h*(1-Math.abs(x)/D)
   if(rise>.13)t.box(endgrain,x,-.055,z+rise/2,.126,.132,rise,.82)
  }
  for(const k of [-1,1])t.beam([0,-.115,z+.028],[k*.27*d,-.115,z+.44*h],.102,oak,.11)
 }
 const n=Math.ceil(2*W/.51)
 for(let i=0;i<n;i++){
  const t=f.sub(-W+(i+.5)*2*W/n,0,pi/2)
  t.prism(tile,[[-.175,z+h-.074],[.175,z+h-.074],[.105,z+h+.074],[0,z+h+.129],[-.105,z+h+.074]],-W/n+.003,W/n-.003,R(.91,1.19))
 }
}

export function tower(banner,pennant){
 const [f,w,d]=axis(plan.keep),top=23.05
 f.box(stone,0,0,7.86,w+.565,d+.565,4.03,.84)
 f.box(stone,0,0,9.45,w,d,1.14)
 for(const [i,[g,l]] of sides(f,w,d).entries()){
  const slots=i%2?[-3.5,0,3.5]:[-1.94,1.94]
  const lower=slots.filter(x=>!(i===3&&x< -3)&&!(i===1&&x===0))
  const upper=slots.filter(x=>!(i===3&&x< -3))
  // Deep-set upper windows. The public door and steps face the ward.
  const depth=1.24
  wall(g,l,9.86,13.48,stone,depth,[...mouths(lower),...(i===1?[[0,.893,9.94,1.88,'door']]:[])].sort((a,b)=>a[0]-b[0]))
  wall(g,l,13.48,17.72,stone,depth,lower.map(x=>[x,.427,14.03,1.54,'shutters',R()]))
  wall(g,l,17.72,top,stone,depth,upper.map(x=>[x,.306,19.19,1.17,'plain']))
  if(!i)f.box(dark,0,0,top-.113,w-.36,d-.36,.18)
  // Return the dressings onto the plinth with a battered upper edge.
  const pl=g.sub(0,-.282)
  course(pl,l+.57,9.824,.2,.062,.81)
  const cap=g.sub(0,0,pi/2)
  cap.prism(grey,[[-.33,9.89],[.04,9.89],[.04,10.072],[-.05,10.072],[-.33,9.947]],-l/2-.284,l/2+.284,.87)
  quoins(g,l,10.01,22.81,i)
  for(let h of [17.72,22.865])course(g,l+.19,h,.178,.154)
  for(let x=-l/2+.49;x<l/2;x+=1.06){
   const a=g.sub(x,0,pi/2)
   a.prism(grey,[[-.182,22.693],[-.054,22.444],[.04,22.444],[.04,22.794],[-.182,22.794]],-.131,.131,.93)
  }
  // Lower openings are already cut through the structural wall.
  if(i===1){
   banner(g,0,17.43,3.61)
   for(let j=0;j<9;j++){
    const z=9.865-j*.161
    g.box(stone,0,-.32-.287*j,(z+7)/2,2.58,.302,z-7,.73)
    g.box(grey,0,-.32-.287*j,z-.016,2.67,.311,.092,R(.77,1))
   }
  }
  if(i===3)banner(g,1.74,22.49,4.3)
  crown(g.sub(0,.29),l,top)
 }
 roof(f.sub(0,0,pi/2),12.6,7.87,23.18,2.43,.1)
 f.box(stone,2.65,3.72,24.35,1.35,.99,4)
 for(let h of [25.85,26.27])f.box(grey,2.65,3.72,h,1.51,1.16,.15)
 f.box(shadow,2.65,3.72,26.367,1.28,.94,.04)
 for(let [a,l] of sides(f.sub(2.65,3.72),1.32,.937))a.box(dress,0,0,26.412,l+.12,.136,.158,.82)
 pennant(f.sub(-4,-6.3),24.2)
 const c=f.sub(-5.84,5.63,pi/2),radius=1.56
 c.box(stone,0,-.68,13.9,3.13,1.5,17.7)
 turret(c,radius,stone)
 const n=32
 for(let i=0;i<n;i++){
  const a=i*pi/n,b=(i+1)*pi/n
  const pt=(k,h,r=radius)=>[r*Math.cos(k),r*Math.sin(k),h]
  const u=radius*a,v=radius*b

  const edge=c.sub(0,0,(a+b)/2).sub(radius,0,pi/2)
  for(let h of [9.83,17.72,22.81])edge.box(grey,0,-.031,h,v-u+.021,.179,.155,R(.76,1.02))

  for(let j=0;j<9;j++){
   const p=(k,t)=>pt(k,22.91+t*1.55,1.71*(1-t)+.067)
   const A=j/9,B=(j+1)/9
   c.face(tile,[p(a,A),p(b,A),p(b,B),p(a,B)],R(.77,1.09),[[u,A*2],[v,A*2],[v,B*2],[u,B*2]])
  }
 }
 c.box(tile,0,-.66,22.85,3.34,1.52,.16)
 c.box(grey,0,0,24.49,.193,.19,.192)
 for(const s of [-1,1])c.face(tile,[[s*1.78,0,22.91],[0,0,24.46],[0,-1.46,24.46],[s*1.78,-1.46,22.91]])
}
export function southRange(){offices({stone,oak,dark,wall,quoins,course,roof})}

export function dwelling(f,w,d,base,z,rise,timber=false,buildingLayer=''){
 if(!timber)f.box(stone,0,0,(base+4)/2,w,d,base-4)
 for(const [i,[g,l]] of sides(f,w,d).entries()){
  const slits=i===2&&timber?[-3,3]:[]
  if(timber)slotted(g,l,.68,4,base,slits,10.1,stone,'undercroft')
  const cuts=slits.length?[...slits.map(x=>slit(x,10.1)),[0,.75,8.86,1.66,'door']]:[]
  panel(timber?'undercroft':'footing',g,l,5.8,base-.015,cuts,1.21,timber?'':buildingLayer)
 }
 if(timber)option('lodging')
 roof(f,w,d,z,rise)
 for(const [i,[g,l]] of sides(f,w,d).entries()){
  const bays=[]
  if(i%2===0){
   if(!timber)bays.push([0,.763,base,1.89,'door'])
   const n=Math.floor(l/5)
   for(let s of [-1,1])for(let j=1;j<=n;j++){
    const x=s*j*l/(2*(n+1))
    // One half bay on the timber elevation to clear its central post.
    bays.push([x,.36,base+1.113,1.23,'shutters',R()])
   }
  }
  wall(g,l,base,z,timber?plaster:stone,timber?.27:.62,bays.sort((a,b)=>a[0]-b[0]))
  if(timber){
   for(let h of [base,base+.967,z-.16])g.box(dark,0,-.08,h,l+.175,.173,.18)
   const n=bays.length?6:Math.round(l/1.53)
   for(let j=0;j<=n;j++){
    let x=l*(j/n-.5)
    if(bays.some(([u])=>Math.abs(u-x)<.73))continue
    g.box(endgrain,x,-.069,(base+z)/2,.163,.172,z-base,.91)
    for(let k of [-1,1]){
     if(j+k<0||j+k>n)continue
     g.beam([x,-.075,base+.17],[x+k*.62,-.075,base+.961],.125,oak,.132)
     g.beam([x,-.075,z-.894],[x+k*.63,-.075,z-.201],.126,oak,.13)
    }
    g.beam([x,-.075,base-.74],[x,-.38,base-.098],.166,dark,.196)
    g.box(oak,x,-.156,base-.114,.18,.58,.157)
   }
  }else{
   panel(buildingLayer?'outer house':w<7?'kitchen':'hall',g,l-.58,base,z-.23,bays,1.03,buildingLayer)
   quoins(g,l,base,z,i)
   course(g,l+.12,z-.15,.178,.113)
   if(i%2===0){
    for(let j=0;j<3;j++)g.box(grey,0,-.28-.313*j,base-.155-j*.149,2.25,.351,.24,R(.67,.92))
    for(let k of [-1,1]){
     g.box(oak,k*1.15,-.42,base+2.92,.16,1.07,.18)
     g.beam([k*1.15,-.077,base+2.13],[k*1.15,-.808,base+2.93],.115,endgrain,.14)
    }
    g.face(tile,[[-1.39,-1.04,base+3],[1.39,-1.04,base+3],[1.39,.015,base+3.48],[-1.39,.015,base+3.48]])
    g.box(dark,0,-1.012,base+2.977,2.81,.102,.121)
   }
  }
 }
 f.box(dark,0,0,z-.042,w-.21,d-.21,.079)
 f.box(dark,0,0,base+.009,w-.47,d-.47,.12)
}
export function curtainDetails(f,l,w,h){
 const outside=f.sub(0,w/2,pi)
 course(outside,l+.2,h-.19,.195,.135,1.12)
 const walk=f.sub(0,-w/2)
 for(let x=-l/2+.18;x<l/2;x+=.51)walk.box(wood,x,-.48,h-.024,.485,.96,.058,R(.61,.93))
 for(let x=-l/2+.19;x<l/2;x+=1.7)walk.box(endgrain,x,-.894,h+.412,.1,.116,1.13)
 for(let rise of [.39,.91])walk.box(oak,0,-.894,h+rise,l,.086,.108)
}
// The outer ward runs counterclockwise. Positive local Y faces the yard.
export function stockade(t,l){
 const span=l-.56, bays=Math.ceil(span/1.98),len=span/bays
 for(let i=0;i<=bays;i++){
  const a=t.sub(-span/2+len*i,0),b=a.sub(len,0)
  const z=ground(a.x,a.y),h=ground(b.x,b.y)
  a.box(endgrain,0,.191,z+.862,.19,.207,2.33,.81)
  if(i<bays)for(let y of [.47,1.7])a.beam([0,.19,z+y],[len,.19,h+y],.11,oak,.148,.87)
  const foot=a.sub(0,.96)
  if(i>0&&i<bays)a.beam([0,.24,z+1.51],[0,.96,ground(foot.x,foot.y)-.24],.145,dark,.15)
 }
}
import {height as ground} from './land.js'
