import * as T from 'three'
import {distanceMeshes} from './distance.js'
import {liveShadows} from './live-shadows.js'

// The full reference render stays independent of every motion buffer.
export function liveRenderer(renderer,scene,camera,sun,water,pass){
 const distance=distanceMeshes(scene)
 const gl=renderer.getContext()
 const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)
 const modest=/Intel.*HD Graphics [45]\d{3}|SwiftShader|llvmpipe/i.test(gpu)
 const options=new URLSearchParams(location.search)
 const shadows=liveShadows(renderer,sun,scene,modest&&options.get('shadow')!=='full')
 const temporal=document.querySelector('#temporal')
 // History is optional. Both paths keep the projection centred.
 temporal.defaultChecked=temporal.checked=false
 const cache=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 // In moving practice shots, render scenery at a smaller size on modest GPUs.
 // Keep moving figures, dust and sword trails at
 // the full motion resolution. Pausing restores the standard still pass.
 const backdrop=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const upsample=new T.Scene()
 upsample.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{image:{value:backdrop.texture},depth:{value:backdrop.depthTexture}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;
   uniform sampler2D image,depth;
   void main(){
    gl_FragColor=texture2D(image,v);
    // Reconstruct the floor slope for depth-based ambient occlusion.
    ivec2 size=textureSize(depth,0);
    vec2 p=clamp(v*vec2(size)-.5,vec2(0),vec2(size-1));
    ivec2 a=ivec2(p),b=min(a+1,size-1);
    vec2 k=fract(p);
    gl_FragDepth=mix(
     mix(texelFetch(depth,a,0).r,texelFetch(depth,ivec2(b.x,a.y),0).r,k.x),
     mix(texelFetch(depth,ivec2(a.x,b.y),0).r,texelFetch(depth,b,0).r,k.x),k.y);
   }`
 })))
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
 const animated=o=>o===water||o.name==='Hearth smoke'||o.name==='Household'||o.geometry.userData.panels||o.geometry.hasAttribute('leverage')
 const meshes=scene.children.filter(o=>o.isMesh)
 // The still camera reuses the masonry, including antialiased edges.
 // Keep the sky in that first capture, then refresh only the far-plane
 // pixels against the restored depth. A changed cloud position must not
 // invalidate the static scene or paint over a tower.
 const sky=scene.getObjectByName('Sky')
 if(sky)sky.material.depthTest=true
 const dynamic=new Set(meshes.filter(animated)),visible=new Set()
 const mirror=water.onBeforeRender,after=water.onAfterRender
 const target=water.material.uniforms.mirrorSampler.value.renderTarget
 const {width,height}=target
 const fine=meshes.filter(o=>/^(Meadow and rushes|Bank tufts|Grass seed heads|Exposed rootlets|Waterworn shingle) sector$/.test(o.name))
 const oldOrder=water.renderOrder
 let active=false,follow=false,moving=false,invalid=true,lastCamera='',lastMirror=-Infinity
 let query=null,wet=true,count=0,reused=false
 const world=()=>{for(const o of meshes)o.visible=visible.has(o)}
 const matrix=()=>camera.matrixWorld.elements.join(',')+';'+camera.projectionMatrix.elements.join(',')
 // Query water after the opaque surfaces have populated the depth buffer.
 // A new lens or a cut discards any old result. The mirror matrix always
 // follows a changing camera when the water is visible.
 let wasMoving=false,lens='',misses=0,skipped=0,queryCount=0,seenCount=0
 const prev=new T.Vector3(),turn=new T.Quaternion()
 const mirrorAt=new T.Vector3(),mirrorTurn=new T.Quaternion()
 const within=(p,q,d,a)=>p.distanceToSquared(camera.position)<d*d&&q.angleTo(camera.quaternion)<a
 // Preserve pending queries on continuous motion, never between unrelated views.
 function track(rt){
  const next=[rt.width,rt.height,camera.fov,camera.aspect].join('/')
  const cut=invalid||lens!==next||wasMoving!==moving||
    !within(prev,turn,5.5,.31)||(!moving&&matrix()!==lastCamera)
  if(cut){
   wet=true;misses=0;lastMirror=-Infinity
   if(query){gl.deleteQuery(query.id);query=null}
  }
  prev.copy(camera.position);turn.copy(camera.quaternion)
  wasMoving=moving;lens=next
  return cut
 }
 water.onBeforeRender=function(...args){
  if(!active)return mirror.apply(this,args)
  const now=performance.now()
  if(query&&gl.getQueryParameter(query.id,gl.QUERY_RESULT_AVAILABLE)){
   const seen=!!gl.getQueryParameter(query.id,gl.QUERY_RESULT)
   queryCount++;if(seen)seenCount++
   if(seen){misses=0;wet=true}
   else if(!moving||within(query.p,query.q,5,.25)){
    misses++
    wet=moving&&misses<2
   }else{wet=true;misses=0}
   gl.deleteQuery(query.id);query=null
  }
  // Bound the age and distance of even a hidden mirror while turning a corner.
  const guard=moving&&(!within(mirrorAt,mirrorTurn,4.6,.22)||now-lastMirror>850)
  if(!wet&&!guard)skipped++
  if(guard||wet&&(moving||now-lastMirror>420)){
   const hidden=meshes.filter(o=>!o.visible&&visible.has(o))
   for(const o of hidden)o.visible=true
   const lite=moving&&options.get('mirror')!=='full'
   const scale=modest ? .45 : .65
   const pixels=renderer.domElement.width*renderer.domElement.height
   const w=lite?T.MathUtils.clamp(Math.round(Math.sqrt(pixels*16/9)*scale/32)*32,320,960):width
   target.setSize(w,lite?w*9/16:height)
   if(lite){
    for(const o of fine)o.visible=false
    distance.reflection(true)
   }
   try{
    mirror.apply(this,args);count++;lastMirror=now
    mirrorAt.copy(camera.position);mirrorTurn.copy(camera.quaternion)
   }finally{
    if(lite){
     distance.reflection(false)
     for(const o of fine)o.visible=visible.has(o)
    }
    for(const o of hidden)o.visible=false
   }
  }
  if(!query){
   const id=gl.createQuery()
   query={id,open:true,p:camera.position.clone(),q:camera.quaternion.clone()}
   gl.beginQuery(gl.ANY_SAMPLES_PASSED,id)
  }
 }
 water.onAfterRender=function(...args){
  if(query?.open){gl.endQuery(gl.ANY_SAMPLES_PASSED);query.open=false}
  after.apply(this,args)
 }
 function renderLive(rt){
  const changed=matrix()!==lastCamera||cache.width!==rt.width||cache.height!==rt.height
  if(changed||invalid)lastCamera=matrix()
  reused=!moving&&!changed&&!invalid
  if(!moving||follow){
   if(!reused){
    const target=follow?backdrop:cache
    if(follow)target.setSize(Math.max(1,Math.round(rt.width*.625)),Math.max(1,Math.round(rt.height*.625)))
    else target.setSize(rt.width,rt.height)
    renderer.setRenderTarget(target)
    for(const o of dynamic)o.visible=false
    distance.view(camera)
    shadows.remember()
    renderer.render(scene,camera)
    renderer.setRenderTarget(rt)
    world()
   }
   // Restore linear HDR colour and depth, so the water, cloth, smoke and
   // wind-blown vegetation can move both in front of and behind masonry.
   for(const o of meshes)if(o!==sky&&!dynamic.has(o))o.visible=false
   renderer.render(follow?upsample:copyScene,ortho)
   renderer.autoClear=false
  }
  // Cull only the main eye. The shadow and reflection passes need objects
  // behind this camera, so they restore their own visibility above.
  distance.view(camera,!moving||follow)
  shadows.remember()
  renderer.render(scene,camera)
 }
 let wasLive=false
 function draw(inMotion,practice=false){
  camera.updateMatrixWorld()
  moving=inMotion
  follow=modest&&moving&&practice&&pass.focus.value>0&&pass.grade.value>0
  distance(true,camera,renderer.domElement.height)
  visible.clear()
  for(const o of meshes)if(o.visible)visible.add(o)
  active=true;wasLive=true
  water.renderOrder=4
  const clear=renderer.autoClear
  shadows.begin(visible,invalid,performance.now())
  try{
   const resetHistory=track(renderer.domElement)
   const aa=moving&&temporal.checked
   pass(renderLive,modest&&moving,{moving,aa,resetHistory})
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
 /** Include descendants in live, reflected and cached shadow passes without reparenting. */
 function register(root){
  const cleanup=[]
  root.traverse(mesh=>{
   if(!mesh.isMesh)return
   meshes.push(mesh)
   dynamic.add(mesh)
   if(mesh.castShadow)cleanup.push(shadows.register(mesh))
   cleanup.push(()=>{
    meshes.splice(meshes.indexOf(mesh),1)
    dynamic.delete(mesh)
    visible.delete(mesh)
   })
  })
  invalid=true
  return ()=>{
   for(const remove of cleanup.splice(0))remove()
   invalid=true
   shadows.invalidate()
  }
 }
 return {draw,reset,register,modest,gpu,invalidate:()=>{invalid=true},
  status:()=>({...pass.status(),culling:distance.stats,shadowSize:shadows.size,skipped,queryCount,seenCount,mirrorWidth:target.width,mirrorUpdates:count,shadowUpdates:shadows.updates,cached:wasLive&&reused,waterVisible:wet,live:wasLive})}
}
