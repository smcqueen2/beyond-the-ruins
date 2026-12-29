import * as T from 'three'
import {profile} from './tower.mjs'

// At the west side of Kidwelly's gate the ends of two ditch segments
// overlap. The grid falls below both projecting footings. Fit a short
// earthen slope under their exposed edges without moving the plinths,
// the ditch floor under the bridge or any of the baked terrain samples.
export function towerBanks(site,land){
  if(site.id!=='kidwelly')return
  const {position:p,wear,normal}=land.geometry.attributes
  const n=Math.sqrt(p.count),mid=(n-1)/2,step=p.getX(mid+1)
  const filled=new Map(),cells=new Set()
  for(const t of [10,12]){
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
      if(floor>base+1.65)continue
      const u=p.getX(b),v=-p.getZ(b)
      // Carry the grade a little way into the masonry. Stopping at
      // the grid point just inside the wall gives a sawtooth joint.
      let distance=-.79
      for(const [q,r,dx,dy] of planes)distance=Math.max(distance,(u-q)*dx+(v-r)*dy)
      if(distance>5)continue
      const h=base+.59-1.06*distance+.13*Math.sin(.88*u+.73*v)+.084*Math.cos(1.74*v)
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
      pos.push(u,patch?.h??p.getY(i)-.065,-v)
      uv.push(u/4,v/4)
      trace.push(wear.getX(i),wear.getY(i))
      const shade=patch?Math.round(124+131*T.MathUtils.smoothstep(patch.distance,-.15,.97)):255
      colors.push(shade,shade,shade)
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
