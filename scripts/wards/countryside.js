import {wetMargins} from './margins.mjs'
import * as T from 'three'
import {Batch} from '@og/habitat.js'
import {marks,shot} from './shots.mjs'
import {meadow} from './meadow.js'
import {scrub} from './scrub.js'
import {roundLeaves} from './sprig.js'
import {leafEdges} from './wind.js'
import {projectGroves,rootPatch} from './grove-shade.mjs'

// Tour cameras can sweep outside the walls. Keep the trees clear of the
// approach and of the sampled flight path, including the reverse journey.
function corridors(site){
  const points=[],stops=marks(site)
  for(let i=1;i<stops.length;i++){
    const path=shot(stops[i-1],stops[i],site.shots[site.views[i-1][0]])
    for(let j=0;j<=24;j++){
      const [x,y,h]=path.sample(j/24).eye
      if(h<52)points.push([x,y,h])
    }
  }
  for(const [,,eye] of site.views)points.push(eye)
  return (u,v,z)=>{
    for(let i=0;i<points.length;i++){
      const a=points[i]
      if(a[2]<z+4&&(a[0]-u)**2+(a[1]-v)**2<14*14)return false
    }
    return true
  }
}

// Terrain is regularly spaced on the hill and opens out rapidly beyond it.
// Estimate shelter from two pairs of opposing horizons. Use the slope
// on both sides so a tilted plane stays bright, a narrow valley darkens.
function terrain(land,record){
  const {position:p,color}=land.geometry.attributes
  const n=Math.sqrt(p.count)
  const axis=Array.from({length:n},(_,i)=>p.getX(i))
  const at=i=>p.array[i*3+1]
  const shade=new Uint8Array(p.count)
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
    const i=y*n+x,z=at(i)
    let cut=0
    for(const step of [2,6,16]){
      if(x<step||x+step>=n||y<step||y+step>=n)break
      const dx=(at(i+step)-z)/(axis[x+step]-axis[x])+(at(i-step)-z)/(axis[x]-axis[x-step])
      const dy=(at(i+step*n)-z)/(axis[y+step]-axis[y])+(at(i-step*n)-z)/(axis[y]-axis[y-step])
      cut+=Math.max(-.12,Math.min(1.6,dx+dy))
    }
    const cover=Math.min(.55,.22*cut)
    const col=color.array
    col[3*i]=Math.min(255,col[3*i]*(1-cover))
    col[3*i+1]=Math.min(255,col[3*i+1]*(1-cover*.87))
    col[3*i+2]=Math.min(255,col[3*i+2]*(1-cover*.63))
  }
  const start=value=>{
    let a=0,b=n
    while(a<b){
      const mid=(a+b)>>1
      if(axis[mid]<value)a=mid+1
      else b=mid
    }
    return a
  }
  const crowns=[]
  return {
    crown(x,y,h,rise,r){
      // Each shadow receiver follows a complete group of sprays.
      // Centre their normals below its crown, above the bare stem.
      record(x,y,h+.26*rise)
      crowns.push(x,y,h+rise,rise,r)
    },
    shadow(x,y,r){
      rootPatch(axis,start,shade,x,y,r)
    },
    apply(){
      const col=color.array
      for(let i=0;i<p.count;i++)if(shade[i]){
        const f=shade[i]/255
        col[i*3]*=1-f
        col[i*3+1]*=1-.87*f
        col[i*3+2]*=1-.65*f
      }
      color.needsUpdate=true
      if(!crowns.length)return
      const trees=new Float32Array(crowns)
      const cover=new T.BufferAttribute(new Uint8Array(p.count),1,true)
      land.geometry.setAttribute('groveShade',cover)
      return sun=>{
        projectGroves(axis,start,p.array,trees,cover.array,sun)
        cover.needsUpdate=true
      }
    }
  }
}

