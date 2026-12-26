import * as T from 'three'

// A 108 m sun map cannot resolve the shadow of a visor on a cheek.
// Project only the detailed figures, around the current focus plane.
// This also lets a moving silhouette reach a cached, stationary floor.
export const portraitLayer=3
export function portraitLight(renderer,scene,sun){
 const cam=new T.OrthographicCamera(-3.2,3.2,3.2,-3.2,.1,16.1)
 cam.layers.set(portraitLayer)
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const target=new T.WebGLRenderTarget(512,512,{depthTexture:new T.DepthTexture(512,512,T.UnsignedIntType)})
 const toPortrait={value:new T.Matrix4()},strength={value:0}
 const centre=new T.Vector3()
 const uniforms={toPortrait,castStrength:strength,actorsDepth:{value:null}}
 function update(camera,focus){
  strength.value=0
  if(!focus||!sun.intensity)return
  camera.updateMatrixWorld()
  centre.set(0,0,-focus).applyMatrix4(camera.matrixWorld)
  cam.position.copy(sun.position).setLength(8).add(centre)
  cam.lookAt(centre)
  cam.updateMatrixWorld()
  toPortrait.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const previous=renderer.getRenderTarget(),override=scene.overrideMaterial
  const automatic=renderer.autoClear,shadow=renderer.shadowMap.enabled
  try{
   renderer.autoClear=true
   renderer.shadowMap.enabled=false
   scene.overrideMaterial=depth
   renderer.setRenderTarget(target)
   renderer.render(scene,cam)
   uniforms.actorsDepth.value=target.depthTexture
   strength.value=Math.min(1,sun.intensity/4.14)
  }finally{
   renderer.setRenderTarget(previous)
   scene.overrideMaterial=override
   renderer.shadowMap.enabled=shadow
   renderer.autoClear=automatic
  }
 }
 function dispose(){depth.dispose();target.dispose()}
 return {uniforms,update,dispose}
}

export const castShader=`
 uniform sampler2D actorsDepth;
 uniform mat4 toPortrait;
 uniform float castStrength;
 float shadowAt(vec2 uv,float d){
  float separation=d-texture2D(actorsDepth,uv).x;
  return smoothstep(.00085,.00185,separation);
 }
 float castByActors(vec3 p){
  vec3 q=(toPortrait*fromView*vec4(p,1.)).xyz;
  float edge=max(max(abs(q.x),abs(q.y)),abs(q.z));
  if(edge>=1.)return 0.;
  q=q*.5+.5;
  vec2 a=vec2(.42,.17)/512.;
  vec2 b=vec2(-a.y,a.x);
  float occ=shadowAt(q.xy+a,q.z)+shadowAt(q.xy-a,q.z)
           +shadowAt(q.xy+b,q.z)+shadowAt(q.xy-b,q.z);
  return occ*.25*castStrength*(1.-smoothstep(.82,1.,edge));
 }`
