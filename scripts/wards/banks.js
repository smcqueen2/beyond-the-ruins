import * as T from 'three'

// The modern cover over the ditch meets the same field as the medieval
// approach. Reuse the field's material. Only the bank's vertices change.
export function bankSurface(scene,geometry,id,outerBank){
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
  m.customProgramCacheKey=()=>key+(outerBank?'-bank-bridge':'-bank')
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader
      .replace('float track=wearRG.r;','float track=wearRG.r*clamp(1.+trace.x,0.,1.);')
    if(outerBank){
      // The road at Skenfrith runs to the edge of the medieval bridge.
      // Fade that last stretch on BOTH sides of the modern fill seam.
      // The same weight masks wheel tracks, gravel and puddles, and
      // returns to zero as the fill sinks below the historic sill.
      shader.uniforms.outerBank={value:outerBank}
      shader.fragmentShader='uniform vec4 outerBank;\n'+shader.fragmentShader.replace('float trodden=',`
        float sill=length(landPos.xz-outerBank.xy)/outerBank.z;
        float scuff=.24*(tuft-.3)+.32*(grain.r-.25)-.21*(chips-.23);
        endWear*=mix(1.,smoothstep(.52,1.35,sill+scuff),outerBank.w);
        float trodden=`)
    }
  }
  return m
}

// The temporary cover uses PlaneGeometry's diagonal, unlike the terrain
// beneath it. Keep each root and its soft contact on the exposed side of
// the fill. Where the two meshes meet, preserve the field's exact colour.
export function bankBed(site,bank){
  const {position:p,wear,color}=bank.geometry.attributes
  const {widthSegments:w,heightSegments:d}=bank.geometry.parameters,n=w+1
  const x0=p.getX(0),z0=p.getZ(0),dx=p.getX(1)-x0,dz=p.getZ(n)-z0
  function at(x,y){
    const u=(x-x0)/dx,v=(-y-z0)/dz,i=Math.floor(u),j=Math.floor(v)
    if(i<0||i>=w||j<0||j>=d)return
    const s=u-i,t=v-j,a=i+j*n
    const sample=fn=>s+t<1?fn(a)*(1-s-t)+fn(a+1)*s+fn(a+n)*t:
      fn(a+n+1)*(s+t-1)+fn(a+1)*(1-t)+fn(a+n)*(1-s)
    if(sample(k=>wear.getX(k))>-.12)return
    return sample(k=>p.getY(k))
  }
  const lines=site.id==='skenfrith'?[...site.paths,...site.walls.map(([a,b,u,v,,width])=>[a,b,u,v,width])]:site.paths
  const clear=(x,y)=>lines.every(([a,b,p,q,width])=>{
    const u=p-a,v=q-b,t=T.MathUtils.clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1)
    return Math.hypot(x-a-u*t,y-b-v*t)>width*.5+.22
  })
  const shade=new Float32Array(p.count)
  function contact(x,y,strength){
    const i=Math.round((x-x0)/dx),j=Math.round((-y-z0)/dz)
    for(let v=Math.max(0,j-2);v<=Math.min(d,j+2);v++)for(let u=Math.max(0,i-2);u<=Math.min(w,i+2);u++){
      const k=v*n+u
      if(wear.getX(k)>=-.23)continue
      const r2=(p.getX(k)-x)**2+(p.getZ(k)+y)**2
      shade[k]=Math.max(shade[k],strength*(1.-r2))
    }
  }
  function finish(){
    for(let i=0;i<shade.length;i++){
      const k=1-shade[i]
      if(k<1)color.setXYZ(i,color.getX(i)*k,color.getY(i)*k,color.getZ(i)*k)
    }
  }
  return {at,clear,contact,finish}
}

// A low sward on the modern infill at Skenfrith. Reuse the neighbouring
// meadow's atlas, lighting and wind. The light viewer has no such layer.
// Parenting to the fill takes the plants down with it as the moat returns.
export function bankGrass(site,bank,material,modest){
  if(!material||!bank.geometry.attributes.wear)return
  const {at,clear,contact,finish}=bankBed(site,bank)
  const [x,y]=site.entrance.eye,[tx,ty]=site.entrance.look
  const length=Math.hypot(tx-x,ty-y),c=(tx-x)/length,s=(ty-y)/length
  const points=[],colours=[],uv=[],indices=[],colour=new T.Color()
  let seed=7549
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(let j=0;j<220;j++){
    const along=1.6+rand()*(length-2),across=(1.84+rand()*Math.min(9.5,along*.92))*(rand()<.5?-1:1)
    const centreX=x+along*c-across*s,centreY=y+along*s+across*c
    const size=.084+.15*rand()*T.MathUtils.smoothstep(Math.abs(across),.7,3.42),radius=.26+rand()*.96
    const count=Math.ceil((modest?8:15)*radius)
    colour.setHSL(.13+.075*rand(),.28+.16*rand(),.097+.064*rand())
    for(let k=0;k<count;k++){
      const a=rand()*6.283,r=radius*rand()
      const u=centreX+Math.cos(a)*r,v=centreY+Math.sin(a)*r
      const h=at(u,v)
      if(h===undefined||h<-.08||!clear(u,v))continue
      const angle=rand()*6.283,width=.067+.078*rand()
      const dx=Math.cos(angle)*width,dy=Math.sin(angle)*width
      const left=at(u-dx,v-dy),right=at(u+dx,v+dy)
      if(left===undefined||right===undefined||Math.abs(left-right)>.065||Math.abs(left+right-2*h)>.021)continue
      const height=size*(.68+.52*rand()),tile=Math.floor(4*rand()),i=points.length/3
      const gain=.75+.45*rand()
      function point(sign,top){
        const offset=sign+top*(rand()-.5)*.51
        points.push(u+dx*offset,(sign<0?left:right)-.018+height*top,-v-dy*offset)
        const m=gain*(top?2.54:.91)
        colours.push(m*colour.r,m*colour.g,m*colour.b)
        uv.push((tile%2)*.5+(sign<0?.02:.48),(tile>>1)*.5+.012+top*.474)
      }
      point(-1,0);point(1,0);point(1,1);point(-1,1)
      indices.push(i,i+1,i+2,i,i+2,i+3)
      contact(u,v,.17)
    }
  }
  if(!indices.length)return
  finish()
  // Suggest shorter, rubbed turf on the walk through the breach without
  // painting the medieval bridge or its wheel tracks onto the bank.
  const {position:p,color,wear}=bank.geometry.attributes
  for(let i=0;i<p.count;i++){
    if(wear.getX(i)>-.24)continue
    const u=p.getX(i)-x,v=-p.getZ(i)-y,d=u*c+v*s
    const offset=u*s-v*c+.21*Math.sin(d*.93)+.12*Math.cos(d*.41)
    const trampled=T.MathUtils.smoothstep(d,1.45,3.7)*T.MathUtils.smoothstep(-wear.getX(i),.24,.92)*
      (1-T.MathUtils.smoothstep(Math.abs(offset),.21,1.72))*(.78+.22*Math.sin(u-1.62*v))
    color.setXYZ(i,color.getX(i)*(1-.033*trampled),color.getY(i)*(1-.18*trampled),color.getZ(i)*(1-.22*trampled))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.11
  const grass=new T.Mesh(g,material)
  grass.name='Bank grass'
  grass.receiveShadow=true
  bank.add(grass)
}
