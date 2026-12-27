import * as T from 'three'
import {span,scene} from '@og/model.js'
import {relief,dress} from '@og/masonry.js'

// Spring to crown. Preserve the cellar profile and the two-centred shape
// of the parapet, sampling the profile itself instead of stacking boxes.
function head(r,spring,rise,t,vault){
  const k=t*(1.38-.38*t)
  const a=t*Math.acos(.2)
  if(vault)return [r*(Math.sqrt(1-.8*k*k)-Math.sqrt(.2)*k*k),spring+rise*k]
  return [r*(1.25*Math.cos(a)-.25),spring+rise*Math.sin(a)/Math.sqrt(.96)]
}
function profile(r,z,h,n,vault){
  const side=Array.from({length:n+1},(_,i)=>head(r,z,h,i/n,vault))
  side[n]=[0,z+h]
  return [...side.map(([x,h])=>[-x,h]),...side.slice(0,n).reverse()]
}
const edge=([x,z],y)=>[x,y,z]

// A shallow rebated surround, with plain joints and a bevel on the front.
function order(f,curve,mat,y,depth,thickness,tone){
  const outer=curve.map(([x,z],j)=>{
    const [u,v]=curve[Math.max(0,j-1)],[a,b]=curve[Math.min(curve.length-1,j+1)]
    const d=thickness/Math.hypot(a-u,b-v)
    if(!j||j===curve.length-1)return [x+Math.sign(x)*thickness,z]
    return [x-(b-v)*d,z+(a-u)*d]
  })
  for(let i=1;i<curve.length;i++){
    const poly=[curve[i-1],curve[i],outer[i],outer[i-1]]
    relief(f,mat,poly.map(p=>edge(p,y)),depth,Math.min(.008,thickness*.07),tone*(.95+.05*Math.sin(15*i)))
  }
}
export function arches(site,{stone,lime,oak,iron,plaster}){
  // Transom and glazing return with the roof. In the hall, removing a
  // panel exposes a real opening through the ashlar and rubble core.
  for(const [a,b,z,spring,peak,door,depth,top] of site.lights||[]){
    const [f,w]=span(a,b),r=w/2,fill=door?oak:iron
    const curve=profile(r,spring,peak-spring,Math.max(5,Math.ceil(13*r)),false)
    if(depth){
      for(let i=1;i<curve.length;i++){
        const p=curve[i-1],q=curve[i]
        f.prism(stone,[p,q,[q[0],top],[p[0],top]],0,depth,.92)
      }
    }
    // Cut the panel as a fan from the sill.
    const outline=[[-r,z],[r,z],...curve.slice().reverse()]
    const glass=new T.Color(.93,1.4,1.95)
    f.face(fill,outline.map(p=>edge(p,-.068)),door ? .82 : glass,outline)
    if(!depth)f.face(stone,outline.map(p=>edge(p,-.011)),.1,outline)
    if(!door&&w>1){
      f.box(plaster,0,-.109,(spring+z)/2,.104,.13,spring-z,.75)
      // Carry the mullion into two plain lancets under the main head.
      const radius=(r-.096)/2
      for(const sign of [-1,1]){
        const bay=f.sub(sign*(radius+.052),0)
        const light=profile(radius,spring,.57*(peak-spring),6,false)
        order(bay,light,plaster,-.167,.101,.046,.78)
      }
    }
    order(f,curve,dress,-.176,.18,.16,1)
    const n=Math.ceil((spring-z)/.32)
    for(const sign of [-1,1]){
      const left=sign*r+(sign<0?-.16:0)
      for(let i=0;i<n;i++){
        const p=z+(spring-z)*i/n,q=z+(spring-z)*(i+1)/n
        relief(f,dress,[[left,p],[left+.16,p],[left+.16,q],[left,q]].map(p=>edge(p,-.176)),.19,.009,.95+.05*Math.sin(i*31+sign))
      }
    }
  }
  for(const [a,b,d,spring,peak,top] of site.arcades||[]){
    const [f,w]=span(a,b),r=w/2
    const curve=profile(r,spring,peak-spring,10,false)
    for(let j=1;j<curve.length;j++){
      const p=curve[j-1],q=curve[j]
      f.prism(lime,[p,q,[q[0],top],[p[0],top]],0,d,.88)
    }
    for(const sign of [-1,1])f.box(lime,sign*(r+.0475),d/2,(spring+top)/2,.095,d,top-spring,.88)
    order(f,curve,lime,-.038,.05,.084,1.06)
  }
  // Draw the three vaults last in the shared stone batch. Keep all the
  // soffit quads adjacent so that each chamber needs just one light chart.
  const runs=[]
  for(const [a,b,depth,spring,peak,top] of site.vaults||[]){
    const [f,w]=span(a,b),curve=profile(w/2,spring,peak-spring,32,true)
    for(let i=1;i<curve.length;i++){
      const p=curve[i-1],q=curve[i],front=[p,q,[q[0],top],[p[0],top]]
      f.face(stone,front.map(p=>edge(p,0)),.94,front)
      const back=front.slice().reverse()
      f.face(stone,back.map(p=>edge(p,depth)),.94,back)
    }
    runs.push({f,depth,curve,spring,dist:[0]})
  }
  for(const {f,depth,curve,dist,spring} of runs){
    // U along the vault, V measured over the intrados from its spring.
    const u=f.y*f.c-f.x*f.s
    for(let i=1;i<curve.length;i++){
      const p=curve[i-1],q=curve[i]
      dist.push(dist[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1]))
      const v=spring+dist[i-1],h=spring+dist[i]
      f.face(stone,[edge(p,0),edge(p,depth),edge(q,depth),edge(q,0)],.95,
        [[u,v],[u+depth,v],[u+depth,h],[u,h]])
    }
  }
  return ()=>{
    if(!runs.length)return
    const mesh=scene.children.find(o=>o.material===stone&&!o.userData.option)
    const g=mesh.geometry,{normal,position}=g.attributes
    // Shared render normals, but independent four-vertex faces for all
    // other users of this mesh (section cuts, picking and shadow charts).
    let end=position.count
    g.userData.vaults=new Map()
    for(const {depth,curve,dist,f} of runs.reverse()){
      const start=end-4*(curve.length-1)
      g.userData.vaults.set(start,{depth,dist})
      for(let j=0;j<curve.length;j++){
        const [u,v]=curve[Math.max(0,j-1)],[a,b]=curve[Math.min(curve.length-1,j+1)]
        const n=new T.Vector3((b-v)*f.c,u-a,-(b-v)*f.s).normalize()
        if(!j||j===curve.length-1)n.set(Math.sign(b-v)*f.c,0,-Math.sign(b-v)*f.s)
        const i=start+j*4
        for(let k=Math.max(i-2,start);k<Math.min(end,i+2);k++)normal.setXYZ(k,n.x,n.y,n.z)
      }
      end=start
    }
  }
}
