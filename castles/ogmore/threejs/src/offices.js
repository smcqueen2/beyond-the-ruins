// Southern inner ward, metric reconstruction. See South-range.md for evidence.
// X follows the long wall to the NE. Positive Y faces into the court.
import {span,plan,sides,zone,option,pi} from './model.js'
import {dress,grey,rock,wood,endgrain,strap} from './masonry.js'
import {panel} from './courses.js'
import {height} from './land.js'

export function rangeFrame(){
 const [wall,len]=span(plan.ward[8],plan.ward[7])
 return wall.sub(7.65-len/2,5.28)
}
export function offices({stone,oak,dark,wall,quoins,course,roof}){
 const f=rangeFrame(),w=14.2,d=5.8,z=9.55,eave=12.84,depth=.62
 const cuts=[
  [],
  [[.55,.31,z+1.23,.85,'shutters',.45]],
  // On the inward face the local horizontal runs back towards the gate.
  [[-4.53,.48,z,1.79,'door'],[-2.24,.56,z,1.79,'door'],
   [.14,.32,z+1.16,.91,'shutters',.67],[3.15,.31,z+1.16,.91,'shutters',.38],
   [5.39,.31,z+1.16,.91,'shutters',.81]],
  [[-.18,.31,z+1.23,.85,'shutters',.29]]
 ]
 zone('offices')
 option('rangeBase')
 // A raised stone footing. Keep the top of the floor above the graded yard.
 f.box(rock,0,0,z-.67,w,d,1.30,.69)
 for(let row=0;row<10;row++){
  let left=-6.54
  for(let col=0;left<6.53;col++){
   const right=Math.min(6.54,left+.66+.16*Math.sin(1.3*col+row*7)+(col===0&&row%2?.3:0))
   f.box(grey,(right+left)/2,(row-4.5)*.47,z-.044,right-left-.009,.46,.088,.56+.046*((col+3*row)%5))
   left=right
  }
 }
 const ranges=sides(f,w,d)
 for(const [i,[g,l]] of ranges.entries()){
  const bays=cuts[i],end=i%2===1
  option('rangeBase')
  panel('Offices footing',g,l,8.7,z-.022,[],1.09,'rangeBase')
  // Removable, low wall heads carry the outline in the foundation view.
  const gaps=bays.filter(b=>b[4]==='door')
  let a=-l/2
  for(const [x,r] of [...gaps,[l/2,0]]){
   const length=x-r-a,n=Math.ceil(length/.46)
   for(let j=0;j<n;j++){
    const h=.208+.025*Math.sin(j*13.9+i)
    g.box(rock,a+(j+.5)*length/n,depth/2+.012,z+h/2,length/n-.008,depth-.035,h,.82+.09*Math.cos(j*8.1))
   }
   a=x+r
  }
  option('rangeWalls')
  wall(g,l,z,eave,stone,depth,bays,true)
  panel('Offices walls',g,l-.58,z,eave-.21,bays,1.01,'rangeWalls')
  quoins(g,l,z,eave,i)
  course(g,l+.05,eave-.14,.16,.1)
  if(!end)g.box(endgrain,0,.16,eave+.037,l,.27,.155,.89)
  // A short weathered flight fitted individually to each threshold.
  for(const [x,r] of gaps){
   const p=g.sub(x,-.96),n=4,step=(z-height(p.x,p.y))/n
   for(let k=0;k<n;k++){
    const h=z-.031-step*k
    for(let j=0;j<3;j++){
     const b=(2*r+.5)/3
     g.box(grey,x+(j-1)*b,-.205-.318*k,h-.38,b-.006,.323,.76,.81+.06*Math.sin(j+3*k))
    }
   }
  }
 }
 // Cadw shows a short return at the SW end, stopping against the curtain.
 option('rangeBase')
 f.box(stone,-6.43,-3.82,9.31,.51,1.89,1.53,.91)
 for(let j=0;j<5;j++)f.box(grey,-6.43,-3.094-.37*j,10.14,.57,.36,.146,.88)
 for(let s of [-1,1])panel('Offices return',f.sub(-6.43+s*.255,-3.82,s*pi/2),1.84,9.35,10.074,[],.91,'rangeBase')

 // Two internal openings are described in the 1974 survey. The exact
 // assignment of the stopped chamfer and rounded arris is interpretive.
 for(const [x,round] of [[-1.05,false],[3.29,true]]){
  const t=f.sub(x,0,pi/2),L=2.34,centre=-1.48,r=.448,depth=.42
  option('rangeBase')
  for(const [a,b] of [[-L,centre-r],[centre+r,L]]){
   t.box(rock,(a+b)/2,0,z+.105,b-a,depth,.21,.9)
   option('rangeWalls')
   t.box(stone,(a+b)/2,0,(z+eave)/2,b-a,depth,eave-z)
   option('rangeBase')
  }
  option('rangeWalls')
  t.box(dark,centre,0,z+1.985,r*2+.45,.48,.19)
  t.box(stone,centre,0,(eave+z+2.08)/2,r*2,depth,eave-z-2.08)
  for(const s of [-1,1]){
   const j=t.sub(centre+s*r,0,s<0?pi:0)
   for(let k=0;k<6;k++){
    const radius=round?.083:k?.074:.013,steps=round?5:1
    const poly=[[.25,-.234],[.25,.234]]
    for(const side of [1,-1])for(let i=0;i<=steps;i++){
     const a=(side>0?i:steps-i)*pi/(2*steps)
     poly.push([radius*(1-Math.sin(a))-.034,side*(.234-radius+radius*Math.cos(a))])
    }
    const base=z+k*.315,top=base+.308
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length]
     j.face(dress,[[...a,base],[...b,base],[...b,top],[...a,top]],.85+.035*(k%3))
    }
   }
  }
 }
 // Low slate gables, rafter feet, tie beams and two-brace trusses.
 option('rangeRoof')
 const rise=2.34
 roof(f,w,d,eave,rise,.275)
 for(const x of [-6.36,-3.62,-1.05,1.11,3.29,6.36]){
  f.box(endgrain,x,0,eave-.058,.185,5.66,.212)
  f.box(wood,x,0,eave+.98,.155,.16,2.04,.77)
  for(const s of [-1,1]){
   f.beam([x,s*2.84,eave+.076],[x,0,eave+rise-.12],.15,dark,.17)
   f.beam([x,s*1.62,eave+.025],[x,0,eave+1.67],.125,oak,.12)
  }
 }
 f.box(dark,0,0,eave+rise-.138,14.33,.158,.14)
 // Small reversible fittings. No specific room function is asserted.
 option('rangeWalls')
 for(const [x,y,a,len] of [[-4.2,-1.86,0,3.19],[.22,1.76,0,1.66],[6.02,-.42,pi/2,2.57]]){
  const t=f.sub(x,y,a)
  for(const s of [-1,1]){
   t.box(endgrain,s*(len/2-.17),0,z+.35,.125,.57,.7,.65)
   t.box(wood,0,s*.161,z+.745,len,.309,.086,.87)
  }
  t.box(oak,0,0,z+.29,len-.185,.08,.12)
 }
 for(let i=0;i<3;i++){
  const g=f.sub(-5.68+i*.91,1.45+(i%2)*.16,i*.15)
  for(let j=0;j<4;j++)g.box(wood,0,0,z+.096+j*.189,.79,.602,.183,.74+.046*j)
  for(const s of [-1,1])for(const x of [-.31,.31])g.box(strap,x,s*.307,z+.38,.053,.025,.76)
 }
 option();zone('')
}
