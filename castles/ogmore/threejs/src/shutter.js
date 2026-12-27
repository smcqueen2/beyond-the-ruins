import * as T from 'three'
import {exercise,practiceDuration,practiceTime} from './drill.js'
import {receive} from './partner.js'
import {hinge} from './joints.js'

// Centre the exposure on the requested instant, independent of the last
// frame. Reconstruct both swords from the same arms used for the meshes.
export function exposure(camera){
 const root=new T.Object3D()
 const points=Array.from({length:8},()=>new T.Vector3())
 const uniforms={shutterOpen:{value:false},blades:{value:points}}
 const clip=new T.Matrix4()
 function record(t,i,origin){
  const beat=practiceTime((t+practiceDuration)%practiceDuration)
  const a=exercise(beat,root,hinge).sides
  points[i].copy(a[1].hand).applyMatrix4(root.matrix)
  const tip=points[i+1].copy(a[1].tip).applyMatrix4(root.matrix)
  const boss=a[0].boss.applyMatrix4(root.matrix)
  const b=receive(beat,root,hinge,tip,boss).sides
  points[i+2].copy(b[1].hand).applyMatrix4(root.matrix)
  points[i+3].copy(b[1].tip).applyMatrix4(root.matrix)
  for(let j=i;j<i+4;j++){
   const p=points[j]
   if(origin)p.add(origin)
   p.applyMatrix4(clip)
   const w=p.z<0?-1/p.z:0
   const lens=camera.projectionMatrix.elements
   p.set(.5+.5*(p.x*w*lens[0]-lens[8]),
         .5+.5*(p.y*w*lens[5]-lens[9]),w)
  }
 }
 function update(time,rate,origin){
  uniforms.shutterOpen.value=rate>0
  if(!rate)return
  camera.updateMatrixWorld()
  clip.copy(camera.matrixWorldInverse)
  record(time-rate/120,0,origin)
  record(time+rate/120,4,origin)
 }
 return {uniforms,update}
}

// Projected endpoints and reciprocal depth at the ends of the exposure.
// Reject nearer surfaces and taper the filter around a moving edge only.
export const exposureShader=`
 uniform bool shutterOpen;
 uniform vec3 blades[8];
 vec3 sweep(vec3 pixel,float depthZ,vec3 a,vec3 b,vec3 c,vec3 d){
  if(min(min(a.z,b.z),min(c.z,d.z))<.05||max(max(a.z,b.z),max(c.z,d.z))>7.)return pixel;
  vec3 grip=.5*(a+c),tip=.5*(b+d);
  vec2 line=(tip.xy-grip.xy)*res;
  vec2 rel=(v-grip.xy)*res;
  float f=clamp(dot(line,rel)/max(dot(line,line),1.),0.,1.);
  vec2 along=mix(c.xy-a.xy,d.xy-b.xy,f)*res;
  float size=length(along);
  if(size<1.4)return pixel;
  float w=mix(grip.z,tip.z,f);
  float bladeZ=1./w;
  float halfWidth=res.y*.007*w/projectionInv[1][1];
  float span=min(size,clamp(res.y*.025,7.,23.));
  float range=length(rel-line*f);
  float width=halfWidth+.5*span;
  if(range>width||depthZ<bladeZ-.085)return pixel;
  vec2 stepUV=along*(span/(size*6.))/res;
  vec3 sum=pixel;
  float count=1.,hit=1.-smoothstep(.04,.09,abs(depthZ-bladeZ));
  for(int i=-3;i<=3;i++){
   if(i==0)continue;
   vec2 uv=v+stepUV*float(i);
   float z=-pointAt(uv).z;
   float weight=smoothstep(bladeZ-.09,bladeZ-.025,z);
   hit=max(hit,1.-smoothstep(.035,.078,abs(z-bladeZ)));
   sum+=texture2D(image,uv).rgb*weight;
   count+=weight;
  }
  float blend=hit*smoothstep(1.4,5.,size)*(1.-smoothstep(.59,1.,range/width));
  return mix(pixel,sum/count,.87*blend);
 }`
