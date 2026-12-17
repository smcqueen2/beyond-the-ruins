import * as T from 'three'
import {distanceMeshes} from './distance.js'
import {liveShadows} from './live-shadows.js'

// The full reference render stays independent of every motion buffer.
export function liveRenderer(renderer,scene,camera,sun,water,pass){
 const distance=distanceMeshes(scene)
 const shadows=liveShadows(renderer,sun,scene)
 const gl=renderer.getContext()
 const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)
 const modest=/Intel.*HD Graphics [45]\d{3}|SwiftShader|llvmpipe/i.test(gpu)
 const cache=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const copyScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 copyScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{colorMap:{value:cache.texture},depthMap:{value:cache.depthTexture}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D colorMap,depthMap;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      gl_FragColor=texelFetch(colorMap,p,0);
      gl_FragDepth=texelFetch(depthMap,p,0).x;
    }`
 })))
 const animated=o=>o===water||o.name==='Hearth smoke'||o.geometry.userData.panels||o.geometry.hasAttribute('leverage')
 const meshes=scene.children.filter(o=>o.isMesh)
 const dynamic=new Set(meshes.filter(animated)),visible=new Set()
 const mirror=water.onBeforeRender,after=water.onAfterRender
 const target=water.material.uniforms.mirrorSampler.value.renderTarget
 const {width,height}=target
 const fine=meshes.filter(o=>/^(Meadow and rushes|Bank tufts|Grass seed heads|Exposed rootlets) sector$/.test(o.name))
 const oldOrder=water.renderOrder
 let active=false,moving=false,invalid=true,lastCamera='',lastMirror=-Infinity
 let query=null,wet=true,count=0,reused=false
 const world=()=>{for(const o of meshes)o.visible=visible.has(o)}
 const matrix=()=>camera.matrixWorld.elements.join(',')+';'+camera.projectionMatrix.elements.join(',')
 // Query water after the opaque surfaces have populated the depth buffer.
 // A new lens or a cut discards any old result. The mirror matrix always
 // follows a changing camera when the water is visible.
 let epoch=0
 water.onBeforeRender=function(...args){
  if(!active)return mirror.apply(this,args)
  const now=performance.now()
  if(query&&gl.getQueryParameter(query.id,gl.QUERY_RESULT_AVAILABLE)){
   if(query.epoch===epoch)wet=!!gl.getQueryParameter(query.id,gl.QUERY_RESULT)
   gl.deleteQuery(query.id);query=null
  }
  if(wet&&(moving||now-lastMirror>420)){
   const hidden=meshes.filter(o=>!o.visible&&visible.has(o))
   for(const o of hidden)o.visible=true
   // Save the fine blades for the primary view during low-end flight.
   const lite=modest&&moving
   target.setSize(lite?width/2:width,lite?height/2:height)
   if(lite)for(const o of fine)o.visible=false
   try{mirror.apply(this,args);count++;lastMirror=now}
   finally{
    if(lite)for(const o of fine)o.visible=visible.has(o)
    for(const o of hidden)o.visible=false
   }
  }
  if(!query){
   const id=gl.createQuery()
   query={id,epoch,open:true};gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,id)
  }
 }
 water.onAfterRender=function(...args){
  if(query?.open){gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);query.open=false}
  after.apply(this,args)
 }
 function renderLive(rt){
  const changed=matrix()!==lastCamera||cache.width!==rt.width||cache.height!==rt.height
  if(changed||invalid){
   epoch++;wet=true;lastMirror=-Infinity
   lastCamera=matrix()
  }
  reused=!moving&&!changed&&!invalid
  if(!moving){
   if(!reused){
    cache.setSize(rt.width,rt.height)
    renderer.setRenderTarget(cache)
    for(const o of dynamic)o.visible=false
    shadows.remember()
    renderer.render(scene,camera)
    renderer.setRenderTarget(rt)
    world()
   }
   // Restore linear HDR colour and depth, so the water, cloth, smoke and
   // wind-blown vegetation can move both in front of and behind masonry.
   for(const o of meshes)if(!dynamic.has(o))o.visible=false
   renderer.render(copyScene,ortho)
   renderer.autoClear=false
  }
  shadows.remember()
  renderer.render(scene,camera)
 }
 let wasLive=false
 function draw(inMotion){
  camera.updateMatrixWorld()
  moving=inMotion
  distance(true,camera,renderer.domElement.height)
  visible.clear()
  for(const o of meshes)if(o.visible)visible.add(o)
  active=true;wasLive=true
  water.renderOrder=4
  const clear=renderer.autoClear
  shadows.begin(visible,invalid,performance.now())
  try{
   pass(renderLive,modest&&moving)
   if(moving)lastCamera=''
   invalid=false
  }finally{
   renderer.autoClear=clear;world();distance(false,camera,0)
   shadows.end();water.renderOrder=oldOrder;active=false
  }
 }
 function reset(){
  if(wasLive){shadows.invalidate();target.setSize(width,height);wasLive=false}
  invalid=true
 }
 return {draw,reset,modest,gpu,invalidate:()=>{invalid=true},
  status:()=>({mirrorWidth:target.width,mirrorUpdates:count,shadowUpdates:shadows.updates,cached:wasLive&&reused,waterVisible:wet,live:wasLive})}
}
