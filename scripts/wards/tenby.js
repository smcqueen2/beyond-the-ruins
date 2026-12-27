import * as T from 'three'
import {groundAt} from './relief.mjs'

// Tenby's continuous sea is modelled relative to the ward. The terrain
// references a different datum on the summit, submerging the narrow
// saddle between the two beaches. Tie a separate, unbaked surface to the
// existing approach and fade that adjustment into the off-site mainland.
export function headland(site,scene,land,sample){
  if(site.id!=='tenby'||!sample)return
  const paths=site.paths.filter(([x])=>x<-80)
  if(!paths.length)return
  const [x0,y0,,,,z0]=paths.reduce((a,b)=>a[0]<b[0]?a:b)
  const level=site.pool[1],start=sample(x0,y0)
  if(start===null||start>=z0)return
  const {smoothstep,clamp,lerp}=T.MathUtils
  function terrain(x,y){
    const h=sample(x,y)
    if(h===null)return -100
    const step=site.grid.step
    return (4*h+(sample(x-step,y)??h)+(sample(x+step,y)??h)+
      (sample(x,y-step)??h)+(sample(x,y+step)??h))/8
  }
  const offset=z0-terrain(x0,y0)
  const g=land.land.geometry,attrs=g.attributes,n=Math.sqrt(attrs.position.count)
  const p=attrs.position.clone(),wear=attrs.wear
  const axis=Array.from({length:n},(_,i)=>p.getX(i))
  // Reuse groundAt's second channel to interpolate the overlap in 2 cm
  // increments. The water texture reads the upper surface only.
  const lap=new Uint8Array(p.count*2)
  function shelf(x,y,base,d,i){
    const context=terrain(x,y)
    let high=context+(1-smoothstep(context,-14,6))*offset
    // The original road, walk and gate apron retain their exact grade.
    let gap=Infinity,grade
    for(const [a,b,c,e,w,z,Z] of paths){
      const u=c-a,v=e-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1)
      const near=Math.hypot(x-a-t*u,y-b-t*v)-.5*w
      if(near<gap){gap=near;grade=lerp(z,Z,t)}
    }
    if(gap<20){
      const shoulder=grade-.08-.092*gap
      const graded=lerp(shoulder,Math.min(shoulder,high),smoothstep(gap,.2,5))
      // Tuck the skirt beneath the existing road. A signed slope keeps
      // even triangles straddling the verge clear of the travelled strip.
      const rise=(gap-.12)*2.7
      if(rise<0){lap[i*2]=Math.min(Math.ceil(-rise*50),230);return base}
      high=lerp(graded,high,smoothstep(gap,1,20))
      // 2.05 m covers the longest diagonal in the compact approach mesh.
      if(gap<=2.05)high=Math.min(base+rise,high)
    }
    return lerp(high,base,Math.max(smoothstep(x,-88,-76),smoothstep(y,21,54),smoothstep(d,72,218)))
  }
  const lifted=new Uint8Array(p.count),indices=[]
  for(let i=2*n;i<p.count-2*n;i++){
    const x=p.getX(i),y=-p.getZ(i),base=p.getY(i)
    if(x>=-76||y>=54||i%n<2||i%n>=n-2)continue
    const d=Math.hypot(x-x0,y-y0)
    if(d>=218)continue
    const h=shelf(x,y,base,d,i)
    if(h<=base+.02||h<level-2)continue
    lifted[i]=1
    p.setY(i,h)
  }
  // Use the merged surface's display normals on both sides of the seam.
  // The registered terrain receiver, index, positions and UVs stay fixed.
  const normal=new T.Vector3()
  const pos=[],uv=[],tone=[],trace=[],norm=[]
  const refs=new Uint32Array(p.count)
  function vertex(i){
    if(refs[i])return refs[i]-1
    const x=p.getX(i),h=p.getY(i)
    refs[i]=1+pos.length/3
    pos.push(x,h-lap[2*i]*.02,p.getZ(i))
    uv.push(attrs.uv.getX(i),attrs.uv.getY(i))
    trace.push(wear.getX(i),1-smoothstep(h-level,.5,4.6))
    const nx=(p.getY(i-1)-p.getY(i+1))/(p.getX(i+1)-p.getX(i-1))
    const nz=(p.getY(i-n)-p.getY(i+n))/(p.getZ(i+n)-p.getZ(i-n))
    normal.set(nx,1,nz).normalize()
    norm.push(normal.x,normal.y,normal.z)
    if(!lifted[i])attrs.normal.setXYZ(i,normal.x,normal.y,normal.z)
    if(!lifted[i]&&attrs.color)tone.push(attrs.color.getX(i),attrs.color.getY(i),attrs.color.getZ(i))
    else tone.push(.918,.934,.95)
    return refs[i]-1
  }
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
    if(lifted[a]||lifted[b]||lifted[c])indices.push(vertex(a),vertex(b),vertex(c))
  }
  if(!indices.length)return
  attrs.normal.needsUpdate=true
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('wear',new T.Float32BufferAttribute(trace,2))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  geometry.setIndex(indices)
  const m=land.land.material,material=m.clone()
  material.onBeforeCompile=m.onBeforeCompile
  material.customProgramCacheKey=m.customProgramCacheKey
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Headland saddle'
  mesh.receiveShadow=true
  scene.add(mesh)
  const contact=groundAt(axis,p.array,lap,()=>[0,0,0]),height=land.height
  land.height=(x,y)=>{
    if(x>=-66||x<=-400||y>=61||y<=-255)return height(x,y)
    const [h,overlap]=contact(x,y)
    return overlap?Math.max(height(x,y),h-.02*overlap):h
  }
  // Water's depth lookup and free flight use the same exposed surface.
  return {geometry:new T.BufferGeometry().setAttribute('position',p)}
}
