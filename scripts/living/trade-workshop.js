// Loose fittings have their own batches. Nothing enters the walls' bake,
// joins the static architecture or perturbs Ogmore's random streams.
export const tau=2*Math.PI, sides=[-1,1]
const {sin,cos}=Math
const fabrics=new WeakMap()
const grains=new WeakMap()

function surface(T,data,n,cache){
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  cache.set(T,map)
  return map
}

// Short slubs and alternating weft. Shared across the whole household.
function weave(T){
  if(fabrics.has(T))return fabrics.get(T)
  const n=128,data=new Uint8ClampedArray(4*n*n)
  for(let i=0;i<n*n;i++){
    const x=i%n,y=i>>7
    const light=205+19*((x+y)%2)+17*sin(13*x)+14*sin(3*y)+13*cos(x*x+y)
    data.fill(light,4*i,4*i+3)
    data[4*i+3]=255
  }
  return surface(T,new Uint8Array(data.buffer),n,fabrics)
}

// Tiling mottles at four scales. Fine pores affect the highlight as well
// as the base colour, and disappear into the mip chain in long views.
function grain(T){
  if(grains.has(T))return grains.get(T)
  const n=256,data=new Uint8ClampedArray(4*n*n),noise=new Float32Array(n*n)
  let seed=9923
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    noise[i]=seed/4294967296-.5
  }
  for(let i=0;i<n*n;i++){
    const x=i%n,y=i>>8
    let tone=206+81*noise[i]
    for(const step of [2,8,32]){
      const u=x%step,v=y%step
      const j=x-u,k=y-v
      const a=j,b=(j+step)%n,c=k*n,d=((k+step)%n)*n
      tone+=((noise[a+c]*(step-u)+noise[b+c]*u)*(step-v)+
        (noise[a+d]*(step-u)+noise[b+d]*u)*v)*54/(step*step)
    }
    data.fill(tone,4*i,4*i+3)
    data[4*i+3]=255
  }
  return surface(T,new Uint8Array(data.buffer),n,grains)
}

// The garden water jug and the potter's stock use the same profile.
export function jug({turn,cord,lite},x,y,z,r,h,tint){
  turn(x,y,z,[[0,r*.62],[h*.08,r*.72],[h*.37,r],[h*.594,r*.937],
    [h*.74,r*.55],[h*.88,r*.48],[h*.93,r*.57],[h,r*.56,0xc08a4d],
    [h,r*.415],[h*.927,r*.415,tint,.37],[h*.85,0,tint,.13]],tint,lite?7:17)
  cord(lite?5:10,t=>[x+r*(.441+.493*t+.615*sin(Math.PI*t)),y+h*(.872-.43*t),z+.007],
    .013,tint)
  if(!lite)for(const t of [.557,.592]){
    cord(19,u=>[x+r*.95*cos(tau*u),y+h*t,z+r*.95*sin(tau*u)],.003,0xc09a66)
  }
}

