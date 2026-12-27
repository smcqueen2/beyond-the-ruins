import * as T from 'three'
import {Batch,thinLeaves} from '@og/habitat.js'
import {meadowWind} from './wind.js'
import {groundAt} from './relief.mjs'
import {wetMargins} from './margins.mjs'

// Only sheltered river margins and open moats. Leave the surf, the
// built-up Tawe and the small high-level cisterns clear.
const beds=new Set(['kenfig','candleston','pennard','llanblethian','kidwelly','dinefwr',
  'white-castle','skenfrith','raglan','chepstow','cilgerran','rhuddlan'])

function near(x,y,a,b,c,d,r){
  const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
  return (x-a-u*t)**2+(y-b-v*t)**2<r*r
}
function quay(x,y,ring){
  let inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j]
    if(near(x,y,a,b,c,d,.56))return true
    if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))inside=!inside
  }
  return inside
}

export function rushes(site,land,modest){
  if(!beds.has(site.id))return
  const level=site.water?.[3]??site.pool[1]
  const quays=site.solids.filter(([,low,high])=>low<level+1.37&&high>level-.26)
  const {index,attributes}=land.geometry,pos=attributes.position.array
  const axis=Array.from({length:Math.sqrt(attributes.position.count)},(_,i)=>pos[3*i])
  const sample=groundAt(axis,pos,attributes.wear.array,()=>[])
  const wet=wetMargins(site)
  function clear(x,y){
    for(const [a,b,c,d,w] of site.paths)if(near(x,y,a,b,c,d,w*.5+.61))return false
    for(const [a,b,c,d,,w] of site.walls)if(near(x,y,a,b,c,d,w*.5+.52))return false
    for(const [,a,b,w,d] of site.towers)if(Math.hypot(x-a,y-b)<Math.hypot(w,d)*.5+.44)return false
    for(const [ring] of quays)if(quay(x,y,ring))return false
    return true
  }
  let seed=813
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const eyes=[site.entrance.eye,...site.views.map(v=>v[2])]
  const spots=[],z=level+.016
  // Intersect each actual triangle with the water line. This keeps the
  // reeds against the correct shore even on the coarser phone mesh.
  const ix=index.array
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
    const l=pos[a+1]<z,m=pos[b+1]<z,n=pos[c+1]<z
    if(l===m&&m===n)continue
    const first=l===m?c:m===n?a:b
    const second=l===m?a:m===n?b:c,third=l===m?b:m===n?c:a
    const t=(z-pos[first+1])/(pos[second+1]-pos[first+1])
    const u=(z-pos[first+1])/(pos[third+1]-pos[first+1])
    const x=pos[first]+t*(pos[second]-pos[first]),y=-pos[first+2]+t*(pos[first+2]-pos[second+2])
    const dx=pos[first]+u*(pos[third]-pos[first])-x,dy=-pos[first+2]+u*(pos[first+2]-pos[third+2])-y
    if(x*x+y*y>172**2||!wet(x,y,z,.1))continue
    const length=Math.hypot(dx,dy)
    for(let k=random();k<length*.89;k++){
      const f=k/(length*.89),p=x+dx*f,q=y+dy*f
      const patch=Math.sin(p*.33+q*.39)+Math.sin(q*.66-p*.18)+.47*Math.cos(p*1.38+q*.77)
      if(patch<.04)continue
      const slope=Math.abs(sample(p+.27*dy/length,q-.27*dx/length)[0]-sample(p-.27*dy/length,q+.27*dx/length)[0])/.54
      if(slope>1.64)continue
      const size=(.71+.25*patch)*(.83+.28*random())*(1-.19*slope)
      let d=90
      for(const eye of eyes)d=Math.min(d,Math.hypot(eye[0]-p,eye[1]-q))
      if(d>86&&patch<1)continue
      spots.push({x:p,y:q,size,order:random()*(.27+d*.025)})
    }
  }
  const leaves=new Batch(),flex=[]
  const shade=new T.Color()
  const limit=modest?225:565
  let plants=0
  // The same material and five-vertex motion as the meadow. Broad,
  // arching leaves around upright inner growth and spent seed spikes.
  function tuft(x,y,z,size){
    const angle=random()*6.28
    for(let i=0;i<7;i++){
      const a=i*2.4+angle,s=Math.sin(a),c=Math.cos(a)
      const spike=i===6&&random()<.39
      const w=size*(spike ? .008:.011+.015*random())
      const lean=size*(.044+(6-i)*(.026+.042*random()))
      const height=size*(spike?1.17:.44+.052*i+.33*random())
      const dry=spike||random()<.14
      shade.setHSL(dry ? .084+.047*random():.16+.055*random(),.35+.31*random(),.111+.116*random())
      const vertex=(d,l,u,k)=>{
        flex.push(l===0?0:l===1?height:-height)
        return leaves.pt(x+s*d+c*u,y-c*d+s*u,z-.093+l*height,[shade.r*k,shade.g*k,shade.b*k],c*lean,s*lean)
      }
      const m=.014+.27*lean,b=spike?w*1.93:w*.61
      const l=vertex(-w,0,.009,.16),r=vertex(w,0,.009,.16)
      const p=vertex(b,.62,m,spike ? .55:.76),q=vertex(-b,.62,m,spike ? .76:.91)
      leaves.quad(l,r,p,q)
      leaves.indices.push(q,p,vertex(0,1,lean,spike?1.73:1.34))
    }
  }
  // Shuffle first so the cap never produces a bare end to a river.
  spots.sort((a,b)=>a.order-b.order)
  for(const {x,y,size} of spots){
    const count=(modest?4:9)+random()*4
    for(let i=0;i<count&&plants<limit;i++){
      const radius=.67*random(),a=6.28*random()
      const p=x+radius*Math.cos(a),q=y+radius*Math.sin(a)
      const [h,w]=sample(p,q)
      if(h<level-.14||h>level+.18||w>.046||!wet(p,q,h,.29)||!clear(p,q))continue
      // Exclude sharp steps where a fan could overhang the bank.
      if(sample(p-.055,q)[0]<h-.077||sample(p+.055,q)[0]<h-.077||
        sample(p,q-.055)[0]<h-.077||sample(p,q+.055)[0]<h-.077)continue
      tuft(p,q,h,size*(.78+.42*random())*(1-.48*radius))
      plants++
    }
    if(plants===limit)break
  }
  if(!plants)return
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const mesh=leaves.draw('Water margin',mat,false)
  mat.onBeforeCompile=thinLeaves
  meadowWind(mesh,flex)
  return mesh
}
