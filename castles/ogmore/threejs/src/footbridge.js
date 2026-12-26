import * as T from 'three'
import {axis,plan,tex} from './model.js'

// Modern visitor access, inferred from French 8414469 and the oblique 4841.
// The landing and sill belong to the same plan as the turning bridge.
/** Build the present-day crossing in one instanced draw, in metres. */
export function footbridge(scene){
 const [frame,span]=axis(plan.bridge)
 const geometry=new T.BoxGeometry()
 const material=new T.MeshStandardMaterial({
  map:tex['medieval_wood-Diffuse'],normalMap:tex['medieval_wood-nor_gl'],
  normalScale:new T.Vector2(.53,.53),roughness:.84,color:0xd5d1cb
 })
 // Sample one plank across a timber rather than squeezing the entire
 // board scan onto every baluster. Derive direction and metres from the
 // instance, including the sloping rails and the transverse decking.
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 wear;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 p=position*size;
   float seed=fract(float(gl_InstanceID)*.618034);
   float lengthwise,across;
   if(size.x>max(size.y,size.z)){
    lengthwise=abs(normal.x)>.5?p.z:p.x;
    across=abs(normal.y)>.5?position.z:position.y;
   }else if(size.z>size.y){
    lengthwise=abs(normal.z)>.5?p.x:p.z;
    across=abs(normal.y)>.5?position.x:position.y;
   }else{
    lengthwise=abs(normal.y)>.5?p.z:p.y;
    across=abs(normal.x)>.5?position.z:position.x;
   }
   vMapUv=vec2(.05+.1*floor(seed*10.)+.082*across,seed+lengthwise*.265);
   vNormalMapUv=vMapUv;
   wear=vec2(across,normal.y);
  `)
  s.fragmentShader='varying vec2 wear;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 grain=texture2D(map,vMapUv+vec2(.3,.49)).rgb;
   float fibre=dot(grain,vec3(.21,.7,.09));
   float edge=smoothstep(.40,.5,abs(wear.x));
   float worn=max(wear.y,0.)*smoothstep(.06,.34,fibre+.18*edge);
   float grey=dot(diffuseColor.rgb,vec3(.29,.64,.07));
   diffuseColor.rgb=mix(diffuseColor.rgb,grey*vec3(1.21,1.26,1.28),.24+.48*worn);
   diffuseColor.rgb*=.78+.88*fibre+.096*edge;
  `)
 }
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
