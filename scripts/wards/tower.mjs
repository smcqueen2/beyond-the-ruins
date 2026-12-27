// One facet of a hollow tower. Both shells use the same edge fractions.
// A reveal splays towards the chamber, including on curved and angled faces.
// Never run an uncut backing wall, string course or floor through a light.
export function towerFace(a,b,insideA,insideB,base,top,lights,emit,door){
  const length=Math.hypot(a[0]-b[0],a[1]-b[1])
  const back=Math.hypot(insideA[0]-insideB[0],insideA[1]-insideB[1])
  function at(edge,start,end){
    return (x,z)=>[start[0]+(end[0]-start[0])*x/edge,start[1]+(end[1]-start[1])*x/edge,z]
  }
  const outer=at(length,a,b),inner=at(back,insideA,insideB)
  // A square-headed doorway can pass between two lights within a row.
  // Clip both wall skins against the opening before adding its returns.
  function face(pt,x,y,lo,hi){
    if(!door)return panel(pt,x,y,lo,hi)
    const mid=(pt===outer?length:back)/2
    const [low,high,r,innerR]=door,half=pt===outer?r:innerR
    if(hi<=low||lo>=high||y<=mid-half||x>=mid+half)return panel(pt,x,y,lo,hi)
    panel(pt,x,y,lo,low)
    panel(pt,x,y,high,hi)
    panel(pt,x,mid-half,Math.max(lo,low),Math.min(hi,high))
    panel(pt,mid+half,y,Math.max(lo,low),Math.min(hi,high))
  }
  function panel(pt,x,y,lo,hi){
    if(hi-lo<.00001||y-x<.00001)return
    const pts=[pt(x,lo),pt(y,lo),pt(y,hi),pt(x,hi)]
    const uv=[[x,lo],[y,lo],[y,hi],[x,hi]]
    if(pt===inner){pts.reverse();uv.reverse()}
    emit(pts,pt===inner?.73:1,uv)
  }
  if(door){
    const [low,high,r,innerR]=door
    if(!(low>base&&high>low&&high<top&&r>0&&innerR>0&&2*r<length&&2*innerR<back))
      throw Error('Door outside tower wall')
    const jamb=(s,z)=>outer(length/2+s*r,z)
    const throat=(s,z)=>inner(back/2+s*innerR,z)
    for(const s of [-1,1]){
      const points=[jamb(s,low),throat(s,low),throat(s,high),jamb(s,high)]
      emit(s>0?points.reverse():points,.82)
    }
    for(const z of [low,high]){
      const slab=[jamb(-1,z),jamb(1,z),throat(1,z),throat(-1,z)]
      emit(z===low?slab:slab.reverse(),z===low?.9:.62)
    }
  }
  let end=base
  for(const {z,h,n,r} of lights){
    const low=z-h/2,high=z+h/2
    if(low<end||high>top)throw Error('Overlapping tower lights')
    face(outer,0,length,end,low)
    face(inner,0,back,end,low)
    for(let j=0;j<n;j++){
      const u=(j+.5)*length/n,v=(j+.5)*back/n
      const wide=Math.min(r+.37,back*.455/n)
      if(door&&low<door[1]&&high>door[0]&&
        (Math.abs(u-length/2)<door[2]+r||Math.abs(v-back/2)<door[3]+wide))
        throw Error('Tower light enters doorway')
      face(outer,j*length/n,u-r,low,high)
      face(inner,j*back/n,v-wide,low,high)
      face(outer,u+r,(j+1)*length/n,low,high)
      face(inner,v+wide,(j+1)*back/n,low,high)
      for(const s of [-1,1]){
        const x=u+s*r,y=v+s*wide
        const jamb=[outer(x,low),inner(y,low),inner(y,high),outer(x,high)]
        emit(s>0?jamb.reverse():jamb,.84)
      }
      for(const level of [low,high]){
        const slab=[outer(u-r,level),outer(u+r,level),inner(v+wide,level),inner(v-wide,level)]
        emit(level===low?slab:slab.reverse(),level===low?.92:.64)
      }
    }
    end=high
  }
  face(outer,0,length,end,top)
  face(inner,0,back,end,top)
}

export function storeys(w,d,z,top){
  const levels=[]
  for(let h=top-2;h>z+2;h-=3.78)levels.unshift(h)
  return {ratio:1-Math.min(.4,2.65/Math.min(w,d)),levels}
}

export function lightsFor(i,l,w,top,levels){
  if(l<=1.82&&i%Math.max(3,Math.round(3.8/l))!==1)return []
  const n=Math.max(1,Math.floor(l/3.4))
  return levels.map(z=>{
    const home=z===top-2&&l>.72&&w>5
    return {z,h:home?1.21:.89,n,r:home?.25:Math.min(.08,l*.35),home}
  })
}

export function profile(shape,w,d){
  const r=w/2,b=d/2,pi=Math.PI
  let p=[]
  const arc=(n,angle,delta,rx,ry,dy=0)=>{
    for(let i=0;i<n;i++)p.push([rx*Math.cos(angle+delta*i/n),dy+ry*Math.sin(angle+delta*i/n)])
  }
  if(shape==='square')p=[[-r,-b],[r,-b],[r,b],[-r,b]]
  else if(shape==='D'){
    const m=Math.min(r,b)
    arc(16,pi,pi,r,m,-b+m)
    p.push([r,-b+m],[r,b],[-r,b])
  }else if(shape==='apse'){
    arc(14,pi,pi,r,b*.57,-b*.43)
    p.push([r,-b*.43])
    arc(14,0,pi,r,b*.57,b*.43)
    p.push([-r,b*.43])
  }else arc(shape==='polygon'?8:32,pi/8,2*pi,r,b)
  return p
}
