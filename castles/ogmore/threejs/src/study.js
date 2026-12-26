import {courses} from './courses.js'
import {axis,sides,plan,zone,surface} from './model.js'
import {dress,grey,bed} from './masonry.js'
import {runoff} from './stone-weather.js'

// Narrow mouth, outward-facing sill and a widening interior. The side
// masses have a trapezoidal plan so there is no dark card at the mouth.
export function openingSlit(g,wall,depth,x,z){
 const f=g.sub(x,0),a=.06,b=.385,step=.186,h=.435
 for(const sign of [-1,1]){
  const side=[[a*sign,0],[b*sign,0],[b*sign,depth],[a*sign,step]]
  if(sign<0)side.reverse()
  const lo=side.map(p=>[...p,z-h]),hi=side.map(p=>[...p,z+h])
  f.face(wall,lo.slice().reverse());f.face(wall,hi)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   f.face(Math.abs(side[i][1]-side[j][1])>0&&Math.abs(side[i][0])!==b?bed:wall,[lo[i],lo[j],hi[j],hi[i]],.87)
  }
  for(let i=0;i<4;i++){
   const w=i%2?.196:.149
   f.box(dress,sign*(a+w/2),-.015,z-h+(i+.5)*h/2,w,.085,h/2-.006,.81+.075*((i+(sign+1))%3))
  }
  f.box(grey,0,.051,z+sign*(h+.076),.57,.26,.15,.93)
 }
}
export const mouths=slots=>slots.filter(x=>x!==0).map(x=>[x,.385,11.175,.87,'slit'])

// Small dressed and split stones across the river-facing wall. The random
// stream and all dimensions are local to this study.
export function facing(){
 let state=314135
 const R=(a,b)=>a+(b-a)*((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const [f,w,d]=axis(plan.keep),[g,l]=sides(f,w,d)[3]
 const mat=surface('rock_pitted_mossy',1.08,0xffffff)
 mat.name='Ogmore trial facing'
 const weather=mat.userData.weather={}
 const zSlit=11.61
 function stone(frame,x0,x1,y0,y1,panel=west){
  const W=x1-x0,H=y1-y0
  if(W<.058||H<.062)return
  // Thin beds of lime. Clip the corners separately so the joints don't
  // read as continuous horizontal grooves.
  const c=Math.min(W*.22,H*.30),b=R(.004,.009)
  const corners=[[x0+R(.004,c),y0],[x1-R(.004,c),y0],[x1,y0+R(.01,c)],[x1,y1-R(.008,c)],[x1-R(.005,c),y1],[x0+R(.005,c),y1],[x0,y1-R(.01,c)],[x0,y0+R(.01,c)]]
  const dx=R(-.014,.014),dz=R(-.017,.017),depth=R(.012,.039)
  const u=R(0,1),v=R(0,1)
  const outer=[],inner=[]
  const slope=R(-.006,.006)
  for(const [a,t] of corners){
   const s=(a-x0)/W-.5,r=(t-y0)/H-.5
   const x=a+b*s*2,z=t+b*r*2+s*slope+.009*Math.sin(a*2.03+t*.45)+.004*Math.sin(a*4.3+t)
   outer.push([x,.003,z])
   inner.push([x-3.1*s*b,-depth-dx*s-dz*r,z-2.47*r*b])
  }
  const uv=p=>[p[0]+u,p[2]+v]
  const tone=R(.72,1.21)*(R(0,1)>.94?1.19:1)
  // Save the four corners in developed wall space, including the curved
  // stair. Each option has its own vertex buffer after the model is flushed.
  if(!frame.skipFacing){
   const weights=weather[panel.layer]??=[]
   weights.push(runoff(panel,x0,y0),runoff(panel,x1,y0),runoff(panel,x1,y1),runoff(panel,x0,y1))
  }
  zone('facing')
  frame.face(mat,inner,tone,inner.map(uv))
  zone('arrises')
  for(let i=0;i<8;i++){
   const j=(i+1)%8,quad=[inner[i],outer[i],outer[j],inner[j]]
   frame.face(mat,quad,tone*R(.78,.94),quad.map(uv))
  }
 }
 // Trim courses around the existing rough openings, sills and voussoirs.
 const bays=[[0,.427,14.03,1.54],[3.5,.427,14.03,1.54],[0,.306,19.19,1.17],[3.5,.306,19.19,1.17]]
 const west={layer:'',cuts:[...bays,[3.5,.205,zSlit-.51,1.02,'slot']]}
 function row(a,b,z,t){
  let x=a
  while(x<b-.01){
   const end=x+R(.176,.55)
   const next=end+.145>b?b:end
   if(t-z>.199&&R(0,1)<.205){
    const split=z+(t-z)*R(.39,.61)
    stone(g,x,next,z,split)
    stone(g,x,next,split,t)
   }else stone(g,x,next,z,t)
   x=next
  }
 }
 for(const [base,top] of [[10.055,17.63],[17.807,22.76]]){
  west.top=top
  for(let z=base;z<top-.01;){
   const h=R(.113,.251),t=top-z<h+.086?top:z+h
   const cuts=[]
   if(t>zSlit-.51&&z<zSlit+.51)cuts.push([3.28,3.72])
   for(const [x,r,sill,rise] of bays){
    if(t<=sill-.116||z>=sill+rise+r+.105)continue
    const w=z>sill+rise?Math.sqrt(Math.max(0,(r+.13)**2-(z-sill-rise)**2)):r+.09
    cuts.push([x-w,x+w])
   }
   let left=-l/2+3.07
   for(const [a,b] of cuts){row(left,a,z,t);left=b}
   row(left,l/2-.29,z,t)
   z=t
  }
 }
 courses(stone,R)
 zone('')
}
