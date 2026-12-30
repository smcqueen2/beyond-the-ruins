import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {fitResident} from './residents.js'
import {fitCarrier} from './carrier.js'
import {expression} from './expression.mjs'
import {residentLook} from './resident-look.mjs'
import {attention} from './attention.js'
import {mantleFit} from './mantle.js'
import {panelMotion} from './panels.js'
import {partner} from './partner.js'
import {observers} from './onlookers.js'
import {practice,bladeSpring,cuts} from './drill.js'
import {spearhead,bow,arrows,sidearm,trainingSword,greatHelm,kneeCop,armGuard,upperSleeve,buckler,heater} from './equipment.js'
import {fitBoots} from './boots.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {sentry,ramparts} from './patrols.js'
import {drape} from './drape.mjs'
import {flock} from './flock.js'
import {portrait,skin,dress as finishGarment} from './resident-materials.js'
import {portraitLayer} from './portrait-light.js'

// Check the approach, hold, then look back across the bridge.
export function glance(t,angle){
 const p=t%13,at=a=>T.MathUtils.smoothstep(p,a,a+1.05)
 return .31*(at(1.6)-at(4.2))-.23*(at(7)-at(10.2))+.28*angle+.026*Math.sin(.91*t)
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

// Both sleeves are modelled along +Y. Roll them in the plane of the
// bent arm, so the elbow cup remains outside the joint as the shoulder
// turns. Rotating each piece independently from the patrol's bind pose
// can put the point of the cup in the crook of the elbow.
export function fitSleeves(guards,sleeves){
 const basis=new T.Matrix4()
 const x=new T.Vector3(),out=new T.Vector3(),cup=new T.Vector3()
 function orient(mesh,start,axis,front){
  mesh.position.copy(start)
  x.crossVectors(axis,front)
  mesh.quaternion.setFromRotationMatrix(basis.makeBasis(x,axis,front))
 }
 return (s,shoulder,elbow,{upper,forearm})=>{
  out.crossVectors(forearm,upper).multiplyScalar(s)
  // The normal is undefined on a fully straight arm. Choose a stable
  // lateral axis there, independent of the last frame or a replay seek.
  if(out.lengthSq()<1e-10){
   if(Math.abs(upper.x)<.9)out.set(s,0,0)
   else out.set(0,0,s)
   out.addScaledVector(upper,-out.dot(upper))
  }
  out.normalize()
  const i=s>0?1:0
  orient(sleeves[i],shoulder,upper,out)
  // The defence wraps round the back and the outside of the forearm.
  cup.crossVectors(out,forearm).multiplyScalar(s).addScaledVector(out,.45).normalize()
  orient(guards[i],elbow,forearm,cup)
 }
}

export function fitGuard(root,route,look){
 const [face,cowl,mantle,body]=['Face','Cowl','Mantle','Watchman'].map(name=>root.getObjectByName(name))
 if(!face||!cowl||!mantle||!body?.skeleton)throw Error('Incomplete guard')
 const joint=name=>body.skeleton.getBoneByName(name)
 const belt=joint('Belt'),hem=joint('Hem')
 const sleeve=joint('ForearmL'),grip=joint('ForearmR')
 const legs=['L','R'].map(s=>['Thigh','Calf','Boot','Arm'].map(k=>joint(k+s)))
 const fist=joint('HandR'),training=route===practice||route===partner
 const legsNow=[{},{}]
 let clothTime
 const clothPose=panelMotion(body,route.id)
 const fitChest=training?mantleFit(mantle,belt):null
 const shield=route===partner?heater():training?buckler():null
 const faceOut=new T.Vector3(0,0,1)
 const armour=training?[kneeCop(),kneeCop(),armGuard(false),armGuard(true),upperSleeve(),upperSleeve()]:null
 const sleeves=training?fitSleeves(armour.slice(2,4),armour.slice(4)):null
 if(training){
  fitBoots(body)
  // The patrol has an open, hanging left hand. Mask both original arms
  // on the practice copy only. Their replacements follow the same bone
  // frames, with closed gloves batched into the three gripped props.
  const g=body.geometry,indices=g.index.array
  const sleeveJoint=body.skeleton.bones.map(b=>/^(Arm|Forearm|Hand)[LR]$/.test(b.name))
  g.setIndex(new T.BufferAttribute(indices.filter(i=>!sleeveJoint[g.attributes.skinIndex.getX(i)]),1))
  // Mesh coordinates remain in the cut pattern frame for the mail.
  for(const {geometry} of armour.slice(2))geometry.setAttribute('cutPattern',geometry.attributes.position)
  if(route===practice){
   const helm=greatHelm()
   cowl.geometry=helm.geometry
   cowl.material=helm.material
  }
  root.add(...armour,shield)
 }
 const point=training?trainingSword():route.bow?bow():spearhead()
 const quiver=route.bow?arrows():null
 const sword=route.bow||training?null:sidearm()
 if(sword)root.add(sword)
 portrait(face,route===partner?'lookout':training?'bowman':route.portrait||route.id,look)
 if(quiver){
  root.add(quiver)
  // Pull the iron brim in to form a close cap for the archers.
  cowl.geometry=cowl.geometry.clone()
  const {position:p,_surface:surface}=cowl.geometry.attributes
  for(let i=0;i<p.count;i++){
   if(surface.getX(i)!==6)continue
   const k=T.MathUtils.smoothstep(.27-p.getY(i),0,.05)
   p.setX(i,p.getX(i)*(1-.34*k))
   p.setZ(i,p.getZ(i)*(1-.24*k))
  }
  cowl.geometry.computeVertexNormals()
 }else point.rotation.y=.3
 root.add(point)
 // The GLB uses one default material for the coif, mantle and tunic.
 // Their mail spacing and the tunic cutting pattern require distinct uniforms.
 body.material=body.material.clone()
 mantle.material=mantle.material.clone()
 if(route!==sentry){
  const dye=new T.Color(route.coat)
  const base=new T.Color(0x85442b)
  const ratio=new T.Vector3(dye.r/base.r,dye.g/base.g,dye.b/base.b)
  for(const piece of [body,mantle]){
   piece.userData.dye=ratio
   piece.userData.arms=route===practice
  }
 }
 const animate=expression(face,route.portrait||route.id,look?.focus)
 const down=new T.Vector3(0,-1,0),d=new T.Vector3()
 function segment(bone,x,h,a,b){
  bone.quaternion.setFromUnitVectors(down,d.subVectors(b,a).normalize())
  bone.position.set(-x,-h,0).applyQuaternion(bone.quaternion).add(a)
 }
 let cloth={left:0,right:0,drag:0,hang:0}
 return {
  drape(t,path){cloth=drape(t,path,route===sentry?.54:1)},
  watch(t,marks){animate(t,0,0,0,attention(face,route===partner,t,marks))},
  body(lift,lean,turn,dip,seat,t,twist,nod,carry,sway,tilt,raise,roll=0,bank=0,yawHip=0){
   clothTime=t
   const keys=body.morphTargetDictionary
   body.morphTargetInfluences[keys.LeftFold]=cloth.left
   body.morphTargetInfluences[keys.RightFold]=cloth.right
   if(!training)animate(t,0,turn,raise)
   belt.position.y=hem.position.y=lift
   belt.rotation.set(0,yawHip*.6,bank*.56)
   belt.position.set(.99*Math.sin(bank*.56)+sway,lift,0)
   hem.position.x=sway*.5+cloth.drag
   hem.rotation.y=-.5*twist+(training?-.26:.44)*cloth.hang
   // The two folds release separately after the knees pass. Centre
   // the small lift at the hip so it never displaces the waistband.
   if(training){
    const rise=Math.min(.053,.14*Math.abs(cloth.hang)+.014*Math.abs(cloth.left-cloth.right))
    hem.scale.y=1-rise
    hem.position.y+=.92*rise
   }
   hem.scale.z=1
   mantle.position.y=1.04+lift
   mantle.position.x=sway
   mantle.rotation.z=roll+sway*.5
   mantle.rotation.x=lean-.025
   mantle.rotation.y=twist
   mantle.scale.y=1+breath(t)*2
   face.rotation.set(nod,turn,roll*.36)
   cowl.quaternion.copy(face.quaternion)
   face.position.y=cowl.position.y=1.51+lift+breath(t)
   face.position.x=cowl.position.x=sway*.76-.44*roll
   face.position.z=cowl.position.z=(lean-.025)*.47
   if(training){
    // Keep the coif centred on the collar through the deep recovery.
    face.position.set(0,.47,0).applyQuaternion(mantle.quaternion).add(mantle.position)
    face.position.y+=breath(t)
    cowl.position.copy(face.position)
   }
   const reach=route.bow?0:.902
   point.rotation.x=tilt
   point.position.set(.319,1.218+carry+reach*Math.cos(tilt),.313+reach*Math.sin(tilt))
   if(sword){
    sword.position.set(-.231+sway,.941+lift,-.129)
    sword.rotation.set(.49-.42*twist+cloth.hang,.14,-.19)
   }
   if(quiver){
    quiver.position.x=sway
    quiver.position.y=lift
    quiver.rotation.y=-.28*twist+.37*cloth.hang
   }
  },
  side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,waving,slope){
   const [thigh,calf,boot,arm]=legs[s>0?1:0],x=.108*s
   segment(thigh,x,.84,hip,knee)
   segment(calf,x,.44,knee,ankle)
   boot.rotation.set(pitch+(slope?.pitch||0),pivot,slope?.bank||0,'YXZ')
   boot.position.set(-x,-.083,0).applyQuaternion(boot.quaternion).add(ankle)
   hem.scale.z=Math.max(hem.scale.z,1+Math.max(0,knee.z-.08)*1.65)
   const panel=body.morphTargetDictionary[s<0?'LeftStep':'RightStep']
   body.morphTargetInfluences[panel]=T.MathUtils.smoothstep(knee.z,.115,.315)
   if(training){
    if(s<0){
     shield.position.copy(hand)
     shield.quaternion.setFromUnitVectors(faceOut,waving.normal)
    }
    const plate=armour[s>0?1:0]
    plate.position.copy(knee)
    plate.quaternion.copy(calf.quaternion)
   }
   const leg=legsNow[s>0?1:0]
   leg.hip=hip
   leg.knee=knee
   if(s>0)clothPose(clothTime,legsNow,armour)
   if(training||s>0){
    function rotate(bone,offset,direction,origin,position){
     bone.quaternion.setFromUnitVectors(offset.normalize(),direction)
     bone.position.copy(origin).negate().applyQuaternion(bone.quaternion).add(position)
    }
    const v=(...p)=>new T.Vector3(...p)
    rotate(arm,v(.071*s,-.295,.025),waving.upper,v(.177*s,1.397,0),shoulder)
    rotate(s>0?grip:sleeve,s>0?v(.06,.098,.233):v(.018,-.316,.098),
     waving.forearm,v(.248*s,1.102,.025),elbow)
    if(training){
     sleeves(s,shoulder,elbow,waving)
     fitChest(s,shoulder,waving.upper)
    }
    if(s>0){
     fist.quaternion.copy(waving.rotation)
     fist.position.set(-.308,-1.20,-.258).applyQuaternion(fist.quaternion).add(waving.wrist)
     if(route===sentry||route.portrait)point.position.x=hand.x
     if(training||route.bow){
      if(training)point.morphTargetInfluences[0]=bladeSpring(clothTime,route===partner)
      point.quaternion.copy(fist.quaternion)
      point.position.copy(hand)
     }
    }
   }else{
    arm.quaternion.copy(waving.upper)
    arm.position.copy(waving.armShift)
    sleeve.quaternion.copy(waving.lower)
    sleeve.position.copy(waving.sleeveShift)
   }
  }
 }
}

