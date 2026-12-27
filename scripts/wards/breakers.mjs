// At Tenby the sea stacks rise through the surface independently
// of the headland. For wave distance only, include their rock bases.
function seaFloor(p,n,level,rocks){
  const heights=new Float32Array(p.count)
  for(let i=0;i<p.count;i++)heights[i]=p.getY(i)
  for(const [points,low,high,kind] of rocks||[]){
    if(kind!=='rock'||low>level||high<level||high>=0)continue
    const sides=points.map(([x,y],k)=>{
      const [a,b]=points[(k+1)%points.length],len=Math.hypot(a-x,b-y)
      return [x,y,(a-x)/len,(b-y)/len]
    })
    const X=points.map(q=>q[0]),Y=points.map(q=>q[1])
    const left=Math.min(...X)-4,right=Math.max(...X)+4
    const bottom=Math.min(...Y)-4,top=Math.max(...Y)+4
    for(let j=0;j<n;j++){
      const y=-p.getZ(n*j)
      if(y<bottom||y>top)continue
      for(let i=0;i<n;i++){
        const x=p.getX(i)
        if(x<left||x>right)continue
        let h=10
        for(const [a,b,u,v] of sides)h=Math.min(h,u*(y-b)-v*(x-a))
        heights[n*j+i]=Math.max(heights[n*j+i],level+h+1.35)
      }
    }
  }
  return heights
}

// Approximate distance to the wet edge, in metres on both the regular
// ground grid and the coarse outer collar. Seed wet to dry crossings
// at the interpolated height. March across wet cells in both directions.
export function breakers(p,n,level,rocks){
  const hMap=seaFloor(p,n,level,rocks)
  const distance=new Float32Array(p.count).fill(64)
  const gap=new Float32Array(n)
  for(let i=1;i<n;i++)gap[i]=p.getX(i)-p.getX(i-1)
  const reach=(i,k,span,h)=>{
    const d=hMap[k]-level
    const value=d>=0?span*h/(h+d):distance[k]+span
    if(value<distance[i])distance[i]=value
  }
  for(const dir of [1,-1]){
    const start=dir===1?0:n-1,end=dir===1?n:-1
    for(let j=start;j!==end;j+=dir){
      const dz=gap[dir===1?j:j+1]
      for(let u=start;u!==end;u+=dir){
        const i=n*j+u,h=level-hMap[i]
        if(h<=0){distance[i]=0;continue}
        if(u!==start)reach(i,i-dir,gap[dir===1?u:u+1],h)
        if(j===start)continue
        const above=i-n*dir
        reach(i,above,dz,h)
        if(u)reach(i,above-1,Math.sqrt(gap[u]**2+dz*dz),h)
        if(u<n-1)reach(i,above+1,Math.sqrt(gap[u+1]**2+dz*dz),h)
      }
    }
  }
  return distance
}
