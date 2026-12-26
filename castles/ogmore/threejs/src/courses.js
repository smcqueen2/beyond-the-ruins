import {pi,option,axis,plan,sides} from './model.js'
import {height} from './land.js'
import {dress,grey,bed} from './masonry.js'
import {openingSlit} from './study.js'

// Queue the visible panels until after the original west face. This keeps
// its random stream, the palette indices and the props unchanged.
const runs=[]
export const census={},apertures=[]
export function panel(name,g,l,base,top,cuts=[],scale=1,layer='',limit=null){
 runs.push({name,g,l,base,top,cuts,scale,layer,limit})
}
// Recut just this facade after the seeded wall runs. Consume the original
// layout without emitting it, so changing the arch cannot move unrelated
// stones or invalidate their baked coordinates.
export function refitCellar(sill){
 const front=runs.find(r=>r.name==='undercroft'&&r.cuts.some(c=>c[4]==='door'))
 const cuts=front.cuts.map(c=>c[4]==='door'?[c[0],c[1],sill,c[3],c[4]]:c)
 runs.push({...front,cuts,refit:true})
 front.g={pt:front.g.pt.bind(front.g),face(){},skipFacing:true}
}
export const slit=(x,z)=>[x,.205,z-.51,1.02,'slot']
export function slotted(g,l,d,lo,hi,xs,z,stone,name){
 let left=-l/2
 const fill=(x,y,a,b)=>g.box(stone,(x+y)/2,d/2,(a+b)/2,y-x,d,b-a)
 for(const x of xs){
  fill(left,x-.385,lo,hi)
  fill(x-.385,x+.385,lo,z-.435)
  fill(x-.385,x+.385,z+.435,hi)
  openingSlit(g,stone,d,x,z)
  apertures.push({name,g:g.sub(x,0),z,d})
  left=x+.385
 }
 fill(left,l/2,lo,hi)
}
export function turret(c,r,stone){
 // Develop the outside in metres of arc. The narrow cheeks
 // follow the radii down to the stair. Preserve the three original sightlines.
 const L=pi*r,angles=[5,16,26].map(i=>L*(i+.5)/32),levels=[11,15,19.8]
 const polar=([x,y,z])=>[(r-y)*Math.cos(x/r),(r-y)*Math.sin(x/r),z]
 const face=(m,p,t,uv)=>c.face(m,p.map(polar),t,uv)
 const wall=(a,b,z,t)=>{
  const n=Math.ceil((b-a)/.153)
  for(let i=0;i<n;i++){
   const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n
   face(stone,[[x,0,z],[u,0,z],[u,0,t],[x,0,t]],1,[[x,z],[u,z],[u,t],[x,t]])
   face(bed,[[u,.52,z],[x,.52,z],[x,.52,t],[u,.52,t]],.45)
  }
 }
 let a=0
 const gaps=[]
 for(const x of angles){
  wall(a,x-.06,5,22.85)
  const edge=c.sub(0,0,x/r).sub(r,0,pi/2)
  let floor=5
  for(const z of levels){
   const lo=z-.435,hi=z+.435
   wall(x-.06,x+.06,floor,lo)
   floor=hi
   gaps.push(slit(x-L/2,z))
   apertures.push({name:'stair',g:edge,z,d:.52})
   for(const s of [-1,1]){
    const pt=(y,h)=>[x+s*.06,y,h]
    face(bed,[pt(0,lo),pt(.52,lo),pt(.52,hi),pt(0,hi)],.53)
    const h=z+s*.435
    face(grey,[[x-.06,0,h],[x+.06,0,h],[x+.06,.52,h],[x-.06,.52,h]],.68)
    for(let j=0;j<4;j++){
     const w=j%2?.166:.15
     edge.box(dress,s*(.06+w/2),-.006,lo+(j+.5)*.2175,w,.106,.212,.85+.065*j)
    }
    edge.box(grey,0,-.008,z+s*.508,.538,.191,.145,.98)
   }
  }
  wall(x-.06,x+.06,floor,22.85)
  a=x+.06
 }
 wall(a,L,5,22.85)
 const curved={face:(m,p,...args)=>face(m,p.map(([x,y,z])=>[x+L/2,y,z]),...args)}
 for(const [lo,hi] of [[5.55,9.75],[9.91,17.64],[17.8,22.73]])panel('stair',curved,L,lo,hi,gaps,.92)
 for(const s of [-1,1])panel('stair return',c.sub(1.565*s,-.68,s*pi/2),1.5,6,22.74)
}
export function courses(stone,R){
 const [f,w,d]=axis(plan.keep)
 for(const [i,[g,l]] of sides(f,w,d).entries()){
  const bays=i%2?[-3.5,3.5]:[-1.94,1.94]
  panel('plinth',g.sub(0,-.2825),l+.565,5.9,9.73,[],1.29)
  if(i===3)continue
  const lower=[...bays.map(x=>slit(x,11.61)),...bays.map(x=>[x,.427,14.03,1.54])]
  if(i===1)lower.push([0,.893,9.94,1.88,'door'])
  panel('keep',g,l-.58,10.055,17.63,lower)
  panel('keep',g,l-.58,17.807,22.76,(i%2?[-3.5,0,3.5]:bays).map(x=>[x,.306,19.19,1.17]))
 }
 for(const [g,l] of sides(f.sub(2.65,3.72),1.35,.99))panel('chimney',g,l,23.6,26.21,[],.83)
 // Keep the approved masonry sequence when adding the optional south range.
 const order=r=>r.refit?2:Number(r.name.startsWith('Offices'))
 for(const run of runs.sort((a,b)=>order(a)-order(b))){
  const {name,g,l,base,top,cuts,scale:k,layer,limit}=run
  option(layer)
  const info=census[name]??={panels:0,blocks:0}
  info.panels++
  const fit=(x,u,z,t)=>{
   if(u-x<.069||t-z<.066)return
   if(g.pt&&z<10.1){
    const p=g.pt((x+u)/2,-.05,0)
    if(height(p.x,-p.z)>t+.34)return
   }
   if(limit){
    const a=limit(x),b=limit(u)
    if(Math.min(a,b)<z+.062)return
    if(t>Math.min(a,b)){
     const s=Math.min(t,a),e=Math.min(t,b)
     const shim={face:(m,p,...args)=>g.face(m,p.map(([v,y,h])=>[v,y,z+(h-z)*((s-z)+(e-s)*(v-x)/(u-x))/(t-z)]),...args)}
     stone(shim,x,u,z,t,run);info.blocks++;return
    }
   }
   stone(g,x,u,z,t,run);info.blocks++
  }
  function row(a,b,z,t){
   while(a<b-.01){
    const u=a+k*R(.176,.55),next=u+.145*k>b?b:u
    if(t-z>.199*k&&R(0,1)<.205){
     const split=z+(t-z)*R(.39,.61)
     fit(a,next,z,split);fit(a,next,split,t)
    }else fit(a,next,z,t)
    a=next
   }
  }
  for(let z=base;z<top-.01;){
   const h=R(.113,.251)*k,t=top-z<h+.086*k?top:z+h
   const breaks=[]
   for(const [x,r,sill,rise,kind] of cuts){
    const end=sill+rise,slot=kind==='slot'
    if(t<=sill-(slot?0:.111)||z>=end+(slot?0:r+.127))continue
    const b=slot?r:z>end?Math.sqrt(Math.max(0,(r+.132)**2-(z-end)**2)):r+.087
    breaks.push([x-b,x+b])
   }
   let a=-l/2
   for(const [u,v] of breaks.sort((p,q)=>p[0]-q[0])){
    row(a,Math.min(u,l/2),z,t);a=Math.max(a,v)
   }
   row(a,l/2,z,t)
   z=t
  }
 }
 option()
}
