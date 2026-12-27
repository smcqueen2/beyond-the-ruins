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
import {tex} from './model.js'
import {portraitLayer} from './portrait-light.js'

export const steelLight={value:0}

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

// The gaze key moves only the eyeballs. Derive the mask once from its
// displacement so the wet highlight follows the eyes beneath the eyelids.
function skin(face,helmet,look){
 const geometry=face.geometry
 if(!geometry.hasAttribute('cornea')){
  const gaze=geometry.morphAttributes.position[face.morphTargetDictionary.Left]
  const eye=new T.BufferAttribute(new Float32Array(gaze.count),1)
  for(let i=0;i<gaze.count;i++)
   eye.setX(i,Math.hypot(gaze.getX(i),gaze.getY(i),gaze.getZ(i))>.00004?1:0)
  geometry.setAttribute('cornea',eye)
 }
 const m=face.material,prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+(look?'-skin-2':'-skin')
 m.onBeforeCompile=(shader,renderer)=>{
  prepare.call(m,shader,renderer)
  shader.uniforms.brim={value:helmet?1:0}
  if(look)return look.skin(shader,tex,steelLight)
  shader.vertexShader='attribute float cornea; varying vec2 complexion;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\ncomplexion=vec2(cornea,position.y);')
  shader.fragmentShader='uniform float brim; varying vec2 complexion;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float eye=smoothstep(.35,.85,complexion.x);
    roughnessFactor=mix(max(.43,roughnessFactor),.18,eye);
    float shade=brim*smoothstep(.157,.238,complexion.y);
    diffuseColor.rgb*=mix(vec3(1.045,1.,.983),vec3(.66,.68,.74),shade);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 view=normalize(vViewPosition);
    float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
    vec3 halfSky=normalize(view+normalize(vec3(-.46,.68,.65)));
    float sky=pow(max(dot(normal,halfSky),0.),155.);
    outgoingLight+=eye*(.83*sky+.064*rim)*vec3(.91,.96,1.);
    outgoingLight+=(1.-eye)*diffuseColor.rgb*(.065+rim*.18)*vec3(1.,.55,.38);
    #include <opaque_fragment>`)
 }
}

