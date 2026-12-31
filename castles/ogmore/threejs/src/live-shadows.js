// Let Three allocate every PCF target, including the compact live map.
// Each has a comparison depth texture. Seed moving casters with the
// architecture's depth so they can pass both in front of and behind it.
export function liveShadows(renderer,sun,scene,compact){
 const map=renderer.shadowMap,shadow=sun.shadow
 const render=map.render.bind(map)
 const casters=scene.children.filter(o=>o.castShadow&&o.isMesh)
 const moving=o=>o.name==='Household'||o.geometry.userData.panels||o.geometry.hasAttribute('leverage')
 const fixed=casters.filter(o=>!moving(o)),flex=casters.filter(moving)
 const fullSize=shadow.mapSize.x,size=compact?fullSize/2:fullSize
 let reduced=null,full,radius
 let active=false,rebuild=true,source=null,visible,updates=0,ready=false
 map.render=function(lights,world,eye){
  if(!active)return render(lights,world,eye)
  if(!map.enabled||!map.needsUpdate||!lights.includes(sun))return
  const clear=renderer.clear
  const enabled=flex.filter(o=>o.castShadow)
  try{
   // Restore true visibility when the camera pass is drawing one layer only.
   for(const o of casters)o.visible=visible.has(o)
   if(rebuild){
    const original=shadow.map
    try{
     for(const o of enabled)o.castShadow=false
     shadow.map=source
     render(lights,world,eye)
     source=shadow.map
    }finally{shadow.map=original}
    for(const o of enabled)o.castShadow=true
    rebuild=false
   }
   for(const o of fixed)o.castShadow=false
   renderer.clear=function(...args){
    if(renderer.getRenderTarget()!==shadow.map)return clear.apply(renderer,args)
    renderer.copyTextureToTexture(source.depthTexture,shadow.map.depthTexture)
    // The depth blit unbinds both framebuffers. Resume the same pass.
    renderer.setRenderTarget(shadow.map)
   }
   map.needsUpdate=true
   render(lights,world,eye)
   updates++
   ready=true
  }finally{
   renderer.clear=clear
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
    reduced=shadow.map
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
