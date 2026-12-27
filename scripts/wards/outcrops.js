import * as T from 'three'
import {marks,shot} from './shots.mjs'

// Keep the original navigation surface, planting roots and lighting charts.
// Only steep banks receive outcrops. Avoid the ward, roads, bridge spans
// and the entire sweep of each cinematic camera.
function clearance(site,r){
  // A small castle can have more than 20,000 exposed vertices. Bin the
  // *expanded* paths and eye positions once, not once for each vertex.
  const bins=new Map(),stops=marks(site)
  const cell=x=>Math.floor(x/8)
  function cover(a,b,c,d,w,blocked){
    for(let x=cell(Math.min(a,c)-w);x<=cell(Math.max(a,c)+w);x++){
      for(let y=cell(Math.min(b,d)-w);y<=cell(Math.max(b,d)+w);y++){
        const key=x+','+y
        if(!bins.has(key))bins.set(key,[])
        bins.get(key).push(blocked)
      }
    }
  }
  for(const [a,b,c,d,w] of site.paths){
    const dx=c-a,dy=d-b,dd=dx*dx+dy*dy||1,margin=r+1+w*.5
    cover(a,b,c,d,margin,(x,y)=>{
      const t=T.MathUtils.clamp(((x-a)*dx+(y-b)*dy)/dd,0,1)
      return (x-a-dx*t)**2+(y-b-dy*t)**2<margin*margin
    })
  }
  for(let i=1;i<stops.length;i++){
    const path=shot(stops[i-1],stops[i],site.shots[site.views[i-1][0]])
    for(let j=0;j<=30;j++){
      const {eye:[u,v,z]}=path.sample(j/30)
      if(z<12)cover(u,v,u,v,r+2,(x,y,h)=>(u-x)**2+(v-y)**2+(z-h)**2<(r+2)**2)
    }
  }
  return (x,y,h)=>{
    const checks=bins.get(cell(x)+','+cell(y))
    if(checks)for(const blocked of checks)if(blocked(x,y,h))return false
    return true
  }
}

