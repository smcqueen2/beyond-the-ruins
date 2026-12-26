import * as T from 'three'

// Three r180 uses a nearest-filtered RGBA packed depth texture with a
// depth attachment for PCF. Reuse the architecture and seed the moving
// casters with both attachments, preserving depth ordering at the join.
export function liveShadows(renderer,sun,scene,compact){
 const map=renderer.shadowMap,shadow=sun.shadow,gl=renderer.getContext()
 const render=map.render.bind(map)
 const casters=scene.children.filter(o=>o.castShadow&&o.isMesh)
 const moving=o=>o.name==='Household'||o.geometry.userData.panels||o.geometry.hasAttribute('leverage')
 const fixed=casters.filter(o=>!moving(o)),flex=casters.filter(moving)
 const fullSize=shadow.mapSize.x,size=compact?fullSize/2:fullSize
 const reduced=compact?new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}):null
 let full,radius
 let active=false,rebuild=true,source=null,visible,updates=0,ready=false
 map.render=function(lights,world,eye){
  if(!active)return render(lights,world,eye)
  if(!map.needsUpdate||!lights.includes(sun))return
  const original=shadow.map
  if(!original){render(lights,world,eye);return}
  const clear=renderer.clear
  const enabled=flex.filter(o=>o.castShadow)
  try{
   // Restore true visibility when the camera pass is drawing one layer only.
   for(const o of casters)o.visible=visible.has(o)
   if(rebuild){
    for(const o of enabled)o.castShadow=false
    shadow.map=source??new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
    render(lights,world,eye)
    source=shadow.map
    shadow.map=original
    for(const o of enabled)o.castShadow=true
    rebuild=false
   }
   const src=renderer.properties.get(source).__webglFramebuffer
   if(!src){map.needsUpdate=true;render(lights,world,eye);return}
   for(const o of fixed)o.castShadow=false
   renderer.clear=function(...args){
    if(renderer.getRenderTarget()!==original)return clear.apply(renderer,args)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,src)
    gl.blitFramebuffer(0,0,size,size,0,0,size,size,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,renderer.properties.get(original).__webglFramebuffer)
   }
   map.needsUpdate=true
   render(lights,world,eye)
   updates++
   ready=true
  }finally{
   renderer.clear=clear
   shadow.map=original
   for(const o of fixed)o.castShadow=true
   for(const o of enabled)o.castShadow=true
   for(const o of casters)o.visible=layer.has(o)
  }
 }
 const layer=new Set()
 let last=-Infinity
 return {
  register(mesh){
   casters.push(mesh)
   flex.push(mesh)
   return ()=>{
    casters.splice(casters.indexOf(mesh),1)
    flex.splice(flex.indexOf(mesh),1)
    layer.delete(mesh)
   }
  },
  begin(set,invalidate,now){
   active=true;visible=set
   if(compact){
    full=shadow.map;radius=shadow.radius
    shadow.map=reduced;shadow.mapSize.setScalar(size)
    shadow.radius=radius*.6
   }
   if(invalidate)rebuild=true
   map.needsUpdate=!ready||rebuild||now-last>84
   if(map.needsUpdate)last=now
  },
  remember(){layer.clear();for(const o of casters)if(o.visible)layer.add(o)},
  end(){
   if(compact){
    shadow.map=full;shadow.mapSize.setScalar(fullSize)
    shadow.radius=radius
   }
   active=false
  },
  size,
  invalidate(){ready=false;rebuild=true;map.needsUpdate=true},
  get updates(){return updates}
 }
}
