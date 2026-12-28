// A compressed bed at the feet, with long cut straw banked against the
// rails. Shared by all nine stalls. No texture files or per-frame updates.
const mats=new WeakMap()
const {sin,cos,PI,min,max,abs,hypot}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const sat=x=>clamp(x,0,1)
const stems=[0xb79054,0xdabb79,0xb58f48,0xf2d693,0x93733e,0x99834a]

function thatch(T){
  if(mats.has(T))return mats.get(T)
  const n=256,data=new Uint8ClampedArray(n*n*4)
  let seed=31441
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const tones=new Float32Array(n*n)
  for(let i=0;i<tones.length;i++)tones[i]=59+random()*67
  // Wrap each stroke separately. A dark groove precedes the lit side
  // of the next stem and the occasional joint breaks its highlight.
  for(let i=0;i<3800;i++){
    const x=random()*n,y=random()*n
    const a=random()*PI,length=8+random()*36
    const c=cos(a),s=sin(a),bend=(random()-.5)*6
    const light=95+random()*138,joint=random()*.79+.11
    for(let j=0;j<length;j++){
      const t=j/length,b=4*t*(1-t)*bend
      const u=x+j*c-b*s,v=y+j*s+b*c
      for(let k=-1;k<=1;k++){
        const index=(Math.floor(u-k*s)&255)+256*(Math.floor(v+k*c)&255)
        const f=k<0?.39:k>0?.74:1.07
        const q=abs(t-joint)<.036?.69:1
        tones[index]=.26*tones[index]+.74*light*f*q
      }
    }
  }
  for(let i=0;i<n*n;i++){
    const t=tones[i]
    data[4*i]=t*1.07
    data[4*i+1]=t
    data[4*i+2]=t*.86
    data[4*i+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  mats.set(T,map)
  return map
}

export function strawSurface(T,w){
  const map=thatch(T)
  w.linen.name='Pressed straw'
  Object.assign(w.linen.options,{map,roughness:1,bumpMap:w.lite?null:map,bumpScale:.0024,
    emissiveMap:w.indoors?map:null,emissive:w.indoors?0x472f16:0x000000})
}

// Ground contact patches on the moving horse lie 8 mm above the terrain.
// Compress the central bed below them and below the pail. Build up the
// edges, leaving the front ragged to reveal the actual floor.
function litter({linen,stock,rand,lite,ground,indoors}){
  const xCount=lite?11:21,zCount=lite?15:27
  const deep=(x,z)=>{
    const edge=sat((abs(x)-.42)*2.4)+sat((-z-.9)*2.7)
    const water=sat((hypot(x-.79,z-.931)-.251)*5)
    return min(1,edge)*water*sat((1.36-z)*3)
  }
  const height=(x,z)=>ground(x,z)+.004+deep(x,z)*(.031+.008*cos(z*14+x*9)+.008*sin(x*17))
  linen.grid(xCount,zCount,(u,v,j,i)=>{
    const border=j===0||i===0||j===xCount||i===zCount
    const x=(2*u-1)*1.104+rand(-.031,.031)
    const z=1.377-v*2.906+rand(-.042,.042)+(i===0?rand(-.091,.091):0)
    const y=border?ground(x,z)-.017:height(x,z)
    const shade=(.72+.15*sin(x*8+z*4)+.08*cos(19*z)-.14*sat(1.1-abs(x)*2.5))*rand(.83,1.13)
    linen.vertex([x,y,z],indoors?0xdca862:0xb9904f,border?.35:shade,x*1.57,z*1.57)
  })
  for(let i=0;i<(lite?119:389);i++){
    const x=rand(-1.017,1.016),z=rand(-1.384,1.372),a=rand(-PI,PI)
    const r=rand(.048,.153),thick=rand(.0018,.0051)
    const s=sin(a),c=cos(a),lift=rand(.002,.014),tint=stems[i%stems.length]
    const y=height(x,z)
    if(hypot(x-.79,z-.931)<.185)continue
    const steps=lite?1:2
    stock.grid(steps,1,(t,v)=>{
      const u=x+t*r*c-s*thick*(v-.5),w=z+t*r*s+c*thick*(v-.5)
      const h=t===0?y:height(u,w)
      const curve=lift*(1-3*(t-.54)**2)
      stock.vertex([u,h+curve,w],tint,.65+.21*v)
    })
  }
}

// Build the wedge of packed hay down into the rack. Its pressure face
// follows the sloping spindles instead of resting on a hidden sphere.
// The bitten centre at (-.899, .871) stays level with the lower lip.
function crib({linen,stock,rand,lite,indoors}){
  const count=lite?9:17
  const crown=(x,z)=>{
    const u=(x+.885)/.218,v=(z-.874)/.55
    return 1.127-.102*u*u-.072*v**4+.026*sin(z*17+x*7)+.013*sin(z*33-x*24)
  }
  const rows=[[-1.079,.462],[-1.073,.869],[-1.065],[-1.006],[-.94],[-.873],
    [-.807],[-.746],[-.696],[-.691,.975],[-.866,.723],[-1.051,.48]]
  const cross=[]
  // Along +Z and across the top towards +X. The outer faces fall back
  // towards the boards. Pinch the loose ends within the rack's cheeks.
  for(let j=0;j<=count;j++){
    const z=.368+1.035*j/count
    const f=j===0||j===count?.51:1
    const ring=rows.map(([x,y])=>{
      const u=x+rand(-.007,.007)
      return [u,y??(.942+(crown(x,z)-.942)*f+rand(-.012,.012)),z]
    })
    cross.push(ring)
  }
  const row=rows.length
  linen.grid(count,row,(u,v,j,i)=>{
    const p=cross[j][i%row]
    const f=p[1]<.83?.59:1.16
    linen.vertex(p,0xe3b562,f*rand(.81,1.06),u*1.94,v*2.32)
  })
  for(const i of [0,count]){
    const end=cross[i],base=linen.vertex([-.931,.875,end[0][2]],0xaf8346,.8)
    for(let j=0;j<row;j++){
      const a=linen.vertex(end[j],0xd6a559,.91),b=linen.vertex(end[(j+1)%row],0xd6a559,.94)
      linen.indices.push(base,i?b:a,i?a:b)
    }
  }
  // Bunches break the silhouette. Keep the nearest corner clear of the
  // mirrored lead eye in the second indoor stall.
  for(let i=0;i<(lite?89:254);i++){
    const x=rand(-1.048,-.713),z=rand(.423,1.357)
    const a=rand(-PI,PI),length=rand(.057,.177)
    const dx=cos(a)*length,dz=sin(a)*length
    const y=crown(x,z)-.034
    const h=rand(.068,.126)*(.7+.3*sat(abs(z-.871)*5))
    const fall=rand(.044,.112),width=rand(.0033,.0079)
    const tint=stems[i%stems.length]
    const point=(t,v)=>{
      const u=clamp(x+dx*t+width*v,-1.135,-.624)
      const w=clamp(z+dz*t+v*width*.7,indoors?.403:.334,1.468)
      return [u,y+t*(h*2.1-(h+fall)*t),w]
    }
    stock.grid(lite?2:3,1,(t,v)=>{
      stock.vertex(point(t,(v-.5)*(1-.62*t)),tint,.64+.42*t+.08*v)
    })
    if(!lite&&i%11===0){
      const p=point(.76,0),q=point(1,0)
      stock.face(p,[p[0]-.009,p[1]+.006,p[2]],q,[p[0]+.009,p[1]-.006,p[2]],0xdba659)
    }
  }
}

export function bedding(w){
  litter(w)
  crib(w)
}

// A shallow meniscus against the damp stave line, warm near-wall
// reflection and a partial arc of reflected daylight on the ripple.
// Keep all rims and handle anchors on the existing bucket profile.
export function drinkingWater({stock,turn,lite,indoors},x,y,z,r,h,n){
  const water=y+.86*h
  turn(x,y,z,[[-.061,.726*r],[h*.24,.797*r],[h*.971,.994*r],
    [h,.995*r,0xb68752],[h,.88*r,0xc49a62],[h*.982,.88*r,0x876442,.88],
    [h*.883,.854*r,0x6b4829,.67],[h*.84,.848*r,0x3e3426,.83]],0x876442,n)
  const rows=lite?4:7
  const center=stock.vertex([x,water,z],0x546761)
  const start=stock.positions.length/3
  stock.grid(n,rows,(u,v,j,i)=>{
    const a=-u*2*PI,t=.857-(.857-.101)*v
    const rim=i===0,shade=sin(a+.53)
    const tint=rim?0x374134:shade<-.37?0x786647:indoors?0x63746c:0x81948b
    const gain=(.82+.22*shade)*(rim?.84:i===1?.71:1)
    const rise=rim?.005:.0016*sin(t*13+a*2)
    stock.vertex([x+r*t*cos(a),water+rise,z+r*t*sin(a)],tint,gain)
  },true)
  for(let j=0;j<n;j++)stock.indices.push(center,start+n*rows+j,start+n*rows+(j+1)%n)
  const glint=(a,b,rad,width,tint)=>{
    stock.grid(lite?5:10,1,(u,v)=>{
      const angle=a+(b-a)*u,k=rad+width*v*sin(PI*u)+.003*sin(u*9)
      stock.vertex([x+cos(angle)*k,water+.0023,z+sin(angle)*k],tint,v?.92:.61)
    })
  }
  glint(.18,1.38,.158,.006,0xd5d5b5)
  glint(2.13,3.48,.178,.004,0xb0b9a2)
  if(!lite){
    glint(1.31,2.13,.115,.003,0xc6cbae)
    glint(.67,1.61,.133,.0025,0xeee5c4)
  }
  // A blade or two caught on the surface.
  for(const [u,v] of [[-.066,.034],[.114,-.051]]){
    const p=(a,b)=>[x+u+.049*a,water+.0029,z+v+.028*a+.004*b]
    stock.face(p(0,0),p(0,1),p(1,.73),p(1,0),0xd1af6e)
  }
}