// Distant stands share the near trees' leaf cutout. Several intersecting
// sprays and a sloped crown keep volume when viewed on the way to the plan.
// These are illustrative groupings on the existing ground, not a record
// of individual trees. Do not place them on the castle platform.
export function countryside(site,scene,land,modest){
  meadow(site,scene,land.land,modest)
  const canopy=new Batch(),centres=[]
  const record=(x,y,z)=>centres.push(canopy.vertices.length,x,z,-y)
  const field=terrain(land.land,record)
  const leaves=scene.getObjectByName('Woodland')?.material.map
  if(!leaves)return
  const [rx,ry]=site.radius
  const coast=site.terrain==='coast',dune=site.terrain==='dunes'
  const wet=wetMargins(site)
  const clear=corridors(site)
  const trunks=new Batch(),tone=new T.Color()
  let seed=21327
  for(const ch of site.id)seed=Math.imul(seed,397)^ch.charCodeAt(0)
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const tint=k=>[tone.r*k,tone.g*k,tone.b*k]
  const light=(x,y,h,a,w,t,angle)=>{
    const dx=Math.cos(a),dy=Math.sin(a)
    const pt=(u,v,l)=>canopy.pt(x+w*(dx*u+dy*v*angle),y+w*(dy*u-dx*v*angle),h+t*v,tint(l),(u+1)/2,(v+1)/2)
    canopy.quad(pt(-1,-1,.36),pt(1,-1,.47),pt(1,1,1.25),pt(-1,1,1.03))
  }
  function tree(x,y,size,hue){
    const dist=Math.hypot(x/rx,y/ry)
    if(dist<1.33||Math.hypot(x,y)>504||Math.abs(x)<rx+19&&Math.abs(y)<ry+19)return
    const h=land.height(x,y)
    if(!clear(x,y,h+size))return
    // Thin out on exposed rock and at water margins.
    const slope=Math.max(Math.abs(land.height(x+3,y)-h),Math.abs(land.height(x,y+3)-h))
    if(slope>2.4||wet(x,y,h-1.6*slope))return
    const a=6.283*r()
    const w=size*(.42+.24*r()),t=size*(.34+.13*r())
    const crown=h+size*.63
    tone.setHSL(hue+.029*r(),.32+.25*r(),.085+.099*r())
    // Stagger the forks within the original footprint. Varying the
    // height of the leader breaks up the repeated domes on the skyline.
    for(let i=0;i<3;i++){
      const b=a+2.094*i
      light(x+.13*w*Math.cos(b),y+.13*w*Math.sin(b),crown+.12*t*Math.sin(b),
        b,w*(.86+.14*Math.cos(3*b+y)),t*(.92+.14*Math.sin(b+x)),.24)
    }
    light(x,y,crown+t*(.41+.16*Math.sin(a)),a,w*.85,t*.27,.95)
    const trunk=(u,v)=>trunks.pt(x+u*size*.024*Math.cos(a),y+u*size*.024*Math.sin(a)+v*.12,h-.26+v*size*.74,[.052,.039,.024])
    trunks.quad(trunk(-1,0),trunk(1,0),trunk(.42,1),trunk(-.42,1))
    field.shadow(x,y,w*1.64)
    field.crown(x,y,h,size*.63,w*1.09)
  }
  const count=Math.round((modest?66:112)*(coast?.72:dune?.42:1))
  for(let i=0;i<count;i++){
    const a=r()*6.283,d=24+Math.pow(r(),1.38)*317
    const x=(rx+d)*Math.cos(a),y=(ry+d)*Math.sin(a)
    const phase=r()*6.283,u=Math.cos(phase),v=Math.sin(phase)
    const length=16+35*r(),width=6+14*r(),hue=.183+.083*r()
    const size=(dune?.63:coast?.85:1)*(5.1+5.1*r())
    for(let j=0;j<(modest?22:35);j++){
      const b=(r()+r()-1)*length,c=(r()+r()-1)*width
      tree(x+u*b+v*c,y+v*b-u*c,size*(.57+.7*r()),hue)
    }
  }
  // Sparse woodland on the high ridges beyond the nearby groves. At
  // these distances each group is only a few pixels tall. Root the low
  // branches on the terrain and keep them in the existing canopy batch.
  // A low or sea horizon has no trees here.
  for(let i=0;i<(modest?68:108);i++){
    const a=6.283*r(),d=360+r()*405,c=Math.cos(a),s=Math.sin(a)
    const x=d*c,y=d*s,z=land.height(x,y)
    if(z<d*.067||wet(x,y,z))continue
    const length=19+56*r(),hue=.184+.071*r(),size=6+4*r()
    for(let j=0;j<(modest?13:24);j++){
      const across=(r()+r()-1)*length,along=(r()+r()-1)*25
      const u=x+c*along-s*across,v=y+s*along+c*across,h=land.height(u,v)
      if(h<d*.05||wet(u,v,h))continue
      const crown=size*(.72+.52*r())
      tone.setHSL(hue+r()*.021,.29+r()*.21,.067+r()*.047)
      light(u,v,h+.46*crown,a+1.57+r()*.32,crown*.72,crown*.63,.27)
      light(u,v,h+.52*crown,a+.087,crown*.53,crown*.56,.61)
      record(u,v,h)
      field.shadow(u,v,crown*.92)
    }
  }
  scrub(site,land.land,modest,canopy,field,clear)
  trunks.draw('Grove trunks',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),false)
  const mesh=canopy.draw('Grove canopy',new T.MeshLambertMaterial({map:leaves,alphaTest:.39,
    side:T.DoubleSide,vertexColors:true,alphaToCoverage:true}),false)
  if(mesh){
    mesh.material.onBeforeCompile=leafEdges
    roundLeaves(mesh,centres)
  }
  return field.apply()
}
