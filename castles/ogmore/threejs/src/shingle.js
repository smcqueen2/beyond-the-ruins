import {Vector3} from 'three'

// The landing stones in land.js are seven separate wall quads, each
// followed by one tread triangle. Round the light across their shared
// edges, and unwrap the scan continuously from each top down to the foot.
export function shingle(scene,images){
 const batch=scene.children.find(({material:m})=>m?.scaleM===.48&&m.map===images['rock_pitted_mossy-Diffuse']&&!m.bumpMap)
 if(!batch)return
 const {position:p,normal:n,color:c,uv}=batch.geometry.attributes
 const count=7*7
 if(p.count%count)return
 const peak=[],corners=[peak]
 for(let i=0;i<count;i+=7){
  const prev=(i+count-7)%count
  corners.push([i,prev+1],[i+3,i+4,prev+2,prev+5])
  peak.push(i+6)
 }
 const point=new Vector3(),average=new Vector3(),v=new Vector3()
 // Add the embedded feet to the existing terrain contact field.
 // Its transform is calibrated in metres (easting and northing).
 const shadeMap=images.contact.image.getContext('2d')
 shadeMap.save();shadeMap.filter='none'
 batch.material.color.setHex(0x92acc5)
 for(let k=0;k<p.count;k+=count){
  point.fromBufferAttribute(p,k+6)
  const radius=point.distanceTo(v.fromBufferAttribute(p,k))
  if(radius>.038){
   const x=point.x,y=-point.z,r=.082+1.24*radius
   const ink=shadeMap.createRadialGradient(x,y,0,x,y,r)
   ink.addColorStop(0,'rgba(0,0,0,'+Math.min(.69,.115+2.57*radius)+')')
   ink.addColorStop(1,'rgba(0,0,0,0)')
   shadeMap.fillStyle=ink;shadeMap.fillRect(x-r,y-r,2*r,2*r)
  }
  const hue=Math.sin(54*point.x+32*point.z),shade=c.getX(k+6)
  for(const group of corners){
   const at=k+group[0]
   const depth=Math.min(1,Math.max(0,(point.y-p.getY(at))/radius))
   const scale=3.4*(1+.43*depth)
   const u=point.x+(p.getX(at)-point.x)*scale
   const t=point.z+(p.getZ(at)-point.z)*scale
   const light=shade*(1.05-.73*depth)
   average.set(0,0,0)
   for(const j of group)average.add(v.fromBufferAttribute(n,k+j))
   average.normalize()
   for(const j of group){
    const i=k+j
    v.fromBufferAttribute(n,i).lerp(average,.87).normalize()
    n.setXYZ(i,v.x,v.y,v.z)
    uv.setXY(i,u,t)
    c.setXYZ(i,light*(1+.19*hue),light,light*(1-.22*hue))
   }
  }
 }
 shadeMap.restore();images.contact.needsUpdate=true
}
