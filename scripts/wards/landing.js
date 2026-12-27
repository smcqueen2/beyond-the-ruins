import * as T from 'three'

// Sample the same triangles as groundAt on the uniform inner terrain grid.
function terrain({position,normal,wear}){
  const n=Math.sqrt(position.count),mid=(n-1)/2,step=position.getX(mid+1)
  return (x,y)=>{
    const u=mid+x/step,v=mid+y/step,a=Math.floor(u),b=Math.floor(v)
    const du=u-a,dv=v-b,i=a+n*b,j=i+(du>dv?1:n),k=i+n+1
    const sample=(field,axis)=>(1-Math.max(du,dv))*field.getComponent(i,axis)+
      Math.abs(du-dv)*field.getComponent(j,axis)+Math.min(du,dv)*field.getComponent(k,axis)
    return [sample(position,1),sample(wear,0),new T.Vector3(...[0,1,2].map(d=>sample(normal,d)))]
  }
}

// The two crossings at Castell y Bere start on slightly different lines.
// Refine just the path lip, where the ditch starts within one terrain cell.
export function landing(site,land){
  if(site.id!=='castell-y-bere')return
  const [x,y,X,Y,w,z]=site.paths.find(p=>p[7]==='bridge')
  const length=Math.hypot(X-x,Y-y),c=(X-x)/length,s=(Y-y)/length,r=w/2
  const base=terrain(land.geometry.attributes)
  // Distance along the deck, height relative to it, weight of packed earth.
  // Hold under the modern sill and dip below the first fixed historic plank.
  const profile=[[-1.52,0,0],[-.97,.009,1],[-.38,.022,1],[-.11,.019,1],
    [-.02,-.028,1],[.105,-.072,1],[.32,-.32,.72],[.7,0,0]]
  const us=[-r-.7,-r-.42,-r-.18,-r,-.91,-.47,0,.47,.91,r,r+.18,r+.42,r+.7],n=us.length
  const positions=[],wear=[],uv=[],colors=[],index=[],blend=[]
  const {smoothstep,lerp}=T.MathUtils
  for(const [t,dz,a] of profile)for(const u of us){
    const i=positions.length/3,e=x+c*t-s*u,b=y+s*t+c*u
    const [ground,track,normal]=base(e,b)
    const f=a*(1-smoothstep(Math.abs(u),r-.08,r+.68))
    const crown=dz-.028*smoothstep(Math.abs(u),.92,r)
    const h=lerp(ground-.06,z+crown,f)
    const raise=Math.max(smoothstep(h-ground,.018,.285),smoothstep(t,-.87,-.21)*f)
    blend.push([normal,raise])
    positions.push(e,h,-b)
    wear.push(lerp(track,1-smoothstep(Math.abs(u),r-.56,r+.62),raise),0)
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