function portrait(face,id,look){
 const options={
  guard:[.88,.15,0x482f24],lookout:[.93,.62,0x7b6957],
  archer:[.20,0,0x735138],bowman:[.68,.08,0x783f25],sentry:[.95,.8,0x423025]
 }
 const [density,grey,hair]=options[id]
 if(id!=='guard')face.morphTargetInfluences[face.morphTargetDictionary[id]]=1
 const m=face.material=face.material.clone()
 m.customProgramCacheKey=()=>'garrison-portrait'
 m.onBeforeCompile=shader=>{
  shader.uniforms.hairTint={value:new T.Color(hair)}
  shader.uniforms.beard={value:new T.Vector2(density,grey)}
  shader.vertexShader='varying vec3 restFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nrestFace=position;')
  shader.fragmentShader=`
   varying vec3 restFace;
   uniform vec3 hairTint;
   uniform vec2 beard;
   float whisker(vec2 uv){
    vec3 p=fract(uv.xyx*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 q=restFace*1000.;
   float x=abs(q.x),y=q.y;
${look?.beard??`   float line=83.+.92*x+4.*sin(x*.08);
   float chin=1.-smoothstep(line-6.,line+4.,y);
   float mouth=smoothstep(21.,31.,length(vec2(x,(y-102.)*2.3)));
   float lip=1.-smoothstep(3.,7.,abs(y-115.+.39*x));
   lip*=smoothstep(0.,5.,x)*(1.-smoothstep(22.,31.,x));
   float mask=max(chin*mouth,lip)*smoothstep(41.,87.,q.z);
   vec2 uv=vec2(x+.25*y+.8*sin(y*.4),y*.27)*1.75;
   float strand=whisker(floor(uv));
   float coverage=1.-smoothstep(.8,3.,length(fwidth(uv)));
   strand=mix(.5,strand,coverage);
   vec3 tint=mix(hairTint,vec3(.41,.34,.29),beard.y*strand*strand);
   diffuseColor.rgb=mix(diffuseColor.rgb,tint*(.55+.78*strand),
    mask*beard.x*(.52+.46*strand));`}
  `)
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
 if(training){
  fitBoots(body)
  // The patrol has an open, hanging left hand. Mask both original arms
  // on the practice copy only. Their replacements follow the same bone
  // frames, with closed gloves batched into the three gripped props.
  const g=body.geometry,indices=g.index.array
  const sleeveJoint=body.skeleton.bones.map(b=>/^(Arm|Forearm|Hand)[LR]$/.test(b.name))
  g.setIndex(new T.BufferAttribute(indices.filter(i=>!sleeveJoint[g.attributes.skinIndex.getX(i)]),1))
  // Use the authored sleeve frame for roll, including a straight elbow.
  const v=(...p)=>new T.Vector3(...p)
  for(const s of [-1,1]){
   const align=(piece,axis)=>{
    axis.normalize()
    const cross=v().crossVectors(axis,v(s,0,0)).normalize()
    // Keep longitudinal coordinates for the rows of mail.
    piece.geometry.setAttribute('cutPattern',piece.geometry.attributes.position.clone())
    piece.geometry.applyMatrix4(new T.Matrix4().makeBasis(cross,axis,v().crossVectors(cross,axis)))
   }
   align(armour[s>0?3:2],s>0?v(.06,.098,.233):v(.018,-.316,.098))
   align(armour[s>0?5:4],v(.071*s,-.295,.025))
  }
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
     const guard=armour[s>0?3:2]
     guard.position.copy(elbow)
     guard.quaternion.copy((s>0?grip:sleeve).quaternion)
     const upper=armour[s>0?5:4]
     upper.position.copy(shoulder)
     upper.quaternion.copy(arm.quaternion)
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

// Keep one draw per garment. The exporter tags the panels before dye shading.
// Use rest coordinates so the weave moves with the sleeves and loses contrast
// below pixel size. No UV unwrap, maps or new requests are needed.
function dress(mesh,look){
 const m=mesh.material
 m.side=T.DoubleSide
 m.roughness=.94
 m.metalness=0
 if(!mesh.geometry.hasAttribute('_surface'))return
 const dynamic=mesh.geometry.hasAttribute('cutPattern')
 m.customProgramCacheKey=()=>look?(dynamic?'practice-panels-2':'household-cloth-6'):(dynamic?'practice-panels':'household-cloth-5')
 m.onBeforeCompile=shader=>{
  shader.uniforms.steelProbe={value:tex['ward-steel']}
  shader.uniforms.steelLight=steelLight
  shader.uniforms.woodFace={value:mesh.name==='Heater'?1:0}
  shader.uniforms.outfit={value:mesh.name==='Watchman'?1:mesh.name==='Garment'?2:0}
  shader.uniforms.mailRows={value:mesh.name==='Mantle'?96:mesh.name==='Cowl'?66:mesh.name==='UpperSleeve'?38:mesh.name==='ArmGuard'?34:0}
  shader.uniforms.insignia={value:mesh.userData.arms?1:0}
  shader.uniforms.woolDye={value:mesh.userData.dye||new T.Vector3(1,1,1)}
  shader.vertexShader='attribute float _surface; varying vec4 tailoring;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    tailoring=vec4(${dynamic?'cutPattern':'position'},_surface);`)
  if(dynamic)shader.vertexShader='attribute vec3 cutPattern;\n'+shader.vertexShader
  shader.fragmentShader=(look?.header??`
   uniform sampler2D steelProbe;
   uniform float steelLight;`)+`
   uniform vec3 woolDye;
   uniform float insignia,outfit,mailRows,woodFace;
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
   // Each nick has a narrow shadow and a torn, lighter lip.
   float nick(vec2 p,vec2 dir,float fray,float px){
    float along=dot(p,dir);
    float across=dot(p,vec2(dir.y,-dir.x))+.004*fray;
    float end=1.-smoothstep(.018,.063,abs(along));
    return end*(1.-smoothstep(.001,.004+px,abs(across)))*(across<-.0008?-.6:1.);
   }
   // Overlapping rows of alternating tilted links. Fade to average steel
   // as the rings shrink rather than letting subpixel highlights sparkle.
${look?.links??`   float links(vec2 st,float row,float aa){
    vec2 q=vec2(fract(st.x+row*.5)-.5,st.y-row);
    float tilt=mod(row,2.)-.5;
    q.x+=q.y*tilt*.27;
    float d=length(q*vec2(1.,.61));
    float bevel=d-.37;
    float ring=1.-smoothstep(max(.003,.074-aa),.095+aa,abs(bevel));
    float wire=1.-smoothstep(.0,.056+aa,abs(bevel+.028));
    return ring*(.54+.36*wire+.53*q.y+.68*q.x*(2.*tilt));
   }`}
   `+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float kind=tailoring.w;
    if(kind<.5 && vColor.r>vColor.g*2.)diffuseColor.rgb*=woolDye;
    if(insignia>.5 && kind<.5 && vColor.r>vColor.g*2.){
     // Double bend with a small pierced gold lozenge. Work in the
     // cloth's rest space so the stitching stays on the folds.
     vec2 p=tailoring.xy;
     float diagonal=p.y-.167-.62*p.x;
     float thread=abs(abs(diagonal)-.039)-.017;
     float badge=abs(abs(p.x+.103)+abs(p.y-.216)-.036)-.012;
     float edge=min(thread,badge);
     float blur=max(.001,fwidth(edge));
     float trim=1.-smoothstep(-blur,blur,edge);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.46,.147)*(.76+vColor.r),trim);
    }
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
    // Dirt gathers along the boot edge and lower wool facing. Fade the
    // fine splashes in the distance. Use garment coordinates only.
    float wear=0.;
    if(outfit>.5 && tailoring.y<.85){
     float cuff=outfit<1.5?.54:.32;
     float level=tailoring.y+.065*dye+.018*fuzz;
     float soil=kind<1.5?1.-smoothstep(cuff-.03,cuff+.125,level):
       (kind<2.5?1.-smoothstep(.02,.187,level):0.);
     float spots=smoothstep(.24,.53,dye+.47*fuzz)*grainFade;
     wear=soil*(.25+.56*spots);
    }
${look?.cloth??`    float glint=0.;
    if(kind<1.5){
     diffuseColor.rgb*=1.+yarn+.23*dye+.32*fuzz;
`}     // The belt compresses the wool. The drape opens out below it.
     if(outfit==1. && kind<.5){
      float bind=tailoring.y-.957;
      float seam=abs(bind+.009*dye);
      float tuck=sin(98.*tailoring.x+32.*abs(bind)+2.7*dye);
      diffuseColor.rgb*=1.-.32*exp(-25.*seam)+.19*tuck*exp(-8.*seam);
     }
     // Woven lozenges on the lower facing. Suppress details below a pixel.
     if(kind<.5 && vColor.r>vColor.g*2. && tailoring.y>.56 && tailoring.y<.597){
      float u=atan(tailoring.x,tailoring.z)*9.55;
      float band=abs(fract(u)-.5)+abs(tailoring.y-.578)*26.;
      float aa=clamp(fwidth(band),.06,.32);
      float thread=1.-smoothstep(.052,.052+aa,abs(band-.36));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.35,.11),thread*.75);
     }
    }else if(kind<2.5){
${look?.hide??`     diffuseColor.rgb*=1.+.31*dye+.21*fuzz;`}
    }else if(kind>4.5 && kind<5.5){
     // Wrap rows around the coif and shoulders in bind space. Use
     // whole link counts and unwrap the derivative at the rear seam.
     vec2 st=uvCloth*vec2(76.,123.);
     if(mailRows>0.){
      float bearing=atan(tailoring.x,tailoring.z);
      st.x=bearing*mailRows/6.2831853;
      st.y+=.28*sin(7.*bearing)+.11*cos(13.*bearing);
     }
     st.y+=.32*sin(30.*uvCloth.x+2.*sin(18.*uvCloth.y))+.14*dye;
     vec2 dx=dFdx(st),dy=dFdy(st);
     if(mailRows>0.){
      dx.x-=mailRows*round(dx.x/mailRows);
      dy.x-=mailRows*round(dy.x/mailRows);
     }
     float span=max(length(dx),length(dy));
     float row=floor(st.y);
${look?.mail??`     float aa=min(.18,.24*span);
     float weight=1.-smoothstep(.31,.81,span);
     glint=(max(links(st,row,aa),links(st,row+1.,aa))-.48)*weight;
     diffuseColor.rgb*=max(.22,.99+glint*1.43+.26*dye);`}
    }else if(kind>6.5){
     diffuseColor.rgb*=1.+.18*dye+.26*fuzz;
    }else if(kind>5.5){
     // Scratches along the steel, with subpixel contrast suppression.
     vec2 cut=vec2(uvCloth.x+.17*uvCloth.y,uvCloth.y);
     float line=fibre(cut*vec2(17.,487.));
     float scrape=smoothstep(.245,.46,line)*grainFade;
${look?.steel??`     diffuseColor.rgb*=.78+.34*dye+.18*fuzz+.37*scrape;`}
     wear=.32*scrape;
    }
    if(woodFace>.5 && tailoring.z>.080 && kind<2.5){
     vec2 q=tailoring.xy;
     float px=max(frequency.x,frequency.y);
     float damage=0.;
     // Reflect the measured ward X into the instructor's local frame.
     ${cuts.map(([,x,y],i)=>'damage+=nick(q-vec2('+(-x)+','+y+'),vec2('+['.57,-.82','.86,.51','.41,-.91','-.66,-.75'][i]+'),dye+fuzz,px);').join(' ')}
     float split=fibre(vec2(q.x*184.,q.y*9.)+dye);
     float chip=smoothstep(.22,.56,split+.4*fuzz)*grainFade;
     diffuseColor.rgb*=1.+.27*split+.16*dye-.3*chip;
     float scar=damage*(1.-smoothstep(.003,.014,px));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.381,.202,.081),max(scar,0.));
     diffuseColor.rgb*=1.+min(scar,0.);
     wear=chip+abs(scar);
    }
    if(outfit>.5 && kind<2.5){
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.182,.098,.043)*(.86+dye),wear);
    }`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
${look?.roughness??`    roughnessFactor=kind<.5?.88:kind<1.5?.76:kind<2.5?.54:kind<3.5?.33:kind<4.5?.76:kind<5.5?.49-.36*glint:kind<6.5?.36:.78;`}
    roughnessFactor=clamp(roughnessFactor+.12*dye+.16*wear,.23,1.);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=kind>4.5 && kind<6.5?.58:kind>2.5 && kind<3.5?.78:0.;`)
  if(look)return look.finish(shader)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    if(kind>5.5 && kind<6.5){
     vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     // Two local panoramas per light, captured inside the ward and
     // above the wall. Filter horizontally across the longitude seam
     // but leave enough vertical margin to exclude the adjacent strip.
     vec3 world=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
     float station=step(13.,world.y);
     float longitude=atan(skyRay.z,skyRay.x)/6.2831853+.5;
     float latitude=clamp(.5-asin(clamp(skyRay.y,-1.,1.))/3.1415926,.053,.947);
     vec2 place=vec2(longitude,1.-(4.*station+steelLight+latitude)/8.);
     float blur=clamp(roughnessFactor*7.-1.74,.1,2.2);
     vec3 reflection=textureLod(steelProbe,place,blur).rgb*2.;
     float grazing=1.-max(dot(normal,normalize(vViewPosition)),0.);
     float rim=pow(clamp(grazing,0.,1.),3.);
     outgoingLight+=reflection*(.39+.48*rim+.082*dye)*vec3(.91,.955,1.);
    }
    #if NUM_DIR_LIGHTS > 0
    if(kind<1.5 || (kind>4.5 && kind<6.5)){
     vec3 V=normalize(vViewPosition);
     vec3 L=directionalLights[0].direction;
     float rim=pow(1.-clamp(dot(V,normal),0.,1.),3.);
     float sheen=kind<1.5?.046:.078;
     float sunward=smoothstep(-.15,.92,dot(normal,L));
     outgoingLight+=directionalLights[0].color*sheen*sunward*rim;
    }
    #endif
    if(kind>4.5 && kind<5.5){
     outgoingLight+=vec3(.081,.091,.102)*max(0.,glint)*(.8+.3*dye);
    }
    #include <opaque_fragment>`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(kind>4.5 && kind<6.5){
     // Hammer marks and lines follow the steel as the wearer turns.
     vec3 variation=vec3(.15*glint+.082*dye,.26*glint+.043*fuzz,.045*dye);
     normal=normalize(normal+mat3(viewMatrix)*variation);
    }`)
 }
}

/** Stream each resident independently. The soldiers share a guard file. */
export function detailedHousehold(scene,live,layer,refresh){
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
     guards??=loader.loadAsync(url)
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
