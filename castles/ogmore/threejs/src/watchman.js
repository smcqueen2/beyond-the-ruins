import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {fitResident} from './residents.js'
import {expression} from './expression.mjs'
import {spearhead} from './equipment.js'
import {axis,plan} from './model.js'

// The boot centres share plank 17. The shaft is on plank 16.
// Rotate about the neck, never about either planted foot.
const [bridge,length]=axis(plan.bridge)
const board=j=>9.243+Math.min(0,(j-38)*length/77+3)*.113
export const station=bridge.pt(-21*length/77,-.68,board(17))
export const heading=bridge.a-Math.atan2(.13,.05)
export const butt=board(16)-board(17)
// Check the approach, hold, then look back across the bridge.
export function glance(t,angle){
 const p=t%13,at=a=>T.MathUtils.smoothstep(p,a,a+1.05)
 return .31*(at(1.6)-at(4.2))-.23*(at(7)-at(10.2))+.85*angle+.026*Math.sin(.91*t)
}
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

function fitGuard(root){
 const [face,cowl,mantle]=['Face','Cowl','Mantle'].map(name=>root.getObjectByName(name))
 if(!face||!cowl||!mantle||!root.getObjectByName('Watchman'))throw Error('Incomplete guard')
 root.position.copy(station)
 root.rotation.y=heading
 const point=spearhead()
 point.position.set(.319,2.12+butt,.313)
 point.rotation.y=.3
 root.add(point)
 const animate=expression(face,'guard')
 return (t,angle)=>{
  face.rotation.y=cowl.rotation.y=glance(t,angle)
  animate(t,0,face.rotation.y)
  mantle.scale.y=1+breath(t)*2
  face.position.y=cowl.position.y=1.51+breath(t)
 }
}

// Keep one draw per garment. The exporter tags the panels before dye shading.
// Use rest coordinates so the weave moves with the sleeves and loses contrast
// below pixel size. No UV unwrap, maps or new requests are needed.
function dress(mesh){
 const m=mesh.material
 m.side=T.DoubleSide
 m.roughness=.94
 m.metalness=0
 if(!mesh.geometry.hasAttribute('_surface'))return
 m.customProgramCacheKey=()=>'household-cloth-3'
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float _surface; varying vec4 tailoring;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    tailoring=vec4(position,_surface);`)
  shader.fragmentShader=`
   varying vec4 tailoring;
   float fleck(vec2 p){
    vec3 h=fract(p.xyx*vec3(.1031,.1073,.1099));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   float fibre(vec2 st){
    vec2 p=floor(st),u=fract(st);
    u=u*u*(3.-2.*u);
    return mix(mix(fleck(p),fleck(p+vec2(1,0)),u.x),
               mix(fleck(p+vec2(0,1)),fleck(p+1.),u.x),u.y)-.5;
   }
   // Overlapping rows of alternating tilted links. Fade to average steel
   // as the rings shrink rather than letting subpixel highlights sparkle.
   float links(vec2 st,float row,float aa){
    vec2 q=vec2(fract(st.x+row*.5)-.5,st.y-row);
    float tilt=mod(row,2.)-.5;
    q.x+=q.y*tilt*.27;
    float d=length(q*vec2(1.,.61));
    float ring=1.-smoothstep(.045,.07+aa,abs(d-.37));
    return ring*(.76+.47*q.y+.58*q.x*(2.*tilt));
   }
   `+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float kind=tailoring.w;
    float weaveRate=kind<0.5?158.0:235.0;
    vec2 thread=vec2(tailoring.x+.74*tailoring.z,tailoring.y)*weaveRate;
    vec2 fade=1.0-smoothstep(vec2(.14),vec2(.52),fwidth(thread));
    vec2 grain=sin(6.2831853*thread)*fade;
    float yarn=dot(grain,vec2(.048,.061));
    vec2 uvCloth=thread/weaveRate;
    vec2 frequency=fwidth(uvCloth);
    float grainFade=1.-smoothstep(.002,.008,max(frequency.x,frequency.y));
    float dye=fibre(uvCloth*21.)+.52*fibre(uvCloth*57.);
    float fuzz=fibre(uvCloth*332.)*grainFade;
    float glint=0.;
    if(kind<1.5){
     diffuseColor.rgb*=1.+yarn+.23*dye+.32*fuzz;
    }else if(kind<2.5){
     diffuseColor.rgb*=1.+.31*dye+.21*fuzz;
    }else if(kind>4.5 && kind<5.5){
     vec2 st=uvCloth*vec2(97.,163.);
     st.y+=.32*sin(30.*uvCloth.x+2.*sin(18.*uvCloth.y))+.14*dye;
     float row=floor(st.y);
     float aa=max(frequency.x*97.,frequency.y*163.);
     float weight=1.-smoothstep(.28,.84,aa);
     glint=(max(links(st,row,aa*.16),links(st,row+1.,aa*.16))-.43)*weight;
     diffuseColor.rgb*=max(.23,.93+glint*1.34+.26*dye);
    }else if(kind>6.5){
     diffuseColor.rgb*=1.+.18*dye+.26*fuzz;
    }else if(kind>5.5){
     diffuseColor.rgb*=1.+.34*dye+.18*fuzz;
    }`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=kind<.5?.88:kind<1.5?.76:kind<2.5?.54:kind<3.5?.33:kind<4.5?.76:kind<5.5?.51-.3*glint:kind<6.5?.36:.78;
    roughnessFactor=clamp(roughnessFactor+.12*dye,.23,1.);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=kind>4.5 && kind<6.5?.58:kind>2.5 && kind<3.5?.78:0.;`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(kind>4.5 && kind<6.5){
     normal=normalize(normal+vec3(.15*glint+.045*dye,.26*glint+.05*fuzz,0.));
    }`)
 }
}

