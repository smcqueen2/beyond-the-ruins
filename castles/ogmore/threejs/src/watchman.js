import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {axis,plan} from './model.js'

// The boot centres share plank 17. The shaft is on plank 16.
// Rotate about the neck, never about either planted foot.
const [bridge,length]=axis(plan.bridge)
const board=j=>9.243+Math.min(0,(j-38)*length/77+3)*.113
export const station=bridge.pt(-21*length/77,-.68,board(17))
export const heading=bridge.a-Math.atan2(.13,.05)
export const butt=board(16)-board(17)
export const glance=(t,angle)=>.15*Math.sin(.54*t)+.85*angle
export const breath=t=>.007*Math.sin(t*1.77)

function dispose(group){
 const resources=new Set()
 group.traverse(o=>{
  if(!o.isMesh)return
  resources.add(o.geometry)
  if(o.skeleton)resources.add(o.skeleton)
  for(const m of [o.material].flat()){
   resources.add(m)
   for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
  }
 })
 for(const resource of resources)resource.dispose()
}

/** A single optional actor. The instance batches own the spear at both levels. */
export function watchman(scene,live,layer,refresh){
 const policy=new URLSearchParams(location.search).get('guard')
 const allowed=policy==='full'||(policy!=='lite'&&location.protocol!=='file:')
 // Let the existing meter qualify a smaller GPU once. Never oscillate on
 // individual slow frames or start a timer while the visitor is paused.
 let capable=policy==='full'||!live.modest
 const state=document.body.dataset
 let group,unregister,loading=false,closed=false,shown=false,near=false
 let face,cowl,mantle
 state.guard='lite'
 function release(){
  if(!group)return
  unregister()
  scene.remove(group)
  dispose(group)
  group=face=cowl=mantle=null
 }
 async function load(){
  loading=true
  try{
   const {scene:root}=await new GLTFLoader().loadAsync(window.WATCHMAN)
   if(closed){dispose(root);return}
   group=root
   ;[face,cowl,mantle]=['Face','Cowl','Mantle'].map(name=>root.getObjectByName(name))
   if(!face||!cowl||!mantle||!root.getObjectByName('Watchman')){
    dispose(root);group=null
    throw Error('Incomplete guard')
   }
   root.position.copy(station)
   root.rotation.y=heading
   root.visible=false
   root.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=o.receiveShadow=true
    if(o!==face){o.material.side=T.DoubleSide;o.material.roughness=.97;o.material.metalness=0}
   })
   scene.add(root)
   unregister=live.register(root)
   if(!document.hidden)refresh()
  }catch(error){
   state.guard='failed'
   console.warn('Using the lightweight guard',error)
  }
 }
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return
  closed=true
  release()
 })
 /** Evaluate visibility at draw time, including a paused camera or late arrival. */
 return (camera,height,t,angle)=>{
  if(!allowed||closed)return false
  const distance=station.distanceTo(camera.position)
  const pixels=1.84*height/(2*Math.max(.1,distance)*Math.tan(camera.fov*Math.PI/360))
  near=pixels>(near?46:64)
  const wanted=layer.visible&&state.era==='castle'&&near
  if(wanted&&!loading&&!document.hidden){
   if(!capable)capable=window.performanceStats().fps>=40
   if(capable)load()
  }
  const visible=!!group&&wanted
  if(visible!==shown){
   shown=group.visible=visible
   state.guard=visible?'full':'lite'
   live.invalidate()
   refresh()
  }
  if(visible){
   face.rotation.y=cowl.rotation.y=glance(t,angle)
   mantle.scale.y=1+breath(t)*2
   face.position.y=cowl.position.y=1.51+breath(t)
  }
  return visible
 }
}
