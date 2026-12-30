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
  for(let i=0;i<3100;i++){
    const x=random()*n,y=random()*n
    // The longest cuts lie in sheaves. Broken ends cross the grain.
    const long=i%3===0
    const lay=1.2*sin(x*4*PI/n)+.72*cos((y-x)*2*PI/n)
    const a=lay+(random()-.5)*(long?.48:PI),length=long?36+random()*44:7+random()*26
    const c=cos(a),s=sin(a),bend=(random()-.5)*(long?11:4)
    const light=89+random()*158,joint=random()*.79+.11
    for(let j=0;j<length;j++){
      const t=j/length,b=4*t*(1-t)*bend
      const u=x+j*c-b*s,v=y+j*s+b*c
      for(let k=-1;k<=1;k++){
        const index=(Math.floor(u-k*s)&255)+256*(Math.floor(v+k*c)&255)
        const f=k<0?.27:k>0?.77:1.12
        const q=abs(t-joint)<.031?.58:.95+.1*sin(PI*t)
        tones[index]=.17*tones[index]+.83*light*f*q
      }
    }
  }
  for(let i=0;i<n*n;i++){
    const x=(i%n)*2*PI/n,y=Math.floor(i/n)*2*PI/n
    const t=tones[i]*(1+.089*sin(3*x-2*y)+.07*cos(6*y+x+sin(5*x)))
    const warmth=.061*sin(2*x+3*y)
    data[4*i]=t*(1.04+warmth)
    data[4*i+1]=t
    data[4*i+2]=t*(.89-warmth)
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
function litter({linen,stock,rand,lite,ground,indoors,phase}){
  const xCount=lite?11:21,zCount=lite?15:27
  const bed=[]
  const pail=(x,z)=>hypot(x-.79,z-.931)
  const bank=(x,z)=>sat(max((abs(x)-.398)*2.32,(-z-.89)*2.66,(z-.86)*1.43))
  linen.grid(xCount,zCount,(u,v,j,i)=>{
    const border=j===0||i===0||j===xCount||i===zCount
    // The bed is forked up against the sides. Leave a hollow on the
    // open side of the gate and round the corners back from the posts.
    const a=2*u-1,b=1-2*v
    const tuck=.115*abs(b)**5+.097*sat(1-abs(b-.23)*4)*sat(a*2)
    const rim=1.076-tuck+.041*sin(17*v+phase)+.029*cos(41*v+6*u)
    const x=a*(1.055+(rim-1.055)*a*a)+rand(-.021,.021)
    const front=.087*sin(13*u+phase)+.042*cos(27*u)
    const z=-.092+b*(1.395-.081*a**4)+sat(b)**3*front+rand(-.028,.028)+(i===0?rand(-.038,.038):0)
    const water=sat((pail(x,z)-.273)*5.5)
    const packed=bank(x,z)*water
    const pile=.078+.028*sin(7*z+4*x+phase)+.018*cos(15*z-7*x)+.011*sin(19*x+14*z)
    const y=ground(x,z)+(border?-.003:.004+packed*pile)
    const damp=sat((pail(x,z)-.179)*4)
    const shade=(.46+.35*packed+.101*sin(x*8+z*4)+.072*cos(19*z+phase))*rand(.83,1.14)
    const p=[x,y,z]
    bed.push(p)
    const tint=damp<.66?0xb28b59:indoors?0xdfb876:0xc29d5c
    linen.vertex(p,tint,border?.21:shade*(.5+.5*damp),1.13*x+.16*z+phase,1.26*z-.12*x)
  })
  // Pick the same triangle as workshop.grid, so a strand starts in the
  // surface even on sloping ground or at a ragged, low-poly margin.
  function press(u,v){
    const x=sat(u)*xCount,z=sat(v)*zCount
    const i=min(xCount-1,Math.floor(x)),j=min(zCount-1,Math.floor(z))
    const a=x-i,b=z-j,k=i+j*(xCount+1)
    const p=bed[k],q=bed[k+1],r=bed[k+xCount+1],s=bed[k+xCount+2]
    return p.map((n,d)=>a+b<=1?n*(1-a-b)+q[d]*a+r[d]*b:
      s[d]*(a+b-1)+q[d]*(1-b)+r[d]*(1-a))
  }
  for(let i=0;i<(lite?119:389);i++){
    // Longer stems spill over the sides. The centre is trampled short.
    const side=i%5<2,lip=i%5===2
    const u=side?(i%3?rand(.89,.995):rand(.005,.11)):rand(.012,.988)
    const v=lip?rand(.01,.116):rand(.02,.98)
    const a=side?(u>.5?0:PI)+rand(-1.19,1.19):lip?rand(.33,2.86):rand(-PI,PI)
    const r=rand(.064,side||lip?.211:.163),thick=rand(.0026,.0072)
    const s=sin(a),c=cos(a),lift=rand(.009,.036),tint=stems[i%stems.length]
    const [x,,z]=press(u,v)
    if(pail(x,z)<.217+r)continue
    const steps=lite?1:2
    stock.grid(steps,1,(t,f)=>{
      const m=u+c*r*t/2.12,n=v-s*r*t/2.79
      const p=press(m,n)
      const w=thick*(f-.5)*(1-.52*t)
      const px=clamp(p[0]+(m-sat(m))*2.12+s*w,-1.205,1.205)
      const pz=clamp(p[2]-(n-sat(n))*2.79-c*w,-1.55,indoors?1.44:1.52)
      const rise=lift*bank(px,pz)*(lite?t*.44:3.8*t*(1-t))
      const h=max(p[1],ground(px,pz))+.003*t+rise
      stock.vertex([px,h,pz],tint,.54+.39*t+.16*f)
    })
  }
}

// Build the wedge of packed hay down into the rack. Its pressure face
// follows the sloping spindles instead of resting on a hidden sphere.
// The bitten centre at (-.899, .871) stays level with the lower lip.
function crib({linen,stock,rand,lite,indoors,phase}){
  const count=lite?9:17
  const crown=(x,z)=>{
    const u=(x+.885)/.218,v=(z-.874)/.55
    // A cropped hollow between the two higher forks of loose hay.
    const bite=sat((hypot((x+.899)/.17,(z-.871)/.209)-.46)*1.83)
    const mound=.026-.13*u*u-.093*v**4+.028*sin(z*15+x*9+phase)+.014*sin(z*34-x*24)
    return 1.134+bite*mound
  }
  const rows=[[-1.079,.462],[-1.073,.869],[-1.065],[-1.006],[-.94],[-.873],
    [-.807],[-.746],[-.696],[-.691,.975],[-.866,.723],[-1.051,.48]]
  const cross=[]
  // Along +Z and across the top towards +X. The outer faces fall back
  // towards the boards. Pinch the loose ends within the rack's cheeks.
  for(let j=0;j<=count;j++){
    const z=.368+1.035*j/count
    const f=j===0||j===count?.51:1
    const bulge=sin(PI*(z-.372)/.129)**2
    const ring=rows.map(([x,y],i)=>{
      // Pressure between the spindles. Keep their lit faces showing.
      const u=x+rand(-.006,.006)+(i===10?.029*bulge-.014:0)
      const ripple=abs(x+.899)<.08&&abs(z-.871)<.101?.006:.016
      return [u,y??(.942+(crown(x,z)-.942)*f+rand(-ripple,ripple)),z]
    })
    cross.push(ring)
  }
  const row=rows.length
  linen.grid(count,row,(u,v,j,i)=>{
    const p=cross[j][i%row]
    const reach=sat((p[1]-.66)*2.34)
    const f=(.43+.68*reach)*(.91+.13*cos(29*p[2]+phase)+.1*sin(22*p[0]+41*p[2]))
    const colour=p[1]<.83?0xb68445:p[1]<1?0xcc9a4f:0xe2bd76
    linen.vertex(p,colour,f*rand(.8,1.14),1.41*u+.13*v,2.18*v+.19*u)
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
    const c=cos(a),s=sin(a)
    const y=crown(x,z)-.028
    const h=rand(.078,.15)*(.62+.38*sat(abs(z-.871)*5))
    const fall=rand(.044,.128),width=rand(.0036,.0086)
    const tint=stems[i%stems.length]
    const trailing=i%5===0
    const slot=.4365+.129*(Math.floor((z-.423)*8/.934))
    const point=(t,v)=>{
      // Loose stems caught on the lip, hanging in the eight openings.
      if(trailing)return [
        -.76+(.134+.0019*s)*sat(2*t),
        .962+.159*sin(PI*t)-t*t*(.06+.7*length),
        slot+.023*s+.006*t*c+width*v]
      const u=clamp(x+length*c*t-s*width*v,-1.135,-.624)
      const w=clamp(z+length*s*t+c*width*v,indoors?.403:.334,1.468)
      return [u,y+t*(h*2.1-(h+fall)*t),w]
    }
    stock.grid(lite?2:3,1,(t,v)=>{
      stock.vertex(point(t,(v-.5)*(1-.62*t)),tint,.51+.56*t+.15*v)
    })
    if(!lite&&!trailing&&i%11===0){
      const p=point(.76,0),q=point(1,0)
      stock.face(p,[p[0]-.009,p[1]+.006,p[2]],q,[p[0]+.009,p[1]-.006,p[2]],0xdba659)
    }
  }
}

export function bedding(w){
  litter(w)
  // A few bent stems have worked past the foot of each indoor rail.
  // Cluster them by the boards and leave a swept lane in the aisle.
  if(w.indoors){
    const side=w.key==='daily-life-6'?-1:1
    for(let i=0;i<(w.lite?43:132);i++){
      const a=i*2.4+w.phase,t=sin(i*67.7+w.phase)
      const x=side*(1.1+.87*(.5+.5*t)**4)
      const z=.37+.77*sin(i*1.71)+.137*cos(a)
      const span=.052+.054*cos(i*.43)**2,s=sin(a),c=cos(a)
      w.stock.grid(w.lite?1:2,1,(u,v)=>{
        const d=(2*u-1)*span,r=(v-.5)*.007+.016*t*u*(1-u)
        const px=x+c*d+s*r,pz=z+s*d-c*r
        const h=w.ground(px,pz)+.004+.026*(1+t)*u*(1-u)
        w.stock.vertex([px,h,pz],stems[i%stems.length],.59+.24*v+.12*t)
      })
    }
  }
  const batches=[w.linen,w.stock]
  const first=batches.map(b=>b.positions.length)
  crib(w)
  // Keep the wedge and the loose ends in their original draws. Record
  // exactly the feed, before the pail and the hanging kit are appended.
  w.feed=batches.map((batch,i)=>({batch,first:first[i],end:batch.positions.length}))
  if(!w.lite){
    const {stock}=w,loose=[]
    for(let i=0;i<17;i++){
      const side=i%2?-1:1,a=2.39*i
      const x=-.88+.053*sin(a),z=.872+side*(.112+.031*cos(7*a))
      const speed=1.79+.69*cos(i*.93)
      // Let the tuft come under tension before releasing the first
      // pieces. The mouth takes .37 s to draw the tuft free.
      const time=.065+.025*i+.042*sin(6*a)
      loose.push({start:stock.positions.length-w.feed[1].first,time,speed,side})
      stock.grid(1,1,(u,v)=>{
        const d=(u-.5)*(.051+.024*cos(i)),b=(v-.5)*.004
        stock.vertex([x+d*cos(a)-b*sin(a),1.024+.014*u,z+d*sin(a)+b*cos(a)],
          stems[i%stems.length],.79+.29*u)
      })
    }
    w.feed[1].loose=loose
    w.feed[1].end=stock.positions.length
  }
}

// The horse's lower lip parts the hay against the back of the rack.
// Both the short stems and their supporting surface move in the same
// field. Use rest positions on every seek, never the previous pose.
export function pressHay(T,rows){
  const parts=rows.map(({batch,first,end,loose})=>{
    const points=batch.mesh.geometry.attributes.position
    points.setUsage(T.DynamicDrawUsage)
    return {points,first,loose,rest:points.array.slice(first,end)}
  })
  let pressed=false
  return (lip,tug)=>{
    const weight=sat((1.28-lip.y)*7)*sat((-.54-lip.x)*6)
    if(!pressed&&!weight)return
    pressed=weight>0
    for(const {points,first,rest,loose} of parts){
      const p=points.array
      for(let i=0;i<rest.length;i+=3){
        const x=rest[i],y=rest[i+1],z=rest[i+2]
        const dx=(x-lip.x)*4.5,dz=(z-lip.z)*3.45
        const push=max(0,1-dx*dx-dz*dz)
        const bend=weight*push*push*sat((y-.965)*6)
        p[first+i]=x-.009*bend
        p[first+i+1]=y-.031*bend
        p[first+i+2]=z+.028*bend*dz
      }
      // Gravity returns the loose ends to the wedge. Start and finish
      // below its surface. No trail buffer or extra transparent draw.
      if(loose&&weight&&tug>.065&&tug<1.04){
        for(const {start,time,speed,side} of loose){
          const t=tug-time
          if(t<=0||t>=speed/4.905)continue
          for(let i=start;i<start+12;i+=3){
            const tilt=((i-start)%6===0?-1:1)*.018*sin(t*16)
            p[first+i]=rest[i]+.14*t
            p[first+i+1]=rest[i+1]+t*(speed-4.905*t)+tilt
            p[first+i+2]=rest[i+2]+side*.33*t
          }
        }
      }
      points.clearUpdateRanges()
      points.addUpdateRange(first,rest.length)
      points.needsUpdate=true
    }
  }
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