/** Load only nearby medieval actors. One request and one failure boundary per person. */
export function detailedHousehold(scene,live,layer,refresh){
 const options=new URLSearchParams(location.search)
 const policy=options.get('residents')||options.get('guard')
 const allowed=policy==='full'||(policy!=='lite'&&location.protocol!=='file:')
 const state=document.body.dataset,loader=new GLTFLoader()
 const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere()
 let capable=policy==='full'||!live.modest,closed=false
 let eye,ratio,enabled
 function actor(id,url,fit){
  state[id]='lite'
  let group,rig,unregister,requested=false,near=false
  async function load(){
   requested=true
   let root
   try{
    root=(await loader.loadAsync(url)).scene
    if(closed){dispose(root);return}
    rig=fit(root,id)
    root.visible=false
    root.traverse(o=>{
     if(!o.isMesh)return
     o.castShadow=o.receiveShadow=true
     if(o.name!=='Face')dress(o)
    })
    unregister=live.register(root)
    group=root
    scene.add(group)
   }catch(error){
    if(root)dispose(root)
    state[id]='failed'
    console.warn('Using lightweight '+id,error)
    return
   }
   if(!document.hidden)refresh(true)
  }
  function show(value){
   if(!group||group.visible===value)return
   group.visible=value
   state[id]=value?'full':'lite'
   live.invalidate()
   refresh()
  }
  function update(position,scale){
   const pixels=ratio*scale/Math.max(.1,position.distanceTo(eye))
   near=pixels>(near?46:64)
   bounds.center.copy(position)
   bounds.center.y+=.93*scale
   bounds.radius=1.16*scale
   // Keep the guard's existing policy. Avoid fetching people behind the visitor.
   const wanted=enabled&&near&&(id==='guard'||frustum.intersectsSphere(bounds))
   if(wanted&&!requested&&!document.hidden){
    if(!capable)capable=window.performanceStats().fps>=40
    if(capable)load()
   }
   show(wanted)
   return wanted&&group?rig:null
  }
  return {
   show,update,
   place(root){
    const pose=update(root.position,root.scale.x)
    if(pose){
     group.position.copy(root.position)
     group.quaternion.copy(root.quaternion)
     group.scale.copy(root.scale)
    }
    return pose
   },
   release(){
    if(!group)return
    unregister()
    scene.remove(group)
    dispose(group)
    group=rig=null
   }
  }
 }
 const guard=actor('guard',window.RESIDENTS.watchman,fitGuard)
 const others=Object.fromEntries(['walker','carrier','shepherd'].map(id=>[id,actor(id,window.RESIDENTS[id],fitResident)]))
 const all=[guard,...Object.values(others)]
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return
  closed=true
  for(const item of all)item.release()
 })
 return {
  begin(camera,height,t,angle){
   enabled=allowed&&!closed&&layer.visible&&state.era==='castle'
   if(!enabled){
    for(const item of all)item.show(false)
    return false
   }
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   eye=camera.position
   ratio=1.84*height/(2*Math.tan(camera.fov*Math.PI/360))
   const pose=guard.update(station,1)
   if(pose)pose(t,angle)
   return !!pose
  },
  resident:(id,root)=>enabled?others[id].place(root):null
 }
}