export {steelLight,skin} from './resident-materials.js'
export function dress(mesh,look){finishGarment(mesh,look,cuts)}

/** Stream each resident independently. The soldiers share a guard file. */
export function detailedHousehold(scene,live,layer,refresh,sharePortrait){
 const options=new URLSearchParams(location.search)
 const policy=options.get('residents')||options.get('guard')
 const allowed=policy==='full'||(policy!=='lite'&&location.protocol!=='file:')
 const state=document.body.dataset,loader=new GLTFLoader()
 const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere()
 let capable=policy==='full'||!live.modest,closed=false
 let eye,ratio,enabled,subject,localLight,closePixels
 const motion=document.getElementById('motion')
 let guards
 let pasture,removePasture
 state.flock='lite'
 function showPasture(show){
  if(show&&!pasture){
   pasture=flock()
   pasture.group.visible=false
   scene.add(pasture.group)
   removePasture=live.register(pasture.group)
  }
  if(!pasture||pasture.group.visible===show)return
  pasture.group.visible=show
  state.flock=show?'full':'lite'
  live.invalidate()
 }
 function actor(id,url,fit,route){
  state[id]='lite'
  let group,rig,unregister,requested=false,near=false
  async function load(){
   requested=true
   let root
   try{
    if(route){
     // One request and one set of source textures for the garrison.
     // Each clip drives its own skeleton, face weights and equipment.
     if(!guards){
      guards=loader.loadAsync(url)
      sharePortrait?.(url,guards)
     }
     root=clone((await guards).scene)
    }else root=(await loader.loadAsync(url)).scene
    if(closed){dispose(root);return}
    rig=fit(root,route||id,residentLook)
    if(id==='carrier')fitCarrier(root,rig)
    root.visible=false
    root.traverse(o=>{
     if(!o.isMesh)return
     o.castShadow=o.receiveShadow=true
     // The onlookers are behind the portrait plane. Give them the
     // regular sun and sole shadows without duplicating the close pass.
     if(!route?.portrait)o.layers.enable(portraitLayer)
     if(o.name==='Face')skin(o,!!route,residentLook)
     else dress(o,residentLook)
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
   const distance=position.distanceTo(eye)
   const pixels=ratio*scale/Math.max(.1,distance)
   // The tour starts across the ditch, about 25 m from the gate.
   near=pixels>(id==='guard'?(near?21:30):(near?46:64))
   bounds.center.copy(position)
   bounds.center.y+=.93*scale
   bounds.radius=1.16*scale
   const wanted=enabled&&near&&frustum.intersectsSphere(bounds)
   if(wanted&&!requested&&!document.hidden){
    if(!capable)capable=window.performanceStats().fps>=40
    const lesson=id==='drill'||id==='partner'
    const paired=lesson&&(subject==='drill'||subject==='partner')
    if(capable||subject===id||paired||route?.portrait)load()
    else if(state.mode==='flight'&&motion?.getAttribute('aria-pressed')==='false'&&
            !navigator.connection?.saveData&&(navigator.deviceMemory??4)>2){
     // Paused flight has no sustained frame rate. Resolve only the figure
     // being approached, before it fills the frame. Treat a drill as one pair.
     const range=lesson?Math.hypot(eye.x-7.47,eye.y-9.82,eye.z+2.67):distance
     if(range<8.5&&ratio*scale>closePixels*range)load()
    }
   }
   show(wanted)
   return wanted&&group?rig:null
  }
  return {
   show,update,
   place(root){
    const pose=update(root.position,root.scale.x)
    if(pose){
     // Keep the selected figures out of the castle's cached shadow.
     // Their high-resolution silhouettes are drawn after the cache.
     const local=localLight&&(id===subject||(id==='partner'&&subject==='drill')||(id==='drill'&&subject==='partner'))
     if(group.userData.localLight!==local){
      group.userData.localLight=local
      group.traverse(o=>{if(o.isMesh)o.castShadow=!local})
      live.invalidate()
      refresh()
     }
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
 const guardsById=Object.fromEntries([sentry,...ramparts,practice,partner,...observers].map(route=>
  [route.id,actor(route.id,window.RESIDENTS.watchman,fitGuard,route)]))
 const others=Object.fromEntries(['walker','carrier','shepherd'].map(id=>[id,actor(id,window.RESIDENTS[id],fitResident)]))
 const all=[...Object.values(guardsById),...Object.values(others)]
 const soldier=(id,root)=>guardsById[id].place(root)
 const lane=observers.filter(route=>!route.bow),yard=observers.filter(route=>route.bow)
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return
  closed=true
  for(const item of all)item.release()
  if(pasture){
   removePasture()
   scene.remove(pasture.group)
   for(const mesh of pasture.group.children)mesh.dispose()
   dispose(pasture.group)
  }
 })
 return {
  get graze(){return pasture?.group.visible?pasture.pose:null},
  begin(camera,height,featured,close=false){
   localLight=close
   subject=(featured==='helm'||featured==='exchange'||featured==='lesson')?'drill':featured==='watchman'?'guard':featured==='flock'?'shepherd':featured
   enabled=allowed&&!closed&&layer.visible&&state.era==='castle'
   // Optional background parts use the same request as the lesson.
   // Keep one extra actor on modest GPUs and none on the lite path.
   const drill=(subject==='drill'||subject==='partner')&&
    Math.hypot(camera.position.x-7.47,camera.position.z+2.67)<12
   const modest=live.modest&&policy!=='full'
   soldier.observers=enabled&&drill?(modest?(featured==='helm'?lane:yard):observers):null
   for(const route of observers)if(!soldier.observers?.includes(route))guardsById[route.id].show(false)
   if(!enabled){
    for(const item of all)item.show(false)
    showPasture(false)
    return false
   }
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   eye=camera.position
   closePixels=Math.max(84,height*.15)
   ratio=1.84*height/(2*Math.tan(camera.fov*Math.PI/360))
   bounds.center.set(-26,8.65,16.5)
   bounds.radius=2.9
   const range=pasture?.group.visible?17:13
   showPasture((capable||subject==='shepherd')&&eye.distanceTo(bounds.center)<range&&frustum.intersectsSphere(bounds))
   return soldier
  },
  resident:(id,root)=>enabled?others[id].place(root):null
 }
}
