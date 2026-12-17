import * as T from 'three'
import {datum} from './river.js'

// Travel only. Keep a linear HDR colour and linear camera depth in each history pixel.
// A camera cut starts a fresh sequence. The fixed-view cache never contains jitter.
export function temporalResolve(renderer,camera){
 const buffers=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType}))
 const samples=[[.5,1/3],[.25,2/3],[.75,1/9],[.125,4/9],[.625,7/9],[.375,2/9],[.875,5/9],[.0625,8/9]]
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const saved=new T.Matrix4(),vp=new T.Matrix4()
 const u={
  current:{value:null},zMap:{value:null},past:{value:null},valid:{value:false},river:{value:datum},
  toWorld:{value:new T.Matrix4()},previous:{value:new T.Matrix4()},
  texel:{value:new T.Vector2()},clipPlanes:{value:new T.Vector2()}
 }
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   varying vec2 v;
   uniform sampler2D current,zMap,past;
   uniform bool valid;
   uniform float river;
   uniform mat4 toWorld,previous;
   uniform vec2 texel,clipPlanes;
   void main(){
    vec3 c=texture2D(current,v).rgb;
    float d=texture2D(zMap,v).r;
    float z=clipPlanes.x*clipPlanes.y/mix(clipPlanes.y,clipPlanes.x,d);
    gl_FragColor=vec4(c,z);
    if(!valid||d>=1.)return;
    vec4 h=toWorld*vec4(v*2.-1.,2.*d-1.,1.);
    vec3 w=h.xyz/h.w;
    // The reflected image moves differently from its plane.
    if(abs(w.y-river)<.045)return;
    vec4 clip=previous*vec4(w,1.);
    if(clip.w<=0.)return;
    vec2 uv=.5+.5*clip.xy/clip.w;
    if(any(greaterThan(abs(uv-.5),vec2(.5)-texel)))return;
    vec4 old=texture2D(past,uv);
    // Reject disocclusion and large changes in surface shading.
    float weight=.82*(1.-smoothstep(.003,.018,abs(old.a-clip.w)/max(1.,clip.w)));
    if(weight<.005)return;
    vec3 a=texture2D(current,v+vec2(texel.x,0.)).rgb;
    vec3 b=texture2D(current,v-vec2(texel.x,0.)).rgb;
    vec3 e=texture2D(current,v+vec2(0.,texel.y)).rgb;
    vec3 f=texture2D(current,v-vec2(0.,texel.y)).rgb;
    vec3 low=min(c,min(min(a,b),min(e,f)));
    vec3 high=max(c,max(max(a,b),max(e,f)));
    vec3 history=clamp(old.rgb,low,high);
    vec3 delta=abs(history-c)/(.04+max(history,c));
    weight*=1.-.83*smoothstep(.25,.8,max(max(delta.r,delta.g),delta.b));
    gl_FragColor.rgb=mix(c,history,weight);
   }`
 })))
 let sequence=0,last=0
 const reset=()=>{sequence=0;last=0}
 function start(w,h,cut){
  const t=performance.now()
  if(cut||t-last>350||buffers[0].width!==w||buffers[0].height!==h)reset()
  last=t
  for(const rt of buffers)rt.setSize(w,h)
  saved.copy(camera.projectionMatrix)
  const [x,y]=samples[sequence%8]
  camera.projectionMatrix.elements[8]+=(x-.4453125)*2/w
  camera.projectionMatrix.elements[9]+=(y-.5)*2/h
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  u.toWorld.value.copy(vp).invert()
  u.texel.value.set(1/w,1/h)
  u.clipPlanes.value.set(camera.near,camera.far)
 }
 function resolve(rt){
  const dest=buffers[sequence%2]
  u.valid.value=sequence>0
  u.past.value=buffers[(sequence+1)%2].texture
  u.current.value=rt.texture;u.zMap.value=rt.depthTexture
  renderer.setRenderTarget(dest)
  renderer.render(screen,ortho)
  u.previous.value.copy(vp)
  sequence++
  return dest.texture
 }
 function restore(){
  camera.projectionMatrix.copy(saved)
  camera.projectionMatrixInverse.copy(saved).invert()
 }
 return {start,restore,resolve,reset,status:()=>({temporal:sequence>0,historyFrames:sequence})}
}
