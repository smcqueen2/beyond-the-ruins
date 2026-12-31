import {temporalResolve} from './temporal.js'
import {portraitLight,castShader} from './portrait-light.js'
import {exposure,exposureShader} from './shutter.js'
import {pass,indoor} from './hybrid.js'
import * as T from 'three'
// Depth-based obscurance. Use the nearer slope to avoid outlining the silhouette.
// Everything is lit in linear space. Apply the camera response only at the end.
export function finish(renderer,scene,camera,sun,interior=null){
 const focus={value:0},helm={value:0},sunward={value:new T.Vector3()}
 const close=portraitLight(renderer,scene,sun)
 const shutter=exposure(camera)
 window.addEventListener('pagehide',e=>{if(!e.persisted)close.dispose()})
 const grade={value:1},mist={value:1},shadow={value:null},beam={value:1}
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),size=new T.Vector2()
 const cheap=new URLSearchParams(location.search).get('lighting')!=='full'
 const material=(travel=false,lower=travel&&cheap)=>new T.ShaderMaterial({
  uniforms:{...interior?.uniforms,...shutter.uniforms,...close.uniforms,focus,helm,sunward,grade,mist,shadow,beam,edgeFilter:{value:0},fromView:{value:camera.matrixWorld},toSun:{value:sun.shadow.matrix},technique:pass,image:{value:rt.texture},depth:{value:rt.depthTexture},res:{value:size},projectionInv:{value:camera.projectionMatrixInverse}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  varying vec2 v;
  uniform int technique;
  uniform sampler2D image,depth${travel?',source':''};
  uniform vec2 res;
  uniform mat4 projectionInv,fromView,toSun;
  uniform float grade,mist,beam,edgeFilter,focus,helm;
  uniform vec3 sunward;
  uniform highp sampler2DShadow shadow;
  ${castShader}
  ${interior?interior.shader(lower):''}
  float passage(vec3 p){
   vec3 eye=fromView[3].xyz;
   vec3 gate=vec3(-2.7,10.73,6.95);
   vec3 ray=mat3(fromView)*normalize(p);
   float t=dot(gate-eye,ray);
   float lo=max(t-5.,0.),hi=min(t+5.,length(p));
   if(hi<=lo||distance(eye+ray*t,gate)>5.||distance(eye,gate)>39.)return 0.;
   float sum=0.;
   for(int j=0;j<${lower?8:14};j++){
    vec3 q=eye+ray*mix(lo,hi,(float(j)+.5)/${lower?8:14}.);
    vec3 d=q-gate;
    float r=length(vec3(dot(d.xz,vec2(.602,.799))*.82,d.y*.51,dot(d.xz,vec2(.799,-.602))*.24));
    vec3 uv=(toSun*vec4(q,1.)).xyz;
    sum+=texture(shadow,uv)*(1.-smoothstep(.46,1.51,r));
   }
   return sum*(hi-lo)*${lower?".0019075":".00109"}*(1.-smoothstep(22.,39.,distance(eye,gate)));
  }
  vec3 pointAt(vec2 q){
    vec4 a=projectionInv*vec4(q*2.-1.,texture2D(depth,q).x*2.-1.,1.);
    return a.xyz/a.w;
  }
  // Only filled hollows carry alpha above one in the linear half-float
  // scene. Follow a reflected ray through the existing depth image. A miss,
  // silhouette gap or off-screen ray leaves the material's sky intact.
  vec3 puddle(vec3 rgb,vec3 p,float water){
   vec3 eye=normalize(p),up=vec3(fromView[0].y,fromView[1].y,fromView[2].y);
   float fall=-dot(eye,up);
   if(fall<.04||fall>.88||-p.z>25.)return rgb;
   // Small wind ripples break up the reflected edge at grazing angles.
   // Anchor the phase to the ground so it stays put while walking.
   vec2 xz=(fromView*vec4(p,1.)).xz;
   vec2 ripple=sin(vec2(28.,46.)*xz.x+vec2(53.,-35.)*xz.y+sin(xz.yx*11.));
   up=normalize(up+vec3(.004*ripple.x,0.,.006*ripple.y)*mat3(fromView));
   vec3 dir=reflect(eye,up);
   vec2 scale=.5/vec2(projectionInv[0].x,projectionInv[1].y);
   // The tour lens shifts to leave space for the reading panel. Recover
   // the same optical centre used by pointAt, including a phone crop.
   vec2 centre=.5-scale*projectionInv[3].xy;
   float lo=.055,hi=.138;
   for(int i=0;i<${lower?9:14};i++){
    vec3 q=p+dir*hi;
    vec2 st=centre+scale*q.xy/max(.01,-q.z);
    if(max(abs(st.x-.5),abs(st.y-.5))>.498||q.z>=-.08)break;
    if(pointAt(st).z>q.z){
     for(int j=0;j<4;j++){
      float mid=(lo+hi)*.5;
      q=p+dir*mid;
      st=centre+scale*q.xy/-q.z;
      if(pointAt(st).z>q.z)hi=mid;
      else lo=mid;
     }
     q=p+dir*hi;
     st=centre+scale*q.xy/-q.z;
     float dz=pointAt(st).z-q.z;
     float hit=1.-smoothstep(.095,.38,dz/(1.+hi*.12));
     hit*=1.-smoothstep(.39,.49,max(abs(st.x-.5),abs(st.y-.5)));
     hit*=smoothstep(.045,.18,hi*fall)*(1.-smoothstep(13.,25.,-p.z));
     vec3 object=texture2D(image,st).rgb;
     float f=.026+.88*pow(1.-fall,5.);
     // A soft, silt-coloured return keeps a little of the bed visible.
     vec3 result=.30*rgb+vec3(.018,.012,.008)+min(object,vec3(1.55))*f;
     return mix(rgb,result,hit*water*.86);
    }
    lo=hi;
    hi=hi*${lower?1.93:1.53}+.038;
   }
   return rgb;
  }
  ${exposureShader}
  float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  float occlusion(vec3 p,float seed){
   vec2 t=1./res;
   vec3 a=pointAt(v+vec2(t.x,0))-p,b=p-pointAt(v-vec2(t.x,0));
   vec3 c=pointAt(v+vec2(0,t.y))-p,d=p-pointAt(v-vec2(0,t.y));
   vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
   float sum=0., angle=seed*6.283;
   vec2 dir=vec2(cos(angle),sin(angle));
   float radius=min(.14*res.y, .92*res.y/(-p.z*projectionInv[1][1]));
   for(int i=0;i<${lower?10:22};i++){
     float u=(float(i)+seed)/${lower?10:22}.;
     dir=mat2(-.737,.676,-.676,-.737)*dir;
     // A nearest depth is valid on the ray through its texel centre.
     // Reconstruct it there, including on steep and clipped faces.
     vec2 ray=clamp(gl_FragCoord.xy+floor(dir*(1.6+radius*u*u)+.5),vec2(.5),res-.5);
     vec3 diff=pointAt(ray*t)-p;
     float r=length(diff);
     sum+=max(0.,dot(n,diff)/max(.0001,r)-.075)*(1.-smoothstep(.04,2.6,r));
   }
   return max(.22,1.-sum*${lower?".2178":".099"});
  }
  // Depth-aware background focus for a framed resident. Reject foreground
  // samples so thin swords and fingers cannot bleed into the castle.
  vec3 portrait(vec3 sharp,vec3 p){
   float z=-p.z;
   float farSide=smoothstep(focus+.92,focus+4.1,z);
   float closeSide=1.-smoothstep(.22,.63,z);
   float blur=max(farSide,closeSide*.63);
   if(blur<.005)return sharp;
   vec2 radius=vec2(min(6.2,.0078*res.y))*blur/res;
   vec2 dir=vec2(1.,0.);
   vec3 sum=sharp;
   float total=1.;
   for(int j=0;j<${lower?6:12};j++){
    dir=mat2(-.737,.676,-.676,-.737)*dir;
    vec2 uv=v+dir*radius*sqrt((float(j)+.5)/${lower?6:12}.);
    float depthZ=-pointAt(uv).z;
    float weight=closeSide>.0?1.-smoothstep(.15,.34,abs(depthZ-z)):
     smoothstep(focus+.63,focus+1.45,depthZ);
    sum+=texture2D(image,uv).rgb*weight;
    total+=weight;
   }
   vec3 soft=sum/total;
   // Air is brightest in the direction of the low sun. Limit the
   // warm ground haze to the first few metres above the yard.
   vec3 ray=mat3(fromView)*p;
   float forward=max(dot(normalize(ray),sunward),0.);
   float height=fromView[3].y+ray.y;
   float low=1.-smoothstep(9.,15.,height);
   float shaft=beam*forward*forward*forward;
   float aerial=mist*farSide*(.075+.13*shaft+.046*low)*smoothstep(focus+1.,focus+10.,z);
   vec3 air=mix(vec3(.41,.445,.47),vec3(.68,.53,.38),.64*low);
   return mix(soft,air+vec3(.46,.318,.146)*shaft,aerial);
  }
  void main(){
   vec3 p=pointAt(v);
   float seed=rand(gl_FragCoord.xy);
   vec3 rgb=texture2D(image,v).rgb;
   float mask=texture2D(${travel?'source':'image'},v).a;
   float coverage=clamp((1.-mask)*2.,0.,1.);
   if(technique==2){
    gl_FragColor=vec4(mix(vec3(.009,.012,.014),rgb,coverage),1.);
    #include <colorspace_fragment>
    return;
   }
   if(mask>1.005)rgb=puddle(rgb,p,min(1.,mask-1.));
   // A centred spatial filter for the single-sample GPU path. Only smooth
   // contrasting edges, with limited influence from bright neighbours.
   ${travel?`if(edgeFilter>.5){
    vec2 px=1./res;
    vec3 lr=texture2D(image,v-vec2(px.x,0.)).rgb+texture2D(image,v+vec2(px.x,0.)).rgb;
    vec3 tb=texture2D(image,v-vec2(0.,px.y)).rgb+texture2D(image,v+vec2(0.,px.y)).rgb;
    vec3 avg=(lr+tb)*.25;
    float edge=abs(dot(avg-rgb,vec3(.25,.6,.15)))/(.04+dot(avg+rgb,vec3(.25,.6,.15)));
    rgb=mix(rgb,min(avg,2.*rgb+.095),.43*smoothstep(.045,.29,edge));
   }`:''}
   if(focus>0.&&grade>.5)rgb=portrait(rgb,p);
   if(shutterOpen){
    rgb=sweep(rgb,-p.z,blades[0],blades[1],blades[4],blades[5]);
    rgb=sweep(rgb,-p.z,blades[2],blades[3],blades[6],blades[7]);
   }
   if(castStrength>.0){
    vec3 face=mat3(fromView)*normalize(cross(dFdx(p),dFdy(p)));
    float lit=smoothstep(-.23,.54,dot(face,sunward));
    rgb*=vec3(1.)-vec3(.64,.58,.49)*castByActors(p)*(.14+.86*lit);
   }
   if(p.z > -140.){
    // Small contact shadows anchor props and joints below the lightmap resolution.
    float influence=(technique==0||coverage<.5)?1.:.32*(1.-smoothstep(12.,44.,-p.z));
    if(focus>0.&&grade>.5)influence*=1.-smoothstep(focus+.92,focus+4.1,-p.z);
    if(influence>.001)rgb*=mix(1.,occlusion(p,seed),influence*(1.-smoothstep(72.,140.,-p.z)));
   }
   vec2 xy=(v-.5);
   if(mist>.5&&beam>0.)rgb+=vec3(1.,.87,.63)*beam*passage(p);
   ${interior?'rgb=interior(rgb,p,seed);':''}
   if(grade>.5)rgb*=1.075-.64*dot(xy,xy);
   gl_FragColor=vec4(rgb,1.);
   #include <tonemapping_fragment>
   vec3 col=gl_FragColor.rgb;
   if(grade>.5){
   float y=dot(col,vec3(.22,.69,.09));
   col=mix(vec3(y),col,.945);
   col*=mix(vec3(.97,1.,1.032),vec3(1.046,1.009,.96),smoothstep(.025,.59,y));
   col+=vec3(.002,.004,.007)*(1.-smoothstep(.0,.2,col.g));
   col*=1.+.47*(1.-smoothstep(.008,.136,y));
   }
   // The near plate falls outside the eye's focal range. Catch reflected
   // light on the rolled lip and through the two rows of lower vents.
   if(helm>.5){
    vec2 a=xy*2.;
    float wide=smoothstep(.7,1.5,res.x/res.y);
    float edge=abs(a.y-.035)+.145*a.x*a.x+.042*abs(a.x);
    float gap=.84-.141*wide;
    float lip=exp(-pow(abs(edge-gap-.024)*22.,2.));
    float shade=smoothstep(gap-.128,gap+.14,edge);
    float row=clamp(floor((-a.y-.79)*8.+.5),0.,1.);
    vec2 vent=vec2(fract((abs(a.x)-.09)*6.5+.5+.5*row)-.5,(-a.y-.79)*8.-row);
    float light=exp(-5.2*dot(vent,vent))*smoothstep(.08,.18,abs(a.x))*(1.-smoothstep(.63,.86,abs(a.x)));
    vec3 steel=vec3(.006,.005,.005)+vec3(.045,.034,.023)*lip;
    col=mix(col,steel,shade*(.983-.46*light*wide));
   }
   gl_FragColor.rgb=col;
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(seed-.5)*.013;
  }`
 })
 const m=material()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),m)
 post.add(quad)
 const temporal=temporalResolve(renderer,camera)
 const light=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 // Keep the original shader intact for the gallery, PNGs and full-quality views.
 // Fewer taps during travel, with the same integration range and total weight.
 const reduced=material(true)
 reduced.uniforms={...m.uniforms,source:{value:null}}
 const gate=new T.Vector3(-2.7,10.73,6.95)
 const draw=(live,fast=false,{moving=false,aa=false,resetHistory=false}={})=>{
  const target=fast?light:rt
  const {x,y,z}=camera.position,dx=x-13.7991,dz=z-8.0662
  const u=Math.abs(dx*.895414-dz*.445234),v=Math.abs(dx*.445234+dz*.895414)
  const inset=Math.min(7.08-u,2.88-v,y-9.25,15.14-.74*v-y)
  indoor.value=pass.value===1||pass.value===3?T.MathUtils.smoothstep(inset,0,.84):0
  const exposure=renderer.toneMappingExposure
  renderer.getDrawingBufferSize(size)
  target.setSize(size.x,size.y)
  close.update(camera,focus.value)
  if(aa)temporal.start(size.x,size.y,resetHistory)
  else temporal.reset()
  try{
   m.uniforms.image.value=target.texture
   m.uniforms.depth.value=target.depthTexture
   renderer.setRenderTarget(target)
   if(live)live(target)
   else renderer.render(scene,camera)
   // A null comparison sampler gets Three's always-lit placeholder.
   // Skip shaft integration until the sun has a real depth pass.
   shadow.value=renderer.shadowMap.enabled&&sun.castShadow?sun.shadow.map?.depthTexture??null:null
   beam.value=!shadow.value||live&&camera.position.distanceToSquared(gate)>39*39?0:sun.intensity/4.14
   sunward.value.copy(sun.position).normalize()
   if(aa)m.uniforms.image.value=temporal.resolve(target)
   reduced.uniforms.source.value=target.texture
   reduced.uniforms.edgeFilter.value=fast?1:0
   quad.material=moving&&(cheap||aa)?reduced:m
   renderer.setRenderTarget(null)
   renderer.toneMappingExposure=exposure*(1+1.85*indoor.value)
   renderer.render(post,ortho)
  }finally{renderer.toneMappingExposure=exposure}
 }
 return Object.assign(draw,{focus,helm,grade,mist,expose:shutter.update,status:temporal.status})
}
