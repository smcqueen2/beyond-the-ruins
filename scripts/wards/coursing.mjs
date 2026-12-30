import {profile,storeys} from './tower.mjs'

// The construction mesh gives each opening its position along one facet.
// Start the scan at that facet's arc length around the entire tower. Choose
// an integer number of repeats so the last joint meets the first as well.
// Keep the inner and outer runs independent where a window splays.
export function rings(site,scale){
  const edges=[]
  for(const [type,x,y,w,d,h,degrees=0,z=0] of site.towers){
    const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
    const loop=profile(type,w,d),top=z+h
    const lengths=loop.map(([u,v],i)=>{
      const [p,q]=loop[(i+1)%loop.length]
      return Math.hypot(p-u,q-v)
    })
    const total=lengths.reduce((n,l)=>n+l,0)
    // In fabric.js the two plinth steps and the thin ring above the
    // string course are solids. Their U is already the arc length from
    // the first corner, whereas each wall panel starts at its own facet.
    const toe=Math.min(z+1.32,top-.33),plinth=1+Math.min(.18,.64/w)
    for(const [ratio,lo,hi] of [[1],[storeys(w,d,z,top).ratio],
      [plinth,Math.min(z-1,-3),toe-.26],[(1+plinth)/2,toe-.26,toe],[1,top-.154,top]]){
      const solid=hi!==undefined
      const frequency=Math.max(1,Math.round(total*ratio/scale))/(total*ratio)
      let run=0
      for(const [i,[u,v]] of loop.entries()){
        const length=lengths[i]*ratio
        const [p,q]=loop[(i+1)%loop.length]
        const dx=(c*(p-u)-s*(q-v))/lengths[i],dy=(s*(p-u)+c*(q-v))/lengths[i]
        edges.push({x:x+ratio*(c*u-s*v),y:y+ratio*(s*u+c*v),dx,dy,length,
          z:lo??z,top:hi??top,solid,offset:solid?run:0,
          start:(solid?0:run*frequency)+x*.138+y*.071,frequency})
        run+=length
      }
    }
  }
  return edges
}

// Match a whole quad, never a single coincident corner. Only edit display
// UVs. The draw order, positions and baked energy charts remain untouched.
export function coursing(site,g,scale){
  const edges=[],bands=new Map()
  for(const e of rings(site,scale)){
    if(!e.solid){edges.push(e);continue}
    const key=Math.fround(e.top)
    if(!bands.has(key))bands.set(key,[])
    bands.get(key).push(e)
  }
  const {position:p,uv}=g.attributes,index=g.index.array
  const weather=new Float32Array(2*p.count)
  let wrapped=0
  function matches(e,i){
    const x=uv.getX(i)*scale-e.offset
    return x>=-.001&&x<=e.length+.001&&
      Math.abs(e.x+e.dx*x-p.getX(i))<.001&&Math.abs(e.y+e.dy*x+p.getZ(i))<.001&&
      Math.abs(uv.getY(i)*scale-p.getY(i))<.001
  }
  for(let i=0;i<index.length;){
    const first=index[i]
    do{i+=3}while(i<index.length&&index[i]===first)
    const last=index[i-1]
    let top=-Infinity,base=Infinity
    for(let j=first;j<=last;j++){
      top=Math.max(top,p.getY(j))
      base=Math.min(base,p.getY(j))
    }
    // Independently built floors, quoins and thin plinths do not have a
    // parapet overhead. A rain band on every storey would draw a false seam.
    let foot=0,drip=base<.35&&top>4.5,matched
    if(last-first===3&&top>base+.003&&Math.abs(uv.getY(first)*scale-p.getY(first))<.001){
      // Match solid rings first. At the start of the top ring, U and
      // both ends coincide with the main shell directly below it.
      matched=bands.get(top)?.find(e=>base===Math.fround(e.z)&&matches(e,first)&&
        matches(e,first+2)&&matches(e,first+1)&&matches(e,last))
      if(!matched)for(const e of edges){
        if(top>e.top+.001||base<e.z-.001||!matches(e,first)||!matches(e,first+2)||
          !matches(e,first+1)||!matches(e,last))continue
        top=e.top
        foot=e.z
        matched=e
        drip=true
        break
      }
      if(matched){
        for(let j=first;j<=last;j++)uv.setX(j,matched.start+uv.getX(j)*scale*matched.frequency)
        wrapped++
      }
      // Raglan builds its gate a storey at a time from faceted solids.
      // Continue the same course across neighbouring coplanar segments.
      if(!matched&&Math.abs(p.getY(first)-p.getY(first+1))<.001&&
        Math.abs(uv.getY(last)*scale-p.getY(last))<.001){
        const x=p.getX(first),z=p.getZ(first)
        const dx=p.getX(first+1)-x,dz=p.getZ(first+1)-z
        const length=Math.hypot(dx,dz)
        if(length>.01&&Math.abs((uv.getX(first+1)-uv.getX(first))*scale-length)<.001){
          const offset=(dx*x+dz*z)/(length*scale)-uv.getX(first)
          for(let j=first;j<=last;j++)uv.setX(j,uv.getX(j)+offset)
        }
      }
    }
    for(let j=first;j<=last;j++){
      weather[2*j]=drip?top-p.getY(j):10
      weather[2*j+1]=p.getY(j)-foot
    }
  }
  return {weather,wrapped}
}