// Form a continuous skin on exposed steep ground. Its edges tuck into
// the original bank, with a taper at the rim, roads, and the waterline.
// Keep it outside the archaeological model and its protected approaches.
export function outcrops(site,scene,land){
  if(!['coast','ridge','hill'].includes(site.terrain))return
  const source=land.land.geometry
  const {position:p,normal,wear,color,uv}=source.attributes
  const [rx,ry]=site.radius
  const water=site.water?.[3]??site.pool?.[1]??-Infinity
  const clear=clearance(site,1.2)
  const offset=new Float32Array(p.count)
  // Ditches through the ridge can run well inside the top of the hill.
  // Work on the steep faces of deep dry cuts, leaving the lip, floor,
  // existing bridges and the broader, wet or grassy banks alone.
  const cuts=site.pool?[]:(site.ditches||[]).filter(d=>d[5]>=3.1)
  const far=cuts.length?34:40
  const inCut=(x,y)=>cuts.some(([a,b,c,d,w])=>{
    const dx=c-a,dy=d-b
    const t=T.MathUtils.clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1)
    return (x-a-dx*t)**2+(y-b-dy*t)**2<.26*w*w
  })
  const rough=(x,y)=>{
    let h=Math.imul(x,372641)+Math.imul(y,840791)
    h=Math.imul(h^(h>>>13),0x5bd1e995)
    return ((h^(h>>>14))>>>0)/4294967296
  }
  function noise(x,y){
    const u=Math.floor(x),v=Math.floor(y)
    const a=rough(u,v),b=rough(u+1,v),c=rough(u,v+1),d=rough(u+1,v+1)
    return (a+(b-a)*(x-u))*(1-y+v)+(c+(d-c)*(x-u))*(y-v)
  }
  const smooth=T.MathUtils.smoothstep
  for(let i=0;i<p.count;i++){
    const vertical=normal.getY(i)
    if(vertical>.78||vertical<.04||wear.getX(i)>.001)continue
    const x=p.getX(i),y=-p.getZ(i),z=p.getY(i)
    if(z<=water+.2||z>3)continue
    const d=(Math.hypot(x/rx,y/ry)-1)*Math.min(rx,ry)
    const cut=z<-.18&&inCut(x,y)
    if((!cut&&(d<1||d>far))||!clear(x,y,z))continue
    const t=smooth(d,1,4)*(1-smooth(d,far-14,far))*smooth(z-water,.2,1.84)
    const u=x*.28+y*.19,v=y*.28-x*.19,h=z+.189*x-.087*y
    const lode=noise(u,h*.64),fold=noise(v*.56+u*.42,h*.23)
    const grain=noise(h*1.8+v,u*2.18)
    const a=.82*lode+.51*fold+.41*grain-.26
    offset[i]=t*smooth(1-vertical,.22,.55)*Math.min(1.07,Math.max(.0,a))
    if(cut){
      const seam=noise(x*.23,y*.22)*.53-.12*x+.07*y+z
      const lip=Math.floor(seam*.57)
      const vein=noise((x-y)*.41+lip*1.7,lip*.84)
      const shape=Math.min(1.02,1.09*vein+.72*grain-.58*fold-.174)
      const stop=smooth(-z+1.54*(lode-.5),.18,1.12)*smooth(z-water,.2,1.84)
      offset[i]=Math.max(offset[i],stop*smooth(1-vertical,.22,.54)*shape)
    }
  }
  const refs=new Uint32Array(p.count)
  const pos=[],texcoord=[],shade=[],surface=[],index=[]
  function vertex(i){
    if(refs[i])return refs[i]-1
    const j=pos.length/3
    refs[i]=j+1
    const delta=offset[i]-.116
    pos.push(p.getX(i)+delta*normal.getX(i),p.getY(i)+delta*normal.getY(i),p.getZ(i)+delta*normal.getZ(i))
    texcoord.push(uv.getX(i),uv.getY(i))
    const tone=1-.26*smooth(delta,-.15,.14)+.33*smooth(delta,.14,.8)
    shade.push(color.getX(i)*tone,color.getY(i)*tone,color.getZ(i)*tone)
    surface.push(0,wear.getY(i))
    return j
  }
  for(let j=0;j<source.index.count;j+=3){
    const a=source.index.array[j],b=source.index.array[j+1],c=source.index.array[j+2]
    if(Math.max(offset[a],offset[b],offset[c])>.116)index.push(vertex(a),vertex(b),vertex(c))
  }
  if(index.length<300)return
  const geometry=new T.BufferGeometry()
  for(const [name,array,n] of [['position',pos,3],['color',shade,3],['uv',texcoord,2],['wear',surface,2]]){
    geometry.setAttribute(name,new T.Float32BufferAttribute(array,n))
  }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Match the underlying slope on the fringe. Share its sky occlusion
  // and ground bounce as well, so the boundary survives changes of light.
  const faces=geometry.attributes.normal,n=new T.Vector3(),original=new T.Vector3()
  for(let i=0;i<refs.length;i++)if(refs[i]){
    const j=refs[i]-1
    n.fromBufferAttribute(faces,j)
    original.fromBufferAttribute(normal,i).lerp(n,smooth(offset[i],.07,.38)).normalize().toArray(faces.array,3*j)
  }
  const mesh=new T.Mesh(geometry,land.land.material)
  mesh.name='Scarp outcrops'
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  return mesh
}

// The rock sometimes overhangs the original height field. Only visitors
// flying beyond the path need a second ground check. Build a small spatial
// index on the first flight movement and retain the highest intersection.
// The cliff, stack and rock meshes all use untransformed world coordinates.
export function flightGround(height,...meshes){
  const faces=meshes.filter(Boolean).map(m=>m.geometry)
  if(!faces.length)return height
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),hit=new T.Vector3()
  const face=new T.Triangle(),box=new T.Box3(),bins=new Map()
  const cell=v=>Math.floor(v/5)
  function triangle(g,i){
    const I=g.index.array
    return face.setFromAttributeAndIndices(g.attributes.position,I[i],I[i+1],I[i+2])
  }
  function register(g){
    for(let i=0;i<g.index.count;i+=3){
      triangle(g,i)
      box.makeEmpty().expandByPoint(face.a).expandByPoint(face.b).expandByPoint(face.c)
      for(let u=cell(box.min.x);u<=cell(box.max.x);u++){
        for(let v=cell(box.min.z);v<=cell(box.max.z);v++){
          const key=u+','+v
          if(!bins.has(key))bins.set(key,[])
          bins.get(key).push(g,i)
        }
      }
    }
  }
  return (x,y)=>{
    let h=height(x,y)
    if(!bins.size)faces.forEach(register)
    const group=bins.get(cell(x)+','+cell(-y))
    if(!group)return h
    ray.origin.set(x,200,-y)
    for(let i=0;i<group.length;i+=2){
      triangle(group[i],group[i+1])
      if(ray.intersectTriangle(face.a,face.b,face.c,false,hit))h=Math.max(h,hit.y)
    }
    return h
  }
}
