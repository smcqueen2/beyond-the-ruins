import * as T from 'three'
import {V,beam,option,flush} from '@og/model.js'

// This stair faces due north in the finished plan. Fit continuous rails
// to the tops of the posts and stringers under the uphill end of each
// tread. The four long timbers share the live pass used by moving timber.
export function keepStair(site,scene){
  if(site.id!=='skenfrith')return
  const [,x,y]=site.towers[4]
  const {run,rise,count,start,top}=site.stair
  const oak=scene.children.find(o=>o.material?.surfaceId===3).material
  option('keep-stair')
  for(const side of [-1,1]){
    const frame=(u,v,h)=>V(x+side*u,y+start+v,top+h-v*rise/run)
    const span=run*(count-1)
    beam(frame(.83,-.064,.9),frame(.83,span+.132,.9),.13,oak,.126)
    beam(frame(.76,-.27,-.36),frame(.76,span+.09,-.36),.16,oak,.258)
  }
  option()
  flush()
}

// The recorded scene represents earth over the keep's foot with eight
// nested, level courts. Dress those risers with a continuous turf bank.
// Keep the masonry batter, timber access and baked triangles unaltered.
export function keepBank(site,terrain){
  if(site.id!=='skenfrith')return
  const [,x,y]=site.towers[4]
  const [base,foot]=site.courts[0],[crown,high]=site.courts.at(-1)
  const radius=([a,b])=>Math.hypot(a-x,b-y)
  const outer=radius(base[0]),inner=radius(crown[0])
  const slope=(high-foot)/(outer-inner)
  const count=base.length*3,steps=16
  const pos=[],uv=[],color=[],wear=[],idx=[]
  for(let k=0;k<=steps;k++)for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count
    const r=T.MathUtils.lerp(inner-.24,outer+1.13,k/steps)
    const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r
    const soil=terrain.height(u,v)
    const relief=.035*Math.sin(a*7+.26*r)+.026*Math.sin(a*4-1.64*r)
    const h=foot+(outer-r)*slope+.078+relief
    const z=T.MathUtils.lerp(h,soil-.05,T.MathUtils.smoothstep(r,outer+.14,outer+1.13))
    const shade=.69+.31*T.MathUtils.smoothstep(r,inner-.18,inner+.77)
    pos.push(u,z,-v)
    uv.push(u/4,v/4)
    color.push(shade,shade,shade)
    wear.push(0,0)
    if(k){
      const j=k*count+i,t=k*count+(i+1)%count
      idx.push(j-count,j,t,j-count,t,t-count)
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['color',color,3],['wear',wear,2],['uv',uv,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  }
  g.setIndex(idx)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,terrain.land.material)
  mesh.name='Keep earth bank'
  mesh.receiveShadow=true
  terrain.land.add(mesh)
  return mesh
}
