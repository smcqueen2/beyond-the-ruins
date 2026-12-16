import {pass} from './hybrid.js'
import * as T from 'three'
// Depth-based obscurance. Use the nearer slope to avoid outlining the silhouette.
// Everything is lit in linear space. Apply the camera response only at the end.
export function finish(renderer,scene,camera){
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),size=new T.Vector2()
 const m=new T.ShaderMaterial({
  uniforms:{technique:pass,image:{value:rt.texture},depth:{value:rt.depthTexture},res:{value:size},projectionInv:{value:camera.projectionMatrixInverse}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  varying vec2 v;
  uniform int technique;
  uniform sampler2D image,depth;
  uniform vec2 res;
  uniform mat4 projectionInv;
  vec3 pointAt(vec2 q){
    vec4 a=projectionInv*vec4(q*2.-1.,texture2D(depth,q).x*2.-1.,1.);
    return a.xyz/a.w;
  }
  float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  float occlusion(vec3 p,float seed){
   vec2 t=1./res;
   vec3 a=pointAt(v+vec2(t.x,0))-p,b=p-pointAt(v-vec2(t.x,0));
   vec3 c=pointAt(v+vec2(0,t.y))-p,d=p-pointAt(v-vec2(0,t.y));
   vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
   float sum=0., angle=seed*6.283;
   vec2 dir=vec2(cos(angle),sin(angle));
   float radius=min(.14*res.y, .92*res.y/(-p.z*projectionInv[1][1]));
   for(int i=0;i<22;i++){
     float u=(float(i)+seed)/22.;
     dir=mat2(-.737,.676,-.676,-.737)*dir;
     vec3 diff=pointAt(v+dir*(1.6+radius*u*u)*t)-p;
     float r=length(diff);
     sum+=max(0.,dot(n,diff)/max(.0001,r)-.075)*(1.-smoothstep(.04,2.6,r));
   }
   return max(.22,1.-sum*.099);
  }
  void main(){
   vec3 p=pointAt(v);
   float seed=rand(gl_FragCoord.xy);
   vec3 rgb=texture2D(image,v).rgb;
   float coverage=clamp((1.-texture2D(image,v).a)*2.,0.,1.);
   if(technique==2){
    gl_FragColor=vec4(mix(vec3(.009,.012,.014),rgb,coverage),1.);
    #include <colorspace_fragment>
    return;
   }
   if(p.z > -140. && (technique==0||coverage<.5))rgb*=mix(occlusion(p,seed),1.,smoothstep(72.,140.,-p.z));
   vec2 xy=(v-.5);
   rgb*=1.06-.61*dot(xy,xy);
   gl_FragColor=vec4(rgb,1.);
   #include <tonemapping_fragment>
   vec3 col=gl_FragColor.rgb;
   col=mix(vec3(dot(col,vec3(.24,.66,.1))),col,.97);
   col+=vec3(.002,.005,.011)*(1.-smoothstep(.0,.2,col.g));
   gl_FragColor.rgb=col;
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(seed-.5)*.013;
  }`
 })
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),m))
 return ()=>{
  renderer.getDrawingBufferSize(size)
  rt.setSize(size.x,size.y)
  renderer.setRenderTarget(rt)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  renderer.render(post,ortho)
 }
}
