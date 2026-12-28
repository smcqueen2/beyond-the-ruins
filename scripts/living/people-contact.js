// A single transparent draw carries the soft shadow of the body and
// two much tighter footprints. The close and compact clothes use the
// same terrain samples. Coordinates here are in the unscaled costume.
const {sin,cos,min,max,atan}=Math
const yaw=atan(.18)
const fade=t=>t<=0?1:t>=1?0:1-t*t*(3-2*t)

export function contact(T,{size,step,walking,garden,artisan},ground){
  const crouching=garden||artisan
  const height=ground?(x,z)=>ground(x*size,z*size)/size:()=>0
  const g=new T.BufferGeometry(),index=[]
  let count=0
  function patch(nx,nz){
    const start=count
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const a=count++
      if(i&&j)index.push(a-nx-2,a-1,a,a-nx-2,a,a-nx-1)
    }
    return {start,nx,nz}
  }
  const torso=patch(4,4),shoes=[patch(2,4),patch(2,4)]
  const p=new T.BufferAttribute(new Float32Array(count*3),3)
  const ink=new T.BufferAttribute(new Float32Array(count*4),4)
  if(walking){p.setUsage(T.DynamicDrawUsage);ink.setUsage(T.DynamicDrawUsage)}
  g.setAttribute('position',p).setAttribute('shadowShape',ink).setIndex(index)
  g.boundingSphere=new T.Sphere(new T.Vector3(),.87)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`
      attribute vec4 shadowShape;
      varying vec4 stamp;
      void main(){
        stamp=shadowShape;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 stamp;
      void main(){
        float r=dot(stamp.xy,stamp.xy);
        float soft=stamp.z*exp(-2.7*r)*(1.-smoothstep(.57,1.,r));
        float core=stamp.w*(1.-smoothstep(.035,.435,r));
        gl_FragColor=vec4(.004,.0027,.0018,soft+core);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Sole contact'
  mesh.position.y=.005

  // For walkers reuse the two tangent planes sampled by the gait solver.
  // Keep the dark edge at the heel or forefoot during a rolling step.
  function mark(pad,x,z,angle,w,d,soft,core,foot){
    const c=cos(angle),s=sin(angle)
    const {nx,nz,start}=pad
    let k=start
    for(let j=0;j<=nz;j++){
      const b=2*j/nz-1
      const lift=foot?foot.swing+max(0,(foot.rock>0?.116:-.137)*foot.rock-b*d*foot.rock):0
      const edge=core*fade(lift/.055)
      for(let i=0;i<=nx;i++){
        const a=2*i/nx-1
        const X=x+w*a*c+d*b*s,Z=z-w*a*s+d*b*c
        const y=foot?foot.height+(X-foot.ankle.x)*foot.gx+(Z-foot.ankle.z)*foot.gz:height(X,Z)
        p.setXYZ(k,X,y,Z)
        ink.setXYZW(k++,a,b,soft,edge)
      }
    }
    if(!walking)Object.assign(pad,{x,z,c,s,w,d})
  }
  function shoe(sign,foot){
    const gap=foot?.swing||0
    const angle=(foot?.bearing||0)+yaw*sign
    const length=.058-.08*sin(foot?.pitch||0)
    const x=(foot?foot.ankle.x:sign*(crouching?.103:.131))+length*sin(angle)
    const z=(foot?foot.ankle.z:sign*step)+length*cos(angle)
    mark(shoes[sign<0?0:1],x,z,angle,.171+.42*gap,.283+.26*gap,.54/(1+18*gap),.435,foot)
  }
  if(!walking){
    mark(torso,0,.014,0,.596,.483,.287,0)
    shoe(-1);shoe(1)
  }
  function move([a,b]){
    mark(torso,0,.014,0,.596,.483,.287,0,{
      ankle:{x:0,z:0},height:0,rock:0,swing:0,gx:(a.gx+b.gx)/2,gz:(a.gz+b.gz)/2
    })
    shoe(-1,a);shoe(1,b)
    p.needsUpdate=ink.needsUpdate=true
  }

  // Interpolate the same sampled ground under each stationary sole.
  // Blend the change out along the shin, leaving the hands, head and
  // root fixed. Walking boots already move with the two leg chains.
  function under(pad,x,z){
    const {start,nx,nz,c,s,w,d}=pad
    const dx=x-pad.x,dz=z-pad.z
    const u=min(nx,max(0,.5*nx*(1+(dx*c-dz*s)/w)))
    const v=min(nz,max(0,.5*nz*(1+(dz*c+dx*s)/d)))
    const i=min(nx-1,Math.floor(u)),j=min(nz-1,Math.floor(v))
    const k=start+(nx+1)*j+i
    const row=n=>p.getY(n)+(p.getY(n+1)-p.getY(n))*(u-i)
    return row(k)+(row(k+nx+1)-row(k))*(v-j)
  }
  function fit(body){
    const g=body.geometry,{position,skinIndex}=g.attributes
    for(let i=0;i<position.count;i++){
      const y=position.getY(i)
      if(y>.35)continue
      const joint=skinIndex.getX(i)
      if(walking?joint!==12&&joint!==15:crouching?joint<10:joint!==0)continue
      const x=position.getX(i),z=position.getZ(i)
      const terrain=walking?0:under(shoes[Number(x>0)],x,z)*fade((y-.145)/.205)
      const sole=fade(y/.044)
      const toe=max(0,min(1,(z-(walking||crouching?0:Math.sign(x)*step)-.128)/.07))
      position.setY(i,y+terrain-sole*((walking?.0028:.0014)+.005*toe))
    }
    g.computeVertexNormals()
  }
  return {mesh,fit,move}
}
