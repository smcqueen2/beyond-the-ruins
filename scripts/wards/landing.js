import * as T from 'three'

// Sample the same triangles as groundAt on the uniform inner terrain grid.
function terrain({position,normal,wear}){
  const n=Math.sqrt(position.count),mid=(n-1)/2,step=position.getX(mid+1)
  return (x,y)=>{
    const u=mid+x/step,v=mid+y/step,a=Math.floor(u),b=Math.floor(v)
    const du=u-a,dv=v-b,i=a+n*b,j=i+(du>dv?1:n),k=i+n+1
    const sample=(field,axis)=>(1-Math.max(du,dv))*field.getComponent(i,axis)+
      Math.abs(du-dv)*field.getComponent(j,axis)+Math.min(du,dv)*field.getComponent(k,axis)
    return [sample(position,1),sample(wear,0),new T.Vector3(...[0,1,2].map(d=>sample(normal,d))),sample(wear,1)]
  }
}

// On at least one grid the approach drops below the underside of the
// outermost board. Refine just that lip. Leave the separate crossings
// in the ward, basement paths and the lower sea gates alone.
const lips=new Set(['castell-y-bere','pennard','kenfig','kidwelly','laugharne',
  'white-castle','grosmont','skenfrith','cilgerran','dolforwyn','montgomery',
  'harlech','dolwyddelan','flint'])

function roadEnd(site){
  const [east,north,eye]=site.entrance.eye
  let end,distance=Infinity
  for(const [a,b,c,d,w,h=0,k=0,kind,leaf=0] of site.paths){
    if(kind!=='bridge')continue
    for(const [x,y,u,v,z,hinge] of [[a,b,c,d,h,leaf],[c,d,a,b,k,-leaf]]){
      // Never build a lip around a hinge or a free-standing pier.
      if(hinge>0||!site.paths.some(([p,q,r,s,,m=0,n=0,type='road'])=>type==='road'&&
        Math.min(Math.hypot(x-p,y-q,z-m),Math.hypot(x-r,y-s,z-n))<.01))continue
      const reach=Math.hypot(x-east,y-north,z-eye)
      if(reach<distance){end=[x,y,u,v,w,z];distance=reach}
    }
  }
  return end
}

export function landing(site,land){
  if(!lips.has(site.id)||!site.entrance)return
  const end=roadEnd(site)
  if(!end)return
  const [x,y,X,Y,w,z]=end
  const length=Math.hypot(X-x,Y-y),c=(X-x)/length,s=(Y-y)/length,r=w/2
  const base=terrain(land.geometry.attributes)
  // Distance along the deck, height relative to it, weight of packed earth.
  // Hold under the modern sill and dip below the first fixed historic plank.
  // At Harlech the modern board starts higher and further up the path.
  // At Kenfig the coarser dune cells start falling away well before the
  // ditch edge. Blend back to the unmodified grade behind that break.
  const harlech=site.id==='harlech',dune=site.id==='kenfig',bere=site.id==='castell-y-bere'
  const profile=[[dune?-2.8:-1.52,0,0],[dune?-1.7:-.97,.009,1],
    ...(harlech?[[-.53,.071,1],[-.25,.12,1],[-.16,.114,1]]:
        bere?[[-.38,.022,1],[-.11,.019,1]]:[[-.46,.042,1],[-.23,.039,1],[-.11,.019,1]]),
    [-.02,-.028,1],[.105,-.072,1],[.32,-.32,.72],[.7,0,0]]
  const half=[.47,.91,...(bere?[]:[r-.18]),r,r+.18,r+.42,r+.7]
  const us=[...half.map(u=>-u).reverse(),0,...half],n=us.length
  const positions=[],wear=[],uv=[],colors=[],index=[],blend=[]
  const {smoothstep,lerp}=T.MathUtils
  for(const [t,dz,a] of profile)for(const u of us){
    const i=positions.length/3,e=x+c*t-s*u,b=y+s*t+c*u
    const [ground,track,normal,margin]=base(e,b)
    const f=a*(1-smoothstep(Math.abs(u),bere?r-.08:r,r+.68))
    const crown=dz-(bere?.028*smoothstep(Math.abs(u),.92,r):.016*smoothstep(Math.abs(u),r-.24,r))
    const h=lerp(ground-.06,z+crown,f)
    const raise=Math.max(smoothstep(h-ground,.018,.285),smoothstep(t,-.87,-.21)*f)
    blend.push([normal,raise])
    positions.push(e,h,-b)
    wear.push(lerp(track,1-smoothstep(Math.abs(u),r-.56,r+.62),raise),margin)
    uv.push(e/4,b/4)
    const k=255-76*smoothstep(t,-.19,.12)*f
    colors.push(k,k,k)
    if(i>=n&&i%n)index.push(i-n-1,i-1,i,i-n-1,i,i-n)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('wear',new T.Float32BufferAttribute(wear,2))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
  g.computeVertexNormals()
  const {normal}=g.attributes,temp=new T.Vector3()
  blend.forEach(([source,weight],i)=>{
    source.lerp(temp.fromBufferAttribute(normal,i),weight).normalize().toArray(normal.array,3*i)
  })
  const bank=new T.Mesh(g,land.material)
  bank.receiveShadow=true
  land.add(bank)
  return bank
}
