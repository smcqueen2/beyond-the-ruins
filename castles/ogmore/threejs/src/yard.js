import * as T from 'three'
import {axis,plan,Frame,tex} from './model.js'
import {height,surfaceHeight} from './land.js'

// Dress the render meshes after chart assignment. The straight canopy,
// regular firewood and pots remain the indirect-light proxies in castle.js.
/** Shape the household supplies, leaving the surveyed surfaces alone. */
export function dressYard(scene){
 const hall=axis(plan.hall)[0]
 const stall=hall.sub(-5.8,-6.58)
 const cart=new Frame(9.3,9.31,-.89)
 const pile=stall.sub(2.96,.45)
 const stacks=[[cart,7,3,.775],[pile,9,5,-.02]]
 const pots=[]
 for(let j=0;j<19;j++){
  const f=j<10?hall.sub(-7.35+j*.333,-7.57):new Frame(8.55+((j-10)%3)*.68,18.89+Math.floor((j-10)/3)*.66)
  const dx=.053*Math.sin(3.31*j),dn=(j<10?.076:.113)*Math.cos(j*5.4)
  const base=j<10?8.78:height(f.x,f.y)
  const rise=j<10?0:surfaceHeight(f.x+dx,f.y+dn)-base-.012
  pots.push({f,dx,dn,base,rise,r:j<10?.16:.309})
 }
 function offset(f,x,n){
  const dx=x-f.x,dn=n-f.y
  return [dx*f.c+dn*f.s,dn*f.c-dx*f.s]
 }
 for(const mesh of scene.children){
  if(mesh.userData.option!=='yard')continue
  const id=mesh.material.surfaceId
  const geometry=mesh.geometry,{position:p,color:c}=geometry.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),n=-p.getZ(i),z=p.getY(i)
   if((id===9||id===10)&&z>10){
    const [u]=offset(stall,x,n)
    const sag=.132*Math.max(0,1-(u/2)**2)
    p.setY(i,z-sag+.014*Math.sin(u*9))
   }
   if(id===3||id===4){
    for(const [f,count,rows,base] of stacks){
     const [u,v]=offset(f,x,n)
     if(Math.abs(u)>.82||Math.abs(v)>.62)continue
     const y=z-height(f.x,f.y)-base
     let found=false
     for(let row=0;row<rows&&!found;row++){
      const j=Math.round(u/.172+(count-row-1)/2)
      if(j<0||j>=count-row)continue
      const radius=.085+.004*Math.cos(4*j+row)
      const radial=Math.hypot(u-(j-(count-row-1)/2)*.172,y-.081-.148*row)
      const end=Math.abs(v-.06*Math.sin(3*j+row*7))
      if(Math.abs(end-.52-.056*Math.sin(j*1.56+row))>.0001||radial>radius+.0001)continue
      const shift=Math.sign(v)*.066*Math.sin(2.87*j+1.31*row)
      p.setXYZ(i,x-f.s*shift,z,-n-f.c*shift)
      if(id===3){
       const gain=radial<.001?.65:.91+.19*Math.cos(row+4*j)
       c.setXYZ(i,c.getX(i)*gain,c.getY(i)*gain,c.getZ(i)*gain*.91)
      }
      found=true
     }
    }
   }
   if(id===1||id===8||id>22){
    for(const {f,dx,dn,base,rise,r} of pots){
     if(z<base-.001||z>base+2.1*r||Math.hypot(x-f.x,n-f.y)>r)continue
     p.setXYZ(i,x+dx,z+rise,-n-dn)
     break
    }
   }
  }
  geometry.computeVertexNormals()
 }
 // Rails tie the four existing posts together beneath the sagging cloth.
 const wood=new T.MeshStandardMaterial({map:tex['medieval_wood-Diffuse'],color:0x957558,roughness:.91})
 const rails=new T.InstancedMesh(new T.BoxGeometry(),wood,2)
 rails.name='Awning supports'
 rails.userData.option='yard'
 rails.castShadow=rails.receiveShadow=true
 for(const s of [-1,1]){
  const beam=new T.Object3D()
  beam.rotation.set(0,stall.a,0,'YXZ')
  beam.rotateX(Math.atan2(.87,3.29))
  beam.position.copy(stall.pt(2*s,.225,10.79))
  beam.scale.set(.085,.11,3.37)
  beam.updateMatrix()
  rails.setMatrixAt(s===1?1:0,beam.matrix)
 }
 scene.add(rails)
}
