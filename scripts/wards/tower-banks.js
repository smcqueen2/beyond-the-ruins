import * as T from 'three'
import {profile} from './tower.mjs'

// Tower indices from each scene.mjs. Where the ditch or hillside
// drops below a projecting footing, continue the bank locally. Leave
// the plinths, bridge clearances and baked terrain samples in place.
const edges=new Map([
  ['kidwelly',[10,12]],   // overlapping cuts west of the southern gate
  ['dinefwr',[1,3]],      // northern drum and rectangular projection
  ['carreg-cennen',[8]]   // outer ward on the north-east slope
])

export function towerBanks(site,land){
  const towers=edges.get(site.id)
  if(!towers)return
  const {position:p,wear,normal,color}=land.geometry.attributes
  const n=Math.sqrt(p.count),mid=(n-1)/2,step=p.getX(mid+1)
  const filled=new Map(),cells=new Set()
  for(const t of towers){
    const [shape,x,y,w,d,,angle=0,z=0]=site.towers[t]
    const base=Math.min(z-1,-3),a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
    const k=1+Math.min(.18,.64/w)
    const loop=profile(shape,w,d).map(([u,v])=>[x+k*(c*u-s*v),y+k*(s*u+c*v)])
    // Each footprint is convex. Measure how far the ground lies
    // beyond its most exposed face, including the curved drum.
    const planes=loop.map(([u,v],j)=>{
      const [q,r]=loop[(j+1)%loop.length],span=Math.hypot(q-u,r-v)
      return [u,v,(r-v)/span,(u-q)/span]
    })
    const box=Math.ceil((k*Math.hypot(w,d)*.5+6)/step)
    const cx=mid+Math.round(x/step),cy=mid+Math.round(y/step)
    for(let j=cy-box;j<=cy+box;j++)for(let i=cx-box;i<=cx+box;i++){
      const b=j*n+i,floor=p.getY(b)
      if(floor>base+2.5)continue
      const u=p.getX(b),v=-p.getZ(b)
      // Carry the grade a little way into the masonry. Stopping at
      // the grid point just inside the wall gives a sawtooth joint.
      let distance=-.79
      for(const [q,r,dx,dy] of planes)distance=Math.max(distance,(u-q)*dx+(v-r)*dy)
      if(distance>5)continue
      // Round off the intersection of the cut and the rising bank.
      // Without a shoulder the meeting line exposes the grid diagonal.
      const slope=base+.59-1.06*distance+.13*Math.sin(.88*u+.73*v)+.084*Math.cos(1.74*v)
      const blend=Math.max(0,.81-Math.abs(slope-floor))
      const h=Math.max(slope,floor)+blend*blend/(4*.81)
      if(h<=floor+.018||filled.get(b)?.h>=h)continue
      filled.set(b,{h,distance})
      for(const cell of [b-n-1,b-n,b-1,b])cells.add(cell)
    }
  }
  if(!cells.size)return
  // Copy the diagonal through every cell. Dip the boundary under the
  // original grid, carrying its normals, texture scale and path masks.
  const vertices=new Map(),pos=[],uv=[],trace=[],colors=[],index=[]
  function corner(i){
    if(!vertices.has(i)){
      vertices.set(i,pos.length/3)
      const u=p.getX(i),v=-p.getZ(i)
      const patch=filled.get(i)
      pos.push(u,patch?.h??p.getY(i)-.023,-v)
      uv.push(u/4,v/4)
      trace.push(wear.getX(i),wear.getY(i))
      // Retain any shade already cast by the canopy across the slope.
      const lift=patch?T.MathUtils.smoothstep(patch.h-p.getY(i),0,.38):0
      const shade=patch?255-131*lift*(1-T.MathUtils.smoothstep(patch.distance,-.15,.97)):255
      for(let k=0;k<3;k++)colors.push(Math.round(shade*(color?.getComponent(i,k)??1)))
    }
    return vertices.get(i)
  }
  for(const i of cells){
    const a=corner(i),b=corner(i+1),c=corner(i+n+1),d=corner(i+n)
    index.push(a,b,c,a,c,d)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('wear',new T.Float32BufferAttribute(trace,2))
  g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
  g.computeVertexNormals()
  const old=new T.Vector3(),next=new T.Vector3()
  for(const [i,j] of vertices){
    const rise=pos[j*3+1]-p.getY(i)
    if(rise>.47)continue
    old.fromBufferAttribute(normal,i)
    next.fromBufferAttribute(g.attributes.normal,j)
    old.lerp(next,T.MathUtils.smoothstep(rise,0,.47)).normalize().toArray(g.attributes.normal.array,j*3)
  }
  const bank=new T.Mesh(g,land.material)
  bank.name='Tower footings'
  bank.receiveShadow=true
  land.add(bank)
  return bank
}
