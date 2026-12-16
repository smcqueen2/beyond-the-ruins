import {breeze,chimney,gust as movingAir} from './breeze.js'
// Displace only the marked cloth ranges. The rest mesh, including all fixtures,
// stays immutable. Surface normals and real-time shadow casters follow the folds.
export function weather(scene,renderer,water){
 const cloth=[]
 scene.traverse(({geometry:g})=>{
  if(!g?.userData.panels)return
  const pos=g.getAttribute('position')
  cloth.push({g,pos,rest:pos.array.slice(),panels:g.userData.panels})
 })
 function wave(u,t){
  return [.18*u*Math.sin(u*9-t*4.4)+.08*Math.sin(u*14-t*6.1)*Math.min(1,u*6),
          -.2*u+.08*Math.sin(u*9-t*4.4)*Math.min(1,u*5)]
 }
 // Integrate the centre line from the pole. Each segment keeps its rest length.
 function fly(t,gust){
  let x=.035,y=0,z=0
  const line=[[x,y,z]]
  for(let j=1;j<=36;j++){
   const u=j/36,v=(j-1)/36
   const restY=a=>.18*a*Math.sin(a*9)+.08*Math.sin(a*14)
   const restZ=a=>-.2*a+.08*Math.sin(a*9)
   const length=Math.hypot(2.04/36,restY(u)-restY(v),restZ(u)-restZ(v))
   const [side,lift]=wave(u,t)
   const dy=side*gust-y,dz=lift+.085*u*Math.sin(t*1.7-u*4)-z
   const gain=length/Math.hypot(2.04/36,dy,dz)
   x+=gain*2.04/36;y+=gain*dy;z+=gain*dz
   line.push([x,y,z])
  }
  return line
 }
 const smoke=chimney(scene)
 let last=-1
 return seconds=>{
  breeze.clock.value=seconds
  smoke(seconds,water.material.uniforms.sunColor.value.r)
  if(seconds===last)return
  last=seconds
  const gust=movingAir(seconds,-5.61,-3.44)*breeze.strength.value
  const line=fly(seconds,gust)
  const ramp=Math.min(1,seconds/.35)
  const weight=ramp*ramp*(3-2*ramp)
  for(const {g,pos,rest,panels} of cloth){
   pos.array.set(rest)
   if(seconds>0)for(const {spec,start,end} of panels){
    const {frame:f,top,flying}=spec
    const phase=seconds*2.8-.37*f.x-.19*f.y
    for(let i=start;i<end;i++){
     const h=rest[3*i+1],x=rest[3*i]-f.x,y=-rest[3*i+2]-f.y
     const along=x*f.c+y*f.s
     if(flying){
      const j=Math.round((along-.035)*36/2.04),u=j/36
      const [a,b,c]=line[j]
      const down=top-.2*u+.08*Math.sin(u*9)-h
      const angle=.102*u*Math.sin(9*u-seconds*4.4)
      const side=b+down*Math.sin(angle)
      pos.setXYZ(i,f.x+a*f.c-side*f.s,top+c-down*Math.cos(angle),-f.y-a*f.s-side*f.c)
     }else{
      // Rotate each vertical strip and its chevrons together around the bar.
      const fall=Math.max(0,top-h)
      const angle=gust*(.055+.048*Math.sin(phase-along*3.1)+.024*Math.sin(phase*1.8-along*6))
      const sway=fall*.026*Math.sin(phase-.8*along)
      const billow=fall*Math.sin(angle)
      pos.setXYZ(i,rest[3*i]+f.c*sway+f.s*billow,top-fall*Math.cos(angle),rest[3*i+2]-f.s*sway+f.c*billow)
     }
    }
   }
   if(weight<1)for(let j=0;j<rest.length;j++)pos.array[j]=rest[j]+weight*(pos.array[j]-rest[j])
   pos.needsUpdate=true
   g.computeVertexNormals()
   g.computeBoundingSphere()
  }
  water.material.uniforms.time.value=seconds
  renderer.shadowMap.needsUpdate=true
 }
}
