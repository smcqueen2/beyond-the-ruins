import * as T from 'three'
import {animatePlants} from './breeze.js'
import {contours,point} from './contour.js'
import {tex,plan,scene} from './model.js'

// Cross-sections fitted to the existing terrain triangles. Keep both
// landings and the channel bed outside the raised turf.
export function cutBank(h,Batch){
 let seed=21793
 const R=(lo,hi)=>lo+(hi-lo)*(seed=(1664525*seed+1013904223)>>>0)/4294967296
 const m=new Batch(),cap=new Batch(),grass=new Batch(),fibre=new Batch(),weights=[]
 const terrain=scene.children.find(o=>o.material?.map===tex['leafy_grass-Diffuse'])
 const lines=contours(terrain.geometry)
 const report=scene.userData.shore={crossSections:0,roots:0,tufts:0,protected:0,metres:0}
 const scale=(c,f)=>c.map(v=>v*f)
 function slice(mesh,band,r){
  const first=mesh.vertices.length/3
  for(const [q,z,c,v] of band)mesh.pt(r.x+q*r.nx,r.y+q*r.ny,z,c,r.s,v)
  if(first>0&&r.join){
   for(let i=0;i<band.length-1;i++){
    const a=first+i,b=a-band.length
    mesh.quad(b,b+1,a+1,a)
   }
  }
 }
 function blade(x,y,z,L,phi,w,shade,droop){
  const c=Math.cos(phi),s=Math.sin(phi)
  const u=w*c,v=w*s
  const a=grass.pt(x-u,y-v,z-.026,scale(shade,.24))
  grass.pt(x+u,y+v,z-.026,scale(shade,.24))
  const reach=L*R(.31,.79)
  const tx=x+s*reach,ty=y-c*reach
  const neck=z+L*(droop?.2:.58)
  grass.pt(x+.34*(tx-x)+.54*u,y+.34*(ty-y)+.54*v,neck,scale(shade,.86))
  grass.pt(x+.34*(tx-x)-.54*u,y+.34*(ty-y)-.54*v,neck,scale(shade,.8))
  grass.pt(tx,ty,z+L*(droop?-.37:R(.56,1.12)),scale(shade,1.22))
  grass.quad(a,a+1,a+2,a+3);grass.indices.push(a+3,a+2,a+4)
  weights.push(0,0,.063*L,.063*L,.20*L)
 }
 function strand(x,y,z,length,nx,ny){
  const w=R(.002,.005),s=R(-.034,.034)
  for(let i=0;i<=5;i++){
   const t=i/5,W=w*(1.-.86*t)
   const color=scale([.255,.15,.073],R(.38,.91)*(1.-t*.45))
   const u=x+ny*s*t+nx*.036*t+R(-.011,.011),v=y-nx*s*t+ny*.036*t+R(-.012,.012)
   const a=fibre.pt(u-ny*W,v+nx*W,z-t*length,color)
   fibre.pt(u+ny*W,v-nx*W,z-t*length,color)
   if(i)fibre.quad(a-2,a-1,a+1,a)
  }
 }
 const clamp=t=>Math.min(1,Math.max(0,t))
 const ends=[plan.stones[0],plan.stones.at(-1)],fringe=[]
 for(const line of lines){
  const extent=line.at(-1)[2]
  let join=false
  for(let s=0,next=0;s<extent;s=next){
   const [x,y]=point(line,s)
   const r=Math.hypot(x+38,y-24)
   const step=r<32?.049:r<70?.104:r<128?.23:r<230?.52:1.15
   next=s+step
   if(Math.max(Math.abs(x),Math.abs(y))>748){join=false;continue}
   const clearance=Math.min(...ends.map(([u,v])=>Math.hypot(x-u,y-v)))
   if(clearance<1.77){join=false;report.protected++;continue}
   const [x0,y0]=point(line,s-.53),[x1,y1]=point(line,s+.53)
   const len=Math.hypot(y1-y0,x1-x0)
   if(len<.21){join=false;continue}
   const nx=(y0-y1)/len,ny=(x1-x0)/len
   const piece={x,y,nx,ny,join,s}
   report.crossSections++;if(join)report.metres+=step
   join=true
   // Leave gravel patches at inside bends, with taller cuts in firmer soil.
   const along=s+.06*Math.sin(2*x+.72*y)
   const fade=clamp((clearance-1.77)/1.18)*clamp((s-.01)/1.2)*clamp((extent-s)/1.2)*
    clamp(.81+.51*Math.sin(1.43*along)+.32*Math.cos(3.32*along)+.31*Math.sin(.36*x-.49*y))
   const undulation=.05*Math.sin(1.37*along)+.031*Math.cos(4.9*along)+.016*Math.sin(13.9*along)
   const lip=fade*(.116+.108*Math.sin(.82*along)+undulation+R(-.018,.018))
   const z=4.362+fade*(.219+undulation+.05*Math.sin(.42*along)+R(-.014,.014))
   const a=fade*R(.04,.107)
   const toe=R(-.04,.1)
   const rich=R(.66,1.15)
   const earth=k=>scale([.89,.645,.47],rich*k*1.68)
   const turf=k=>scale([.379,.56,.19],rich*k)
   const start=cap.vertices.length
   const top=[lip+a,z-.047,turf(.58),z-.047]
   slice(m,[
    [lip+toe,Math.min(4.278,z-.177),earth(.18),4.278],
    [lip+.029,Math.min(4.393,z-.14),earth(.8),4.393],
    [lip-a,z-.119,earth(1.),z-.119],
    [lip-.04,z-.093,earth(.76),z-.093],
    [lip+a,z-.047,earth(.97),z-.047]],piece)
   const crown=z+.013
   const ground=q=>h(x+q*nx,y+q*ny)
   const back=lip-.19,mid=lip-.51,foot=lip-.98
   slice(cap,[top,[lip+.015,crown,turf(.956),z+.04],[back,Math.max(ground(back),z)+.011,turf(1.14),z+.28],
     [mid,Math.max(ground(mid),z-.069),turf(1),z+.61],[foot,ground(foot)-.044,turf(.85),z+1.1]],piece)
   const planted=fade>=.43&&r<=155
   if(clearance<3.68)fringe.push({x,y,start,end:cap.vertices.length,clearance,planted})
   if(!planted)continue
   const L=R(.075,.18)*(.93+.32*Math.sin(along*1.7))
   const blades=r<32?16:r<70?10:r<112?5:3
   report.tufts+=blades
   for(let j=0;j<blades;j++){
    const t=R(-.062,.14),q=lip-t,offset=R(-.6,.6)*step
    const col=R(0,1)<.13?[.364,.292,.085]:[.168,.247,.045]
    blade(x+nx*q+ny*offset,y+ny*q-nx*offset,crown-.009,L*R(.69,1.28),R(0,6.28),R(.002,.009),scale(col,R(.56,1.18)),t<-.021)
   }
   if(r<98&&R(0,1)<.7){
    for(let j=0;j<4;j++){
     const v=R(-.07,.07)
     strand(x+nx*(lip+a)+ny*v,y+ny*(lip+a)-nx*v,z-.031,R(.065,.237),nx,ny)
     report.roots++
    }
   }
  }
 }
 // Sink bare turf into the gravel at both landings. Ease off at the
 // planted sections to keep the sod, dangling roots and tufts together.
 const rooted=fringe.filter(p=>p.planted)
 for(const p of fringe){
  if(p.planted)continue
  let weight=clamp((3.36-p.clearance)/.59)
  for(const q of rooted)weight=Math.min(weight,Math.hypot(q.x-p.x,q.y-p.y)/.31)
  const drop=.117*weight*weight*(3-2*weight)
  for(let i=p.start+1;i<p.end;i+=3){
   cap.vertices[i]-=drop
   m.vertices[i]-=drop
  }
 }
 function physical(map,normal,roughness,scale){
  const m=new T.MeshStandardMaterial({map:tex[map+'-Diffuse'],normalMap:tex[map+'-nor_gl'],vertexColors:true,roughness,side:T.DoubleSide})
  m.normalScale.setScalar(normal)
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv*='+scale+';vNormalMapUv*='+scale+';')}
  m.customProgramCacheKey=()=>map+'-shore-'+scale
  return m
 }
 m.draw('Damp cut bank',physical('stony_dirt_path',.74,.556,'1.27'))
 cap.draw('Rolled turf',physical('leafy_grass',.7,.86,'0.76'))
 const soft=()=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 fibre.draw('Exposed rootlets',soft(),false)
 animatePlants(grass.draw('Bank tufts',soft(),false),weights)
}
