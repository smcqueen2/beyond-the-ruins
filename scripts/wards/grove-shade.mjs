// Soften the root shadow where the terrain grid opens out. Treat a
// crown as an elliptical patch, keeping its integral as either axis
// falls below a grid step. A distant tree landing on a vertex must
// not blacken a patch of hillside many times larger than the tree.
export function rootPatch(axis,start,shade,x,y,r){
  const n=axis.length
  const span=a=>{
    const k=Math.min(n-1,Math.max(1,start(a))),d=axis[k]-axis[k-1]
    return Math.max(r,1.43*d)
  }
  const rx=span(x),ry=span(y),area=r*r/(rx*ry)
  const x0=start(x-rx),x1=start(x+rx),y0=start(y-ry),y1=start(y+ry)
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const u=(axis[i]-x)/rx,v=(axis[j]-y)/ry
    const k=Math.max(0,1-u*u-v*v)
    // Several separate crowns can fit in one distant cell. Account
    // for the uncovered fraction, tending to a single peak where
    // individual crowns are resolved by the grid.
    const at=j*n+i,previous=shade[at],patch=159*area*k*k
    const peak=Math.max(previous,patch)
    const combined=previous+patch*(1-previous/159)
    shade[at]=Math.round(peak+(combined-peak)*(1-area))
  }
}

// Soft projected shade beyond the live shadow camera. For each nearby
// terrain vertex, test the ray to the sun against the crown. A bank rising
// towards the trees shortens the footprint. No receiver plane is needed.
export function projectGroves(axis,start,positions,crowns,shade,sun){
  shade.fill(0)
  const length=Math.hypot(sun.x,sun.y,sun.z)
  if(!(sun.y>0))return
  const east=sun.x/length,north=-sun.z/length,up=sun.y/length
  const n=axis.length
  for(let q=0;q<crowns.length;q+=5){
    const x=crowns[q],y=crowns[q+1],top=crowns[q+2],h=crowns[q+3],r=crowns[q+4]
    // Bound the search, allowing ground to fall another crown height.
    const endX=x-2*h*east/up,endY=y-2*h*north/up
    const a=Math.max(1,start(Math.min(x,endX)-r)),b=Math.min(n-1,start(Math.max(x,endX)+r))
    const c=Math.max(1,start(Math.min(y,endY)-r)),d=Math.min(n-1,start(Math.max(y,endY)+r))
    for(let j=c;j<d;j++)for(let i=a;i<b;i++){
      const k=j*n+i,dx=x-axis[i],dy=y-axis[j],dz=top-positions[3*k+1]
      const t=dx*east+dy*north+dz*up
      if(t<=0||dz>2*h)continue
      const f=1-(dx*dx+dy*dy+dz*dz-t*t)/(r*r)
      if(f<=0)continue
      // Fade where a single vertex covers more than a whole tree.
      const cell=Math.max(axis[i+1]-axis[i-1],axis[j+1]-axis[j-1])
      const filter=Math.min(1,2*r/cell)
      shade[k]=Math.max(shade[k],Math.round(238*f*f*(3-2*f)*filter*filter))
    }
  }
}
