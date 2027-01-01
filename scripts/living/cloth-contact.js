const {min,max,sqrt,abs}=Math

// Resolve a control vertex against the two triangles of another part of
// the same cut. Work in metres. The seam and optional cuff have zero
// inverse mass, so either can support a free fold without moving the rig.
export function clothContact(cols,rows,closed,gap,end){
  const stride=3*cols,count=stride*rows
  const low=new Float32Array(count),high=new Float32Array(count)
  const bounds=new Float32Array(rows*6)
  const mobile=i=>i>=stride&&i<end?1:0

  function triangle(p,old,i,a,b,c){
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
    let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
    const area=nx*nx+ny*ny+nz*nz
    if(area<1e-16)return
    const dx=p[i]-p[a],dy=p[i+1]-p[a+1],dz=p[i+2]-p[a+2]
    // Barycentric coordinates of the projection onto the cloth.
    const ab=x*u+y*v+z*w,ap=x*dx+y*dy+z*dz,bp=u*dx+v*dy+w*dz
    const aa=x*x+y*y+z*z,bb=u*u+v*v+w*w
    let B=(bb*ap-ab*bp)/area,C=(aa*bp-ab*ap)/area,A=1-B-C
    const now=nx*dx+ny*dy+nz*dz
    let scale
    if(min(A,B,C)<-1e-5){
      // Outside the face, give a hem or slit a rounded contact edge.
      if(now*now>=gap*gap*area)return
      if(ap<=0&&bp<=0){B=0;C=0}
      else if(ap>=aa&&bp-ab<=ap-aa){B=1;C=0}
      else if(bp>=bb&&ap-ab<=bp-bb){B=0;C=1}
      else if(C<0&&ap>=0&&ap<=aa){B=ap/aa;C=0}
      else if(B<0&&bp>=0&&bp<=bb){B=0;C=bp/bb}
      else{C=max(0,min(1,(aa-ab+bp-ap)/(aa+bb-2*ab)));B=1-C}
      A=1-B-C
      nx=dx-B*x-C*u
      ny=dy-B*y-C*v
      nz=dz-B*z-C*w
      const d2=nx*nx+ny*ny+nz*nz
      if(d2>=gap*gap||d2<1e-16)return
      scale=gap/sqrt(d2)-1
    }else{
      // Preserve which side of the patch the point approached from.
      // Simply pushing to the nearest side would let fast folds tunnel.
      const before=nx*(old[i]-A*old[a]-B*old[b]-C*old[c])
        +ny*(old[i+1]-A*old[a+1]-B*old[b+1]-C*old[c+1])
        +nz*(old[i+2]-A*old[a+2]-B*old[b+2]-C*old[c+2])
      const side=(abs(before)>1e-12?before:now)<0?-1:1
      const depth=gap*sqrt(area)-side*now
      if(depth<=0)return
      scale=side*depth/area
    }
    const wi=mobile(i),wa=mobile(a)*A,wb=mobile(b)*B,wc=mobile(c)*C
    const mass=wi+wa*A+wb*B+wc*C
    if(mass<1e-6)return
    scale/=mass
    for(let k=0;k<3;k++){
      const correction=scale*(k===0?nx:k===1?ny:nz)
      p[i+k]+=wi*correction
      p[a+k]-=wa*correction
      p[b+k]-=wb*correction
      p[c+k]-=wc*correction
    }
  }

  return (p,old)=>{
    // Cull whole rows, then individual vertices against a swept cell.
    // Reuse flat bounds so broad-phase checks never allocate per frame.
    for(let row=0;row<rows;row++){
      const start=row*stride,r=row*6
      for(let axis=0;axis<3;axis++){
        let lo=Infinity,hi=-Infinity
        for(let i=start+axis;i<start+stride;i+=3){
          low[i]=min(p[i],old[i])
          high[i]=max(p[i],old[i])
          lo=min(lo,low[i])
          hi=max(hi,high[i])
        }
        bounds[r+axis]=lo
        bounds[r+axis+3]=hi
      }
    }
    for(let y=0;y<rows-1;y++)for(let x=0;x<(closed?cols:cols-1);x++){
      const a=y*stride+3*x,b=y*stride+3*((x+1)%cols),c=a+stride,d=b+stride
      const x0=min(low[a],low[b],low[c],low[d])-gap
      const x1=max(high[a],high[b],high[c],high[d])+gap
      const y0=min(low[a+1],low[b+1],low[c+1],low[d+1])-gap
      const y1=max(high[a+1],high[b+1],high[c+1],high[d+1])+gap
      const z0=min(low[a+2],low[b+2],low[c+2],low[d+2])-gap
      const z1=max(high[a+2],high[b+2],high[c+2],high[d+2])+gap
      for(let row=0;row<rows;row++){
        const r=row*6
        if(bounds[r+1]>y1||bounds[r+4]<y0||bounds[r]>x1||bounds[r+3]<x0||
          bounds[r+2]>z1||bounds[r+5]<z0)continue
        const near=row>=y-1&&row<=y+2
        for(let col=0,i=row*stride;col<cols;col++,i+=3){
          if(low[i]>x1||high[i]<x0||low[i+2]>z1||high[i+2]<z0||
            low[i+1]>y1||high[i+1]<y0)continue
          // The material one-ring is already held by the structural
          // constraints, including across the wrap in a closed tube.
          const dc=col-x
          if(near&&(dc>=-1&&dc<=2||closed&&(dc<=2-cols||dc>=cols-1)))continue
          triangle(p,old,i,a,b,c)
          triangle(p,old,i,d,c,b)
        }
      }
    }
  }
}