export function workshop(T,kind,seed,lite,tex){
  const root=new T.Group()
  root.name='Household · '+kind
  let state=2166136261
  for(const c of String(seed))state=Math.imul(c.charCodeAt(0)^state,16777619)
  function rand(a=0,b=1){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return a+(b-a)*state/4294967296
  }
  const phase=rand(0,tau)
  const colours=new Map(),batches=[]
  function batch(name,options={},unlit=false){
    const positions=[],uv=[],colour=[],indices=[]
    const data={name,positions,uv,colour,indices,options,unlit}
    batches.push(data)
    function vertex([x,y,z],tint,gain=1,u=(x+.615*y)*2.21,v=(z+.874*y)*2.21){
      if(!colours.has(tint))colours.set(tint,new T.Color(tint))
      const c=colours.get(tint)
      colour.push(c.r*gain,c.g*gain,c.b*gain)
      uv.push(u,v)
      positions.push(x,y,z)
      return positions.length/3-1
    }
    function quad(a,b,c,d){
      indices.push(a,b,d,b,c,d)
    }
    function face(a,b,c,d,tint,gain=1){
      quad(...[a,b,c,d].map(p=>vertex(p,tint,gain)))
    }
    function grid(width,height,point,loop=false){
      const start=positions.length/3,stride=loop?width:width+1
      for(let i=0;i<=height;i++)for(let j=0;j<stride;j++){
        point(j/width,i/height,j,i)
        if(!i||j===width)continue
        const a=start+(i-1)*stride+j,b=a+1-(j+1===stride?stride:0)
        quad(a,b,b+stride,a+stride)
      }
    }
    return Object.assign(data,{vertex,quad,face,grid})
  }
  const plank=tex?.['medieval_wood-Diffuse']
  const normal=!lite&&tex?.['medieval_wood-nor_gl']
  const oak=batch('Jointed oak',{map:plank||null,normalMap:normal||null,
    normalScale:new T.Vector2(.59,.59),roughness:.89})
  const wet=kind==='fish'||kind==='pottery'
  const stock=batch('Wares',{map:lite?null:grain(T),roughness:wet?.31:.75,
    bumpMap:lite?null:grain(T),bumpScale:wet?.001:kind==='smith'?.004:.002})
  const linen=batch('Cloth',{map:lite?null:weave(T),roughness:.94})
  const glass=batch('Growing frame glass',{transparent:true,opacity:.23,depthWrite:false,
    roughness:.18,forceSinglePass:true})
  const fire=batch('Banked coals',{},true)
  const vec=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  // Length runs in the grain direction. The transverse map coordinate lies
  // inside a single photographed board, following scripts/wards/timber.js.
  function beam(a,b,w,h=w,shade=1,tint){
    const [x,y,z]=a
    vec.set(b[0]-x,b[1]-y,b[2]-z)
    const length=vec.length()
    if(!length)return
    vec.normalize()
    if(Math.abs(vec.y)>.98)up.set(0,0,1)
    else up.set(0,1,0)
    side.crossVectors(up,vec).normalize()
    up.crossVectors(vec,side)
    const mat=tint===undefined?oak:stock
    tint??=plank?0xe7d7ba:0x886143
    const r=lite||w<.04?0:Math.min(.009,w*.09,h*.09)
    const half=w/2,high=h/2
    const shape=r?[
      [-half+r,-high],[half-r,-high],[half,-high+r],[half,high-r],
      [half-r,high],[-half+r,high],[-half,high-r],[-half,-high+r]
    ]:[[-half,-high],[half,-high],[half,high],[-half,high]]
    const point=([u,v],p)=>[p[0]+side.x*u+up.x*v,p[1]+side.y*u+up.y*v,p[2]+side.z*u+up.z*v]
    const u=Math.floor(rand(0,10))*.1+.05,v=rand(.616,.641)
    const amp=Math.min(.035,.25*Math.max(w,h))
    const near=shape.map(q=>point(q,a)),far=shape.map(q=>point(q,b))
    const k=shade*rand(.83,1.1)
    for(let i=0;i<shape.length;i++){
      const j=(i+1)%shape.length,f=k*(r&&i%2?1.19:1)
      const mark=(p,u,v)=>mat.vertex(p,tint,p[1]<.05?.55*f:f,u,v)
      if(mat===stock){
        mat.face(near[i],near[j],far[j],far[i],tint,f)
        continue
      }
      // Reflect long runs inside the unfastened strip. One long UV would
      // stretch the grain or put a row of nails down the edge of a rail.
      const count=lite?1:Math.ceil(length/.374)
      const along=(j,t)=>[0,1,2].map(k=>near[j][k]+t*(far[j][k]-near[j][k]))
      let a=mark(near[i],u-amp,v),b=mark(near[j],u+amp,v)
      for(let k=1;k<=count;k++){
        const end=v+(k%2)*Math.min(.157,.57*length)
        const c=mark(along(j,k/count),u+amp,end),d=mark(along(i,k/count),u-amp,end)
        mat.quad(a,b,c,d)
        a=d
        b=c
      }
    }
    for(const face of [near.reverse(),far]){
      const start=mat.positions.length/3
      for(let i=0;i<shape.length;i++){
        const [x,y]=shape[i]
        mat.vertex(face[i],tint,k*.88,u+.2*x,v+.2*y)
        if(i>1)mat.indices.push(start,start+i-1,start+i)
      }
    }
  }
  // Rounded stock, vine stems, lashings, tool handles.
  function rod(a,b,r,tint,r2=r,n=lite?4:6,mat=stock){
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    if(Math.abs(vec.y)>.96)up.set(0,0,1)
    else up.set(0,1,0)
    side.crossVectors(up,vec).normalize()
    up.crossVectors(vec,side)
    const offset=mat.positions.length/3
    mat.grid(n,1,(u,v)=>{
      const p=v?b:a,rad=v?r2:r,x=rad*cos(u*tau),y=rad*sin(u*tau)
      mat.vertex([p[0]+x*side.x+y*up.x,p[1]+x*side.y+y*up.y,p[2]+x*side.z+y*up.z],tint,v?1:.87)
    },true)
    if(r<.015)return
    for(let j=2;j<n;j++)mat.indices.push(offset,offset+j,offset+j-1,
      offset+n,offset+n+j-1,offset+n+j)
  }
  function cord(n,point,r,tint){
    let a=point(0)
    for(let j=1;j<=n;j++){
      const b=point(j/n)
      rod(a,b,r,tint,r,4)
      a=b
    }
  }
  function hoop(x,y,z,rx,rz,width,tint,n=lite?8:14){
    cord(n,t=>[x+rx*cos(t*tau),y,z+rz*sin(t*tau)],width,tint)
  }
  // A profile row specifies height, radius and optional tint and gain.
  function turn(x,y,z,profile,tint,n=lite?8:14,scaleZ=1){
    stock.grid(n,profile.length-1,(u,v,j,i)=>{
      const [h,r,c=tint,g=1]=profile[i]
      stock.vertex([x+cos(tau*u)*r,y+h,z-sin(tau*u)*r*scaleZ],c,g*(.5+.5*Math.min(1,v*4)))
    },true)
  }
  function oval(x,y,z,rx,ry,rz,tint,n=lite?6:9,gain=1,mat=stock){
    const m=Math.ceil(n/2)
    mat.grid(n,m,(u,v)=>{
      const h=sin(v*Math.PI),k=-cos(v*Math.PI)
      mat.vertex([x+rx*cos(u*tau)*h,y+ry*k,z-rz*sin(u*tau)*h],tint,gain*(.8+.23*k))
    },true)
  }
  function finish(){
    for(const data of batches){
      if(!data.indices.length)continue
      const g=new T.BufferGeometry()
      for(const [key,values,size] of [['position',data.positions,3],['color',data.colour,3],['uv',data.uv,2]]){
        g.setAttribute(key,new T.Float32BufferAttribute(values,size))
      }
      g.setIndex(data.indices)
      g.computeVertexNormals()
      const Material=data.unlit?T.MeshBasicMaterial:T.MeshStandardMaterial
      const m=new Material({side:T.DoubleSide,vertexColors:true,...data.options})
      const mesh=new T.Mesh(g,m)
      mesh.receiveShadow=mesh.castShadow=!lite&&!m.transparent&&!data.unlit
      mesh.name=data.name
      root.add(mesh)
      data.mesh=mesh
      // Only the mesh is needed by the valance and spark updates.
      data.positions.length=data.colour.length=data.uv.length=data.indices.length=0
    }
    return root
  }
  return {kind,lite,oak,stock,linen,glass,fire,rand,phase,beam,rod,cord,hoop,turn,oval,finish,
    dynamic:T.DynamicDrawUsage}
}
