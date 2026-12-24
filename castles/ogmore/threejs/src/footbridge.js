import * as T from 'three'
import {axis,plan,tex} from './model.js'

// Modern visitor access, inferred from French 8414469 and the oblique 4841.
// The landing and sill belong to the same plan as the turning bridge.
/** Build the present-day crossing in one instanced draw, in metres. */
export function footbridge(scene){
 const [frame,span]=axis(plan.bridge)
 const geometry=new T.BoxGeometry()
 const material=new T.MeshStandardMaterial({
  map:tex['medieval_wood-Diffuse'],roughness:.94,color:0xbcb8af
 })
 const mesh=new T.InstancedMesh(geometry,material,256)
 mesh.count=0
 mesh.name='Visitor footbridge'
 mesh.castShadow=mesh.receiveShadow=true
 const start=-span/2,end=5.55
 const level=x=>8.70+(x-start)*.55/(end-start)
 const post=new T.Object3D(),tone=new T.Color()
 function timber(x,y,z,l,w,d,shade,slope=0){
  post.position.copy(frame.pt(x,y,level(x)+z))
  post.rotation.set(0,frame.a,slope,'YXZ')
  post.scale.set(l,d,w)
  post.updateMatrix()
  mesh.setMatrixAt(mesh.count,post.matrix)
  mesh.setColorAt(mesh.count++,tone.setScalar(shade))
 }
 const pitch=(end-start)/80
 for(let i=0;i<80;i++)timber(start+(i+.5)*pitch,0,-.046,pitch-.006,2.17,.092,.96+.13*Math.sin(i*12.17))
 const mid=(start+end)/2,angle=Math.atan2(.55,end-start)
 for(const s of [-1,1]){
  const y=.994*s
  timber(mid,y,-.23,end-start,.178,.29,.47,angle)
  timber(mid,y,1.045,end-start,.18,.094,1.12,angle)
  timber(mid,y,.83,end-start,.07,.074,.79,angle)
  timber(mid,y,.12,end-start,.08,.083,.68,angle)
  for(let i=0;i<=72;i++){
   const x=start+.074+(end-start-.148)*i/72
   if(i%9===0)timber(x,y,.38,.119,.129,1.27,.78)
   else timber(x,y,.47,.052,.053,.73,.78+.12*Math.sin(i))
  }
  const x=-2.4
  timber(x,y,(4.15-level(x))/2,.24,.22,level(x)-4.15,.45)
  for(const dir of [-1,1])timber(x+dir*.79,y,-1.29,2.54,.18,.165,.51,dir*.89+angle)
 }
 mesh.visible=false
 scene.add(mesh)
 return mesh
}
