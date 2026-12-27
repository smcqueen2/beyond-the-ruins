export function wetMargins(site){
  // A moat's surface is above much of the valley beyond its banks. Only
  // exclude low terrain under a water plane, not the whole hillside.
  const [wx,wy,angle,level,width=4000]=site.water||[0,0,0,-Infinity]
  const bearing=angle*Math.PI/180,acrossX=Math.sin(bearing),acrossY=-Math.cos(bearing)
  const [pool,poolLevel]=site.pool||[[],-Infinity]
  return (x,y,z,margin=1)=>{
    if(z<level+margin){
      const d=(x-wx)*acrossX+(y-wy)*acrossY
      if(d>=-49&&d<=width+49)return true
    }
    if(z>poolLevel+margin)return false
    let inside=false
    for(let i=0,j=pool.length-1;i<pool.length;j=i++){
      const [u,v]=pool[i],[a,b]=pool[j]
      if((v>y)!==(b>y)&&x<u+(y-v)*(a-u)/(b-v))inside=!inside
    }
    return inside
  }
}

// A path leaving the study area used to stop in a neat semicircle. Allow
// wear to run out in the pasture. Don't soften the end of a bridge, a gate
// apron, a junction or an interior floor. Distances are in plan metres.
export function openEnd(site,road,x,y){
  if(Math.hypot(x/site.radius[0],y/site.radius[1])<.53)return false
  if(site.gates.some(([u,v,w,d])=>Math.hypot(x-u,y-v)<Math.hypot(w,d)/2+2))return false
  return !site.paths.some(p=>{
    if(p===road)return false
    const [a,b,c,d,w]=p,u=c-a,v=d-b
    const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
    return Math.hypot(a+u*t-x,b+v*t-y)<w*.5+1.5
  })
}
