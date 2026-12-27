// Unroll the inside of a passage from one jamb over the vault and down
// the other. Each prism in fabric.js otherwise projects from its own
// tangent, so two adjacent faces can sample entirely different stones.
export function archCourses(site,g,scale,weather){
  if(!site.gates?.length)return 0
  const {position:p,uv}=g.attributes,index=g.index.array
  const strips=[],byHeight=new Map()
  for(const [x,y,w,d,h,degrees=0,z=0,width=3] of site.gates){
    const r=width/2,base=Math.min(z-1,-4),top=z+h
    const spring=z+Math.min(2.9,h-r-.7),n=24,step=2*r*Math.sin(Math.PI/(2*n))
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const strip=[]
    // Match the winding of Frame.box and Frame.prism. Keep U along
    // the passage, including on the return where both axes reverse.
    function panel([u,lo,v],[b,hi,t],front=-d/2){
      const point=(l,k,height,run)=>[x+c*l-s*k,height,-y-s*l-c*k,
        (c*y-s*x+k)/scale,run/scale]
      const corners=[point(u,front,lo,v),point(u,-front,lo,v),
        point(b,-front,hi,t),point(b,front,hi,t)]
      const face={corners,first:-1},key=Math.fround(lo)
      if(!byHeight.has(key))byHeight.set(key,[])
      byHeight.get(key).push(face)
      strip.push(face)
    }
    panel([-r,base,base],[-r,top,top])
    const arc=j=>[r*Math.cos(j*Math.PI/n),spring+r*Math.sin(j*Math.PI/n),spring+(n-j)*step]
    for(let j=n;j>0;j--)panel(arc(j),arc(j-1))
    const end=2*spring+n*step
    panel([r,base,end-base],[r,top,end-top],d/2)
    strips.push({strip,z})
  }
  // Each face has its own vertices and an indexed fan. Require all four
  // positions and a complete arch before touching any display attributes.
  for(let i=0;i<index.length;){
    const first=index[i]
    do{i+=3}while(i<index.length&&index[i]===first)
    if(index[i-1]!==first+3)continue
    const candidates=byHeight.get(p.getY(first))
    if(!candidates)continue
    for(const face of candidates){
      if(face.corners.every(([x,y,z],j)=>Math.abs(p.getX(first+j)-x)<.001&&
        Math.abs(p.getY(first+j)-y)<.001&&Math.abs(p.getZ(first+j)-z)<.001)){
        face.first=first
        break
      }
    }
  }
  let count=0
  for(const {strip,z} of strips){
    if(strip.some(face=>face.first<0))continue
    for(const {first,corners} of strip)for(let j=0;j<4;j++){
      const i=first+j
      uv.setXY(i,corners[j][3],corners[j][4])
      // No parapet runoff inside. Measure rising damp from this gate's floor.
      weather[2*i]=10
      weather[2*i+1]=p.getY(i)-z
    }
    count++
  }
  return count
}
