import * as T from 'three'

// The modern cover over the ditch meets the same field as the medieval
// approach. Reuse the field's material. Only the bank's vertices change.
export function bankSurface(scene,geometry,id){
  const land=scene.children.find(o=>o.geometry?.attributes.wear)
  if(!land)return
  const ground=land.geometry.attributes,grid=Math.sqrt(ground.position.count)
  const {widthSegments:w,heightSegments:d}=geometry.parameters
  const {position,normal,color,uv}=geometry.attributes
  const {smoothstep,lerp}=T.MathUtils
  const wear=new T.BufferAttribute(new Float32Array(2*position.count),2)
  // These approaches all lie on landscape.js's uniform inner grid. Use
  // the rendered diagonal on both the desktop and compact grids.
  const mid=(grid-1)/2,step=ground.position.getX(mid+1)
  const n=new T.Vector3(),t=new T.Vector3()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=-position.getZ(i)
    const u=mid+x/step,v=mid+y/step,a=Math.floor(u),b=Math.floor(v)
    const du=u-a,dv=v-b
    const j=a+b*grid,k=j+(du>dv?1:grid),l=j+grid+1
    const f=1-Math.max(du,dv),g=Math.abs(du-dv),h=Math.min(du,dv)
    const sample=(attr,axis)=>f*attr.getComponent(j,axis)+g*attr.getComponent(k,axis)+h*attr.getComponent(l,axis)
    // Round off the steep lip where it meets the path. Preserve which
    // side of the ground each vertex is on, the crest and the deep fill.
    const height=position.getY(i)-sample(ground.position,1)
    const rim=Math.hypot(2*(i%(w+1))/w-1,2*Math.floor(i/(w+1))/d-1)
    const grade=.92*smoothstep(rim,.62,.84)*(1-smoothstep(Math.abs(height),.18,1))
    position.setY(i,position.getY(i)-height*grade)
    const gap=height*(1-grade),raised=smoothstep(gap,.018,id==='kenfig'?.52:.23)
    const buried=id==='kenfig'?smoothstep(gap,.018,.14):raised
    const sand=id==='kenfig'?.26+.55*color.getX(i):id==='pennard'?.19:0
    uv.setXY(i,x*.25,y*.25)
    wear.setXY(i,lerp(sample(ground.wear,0),-1,buried),lerp(sample(ground.wear,1),sand,raised))
    const warmth=id==='kenfig'?raised:0
    if(ground.color)color.setXYZ(i,(1+.1*warmth)*sample(ground.color,0),
      (1-.047*warmth)*sample(ground.color,1),(1-.16*warmth)*sample(ground.color,2))
    const face=ground.normal
    n.set(sample(face,0),sample(face,1),sample(face,2)).lerp(t.fromBufferAttribute(normal,i),raised).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  geometry.setAttribute('wear',wear)
  // The original field has wear in [0,1]. Only the raised cover goes
  // negative, fading the wheel tracks on streets buried by sand or turf.
  const m=land.material,prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-bank'
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader
      .replace('float track=wearRG.r;','float track=wearRG.r*clamp(1.+trace.x,0.,1.);')
  }
  return m
}
