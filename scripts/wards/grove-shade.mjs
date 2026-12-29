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
