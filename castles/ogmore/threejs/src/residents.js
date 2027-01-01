import * as T from 'three'
import {drape} from './drape.mjs'
import {expression} from './expression.mjs'
import {provisions} from './equipment.js'
import {cue} from './gestures.js'
import {tunic} from './tunic.js'
import {residentSleeves} from './resident-sleeves.js'

const sides=['L','R']
const bind=(x,y)=>new T.Vector3(-x,-y,0)
const down=new T.Vector3(0,-1,0)

/** Pose the fitted wool, hood and Rocketbox head from the lightweight actor's targets. */
export function fitResident(group,id,look){
 const face=group.getObjectByName('Face'),body=group.getObjectByName('Garment')
 const skeleton=body?.skeleton
 const joint=name=>{
  const bone=skeleton?.getBoneByName(name)
  if(!bone)throw Error('Missing joint '+name)
  return bone
 }
 if(!face?.isMesh)throw Error('Missing resident face')
 const animate=expression(face,id,look?.focus)
 const basket=id==='carrier'?provisions():null
 if(basket)group.add(basket)
 const wool=basket?null:tunic(body),pose=[{},{}]
 const sleeves=residentSleeves(body,!!basket)
 // The actor moves inside the original bind sphere when kneeling.
 body.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.23)
 const head=joint('Head'),torso=joint('Torso'),belt=joint('Belt'),skirt=joint('Skirt'),hem=joint('Hem')
 const leg=sides.map(s=>['Thigh','Calf','Boot','Upper','Lower','Hand'].map(k=>joint(k+s)))
 const delta=new T.Vector3(),offset=new T.Vector3(),wrist=new T.Vector3()
 const neck=bind(0,1.51),waist=bind(0,1.015)
 const axis=new T.Vector3(),cross=new T.Vector3(),basis=new T.Matrix4()
 function segment(bone,x,y,length,a,b,hinge){
  delta.subVectors(b,a)
  bone.scale.y=delta.length()/length
  delta.normalize()
  if(hinge){
   // Carry the bend plane through the seam. The shortest arc from
   // vertical otherwise makes the cuff spin as the hand rises to the cap.
   cross.crossVectors(delta,hinge)
   bone.quaternion.setFromRotationMatrix(basis.makeBasis(hinge,delta.negate(),cross))
  }else bone.quaternion.setFromUnitVectors(down,delta)
  bone.position.set(-x,-y*bone.scale.y,0).applyQuaternion(bone.quaternion).add(a)
 }
 let cloth={left:0,right:0,drag:0,hang:0}
 let pet=0,touch=0,time
 return {
  drape(t,path){cloth=drape(t,path,basket?.3:1)},
  basket,
  body(lift,lean,turn,dip=0,seat=0,t=0,twist=0,nod=0,carry=0,sway=0,tilt=0,raise=0,roll=0,bank=0,yawHip=0){
   animate(t,dip,turn)
   time=t
   pet=id==='shepherd'?cue(t%25,8.07,8.91,10.12,10.83):0
   touch=id==='walker'?cue(t%25.4,18.38,19.32,19.9,20.92):0
   if(basket&&body.morphTargetDictionary?.Gather!==undefined){
    const keys=body.morphTargetDictionary
    body.morphTargetInfluences[keys.Gather]=dip
    const phase=t%14
    body.morphTargetInfluences[keys.Settle]=Math.sin(Math.PI*dip)**2*.6+
     .36*Math.exp(-(((phase-10.2)/.46)**2))
   }
   belt.rotation.set(0,yawHip*.58,bank*.54)
   belt.position.set(sway+Math.sin(bank*.54),lift,seat)
   // Gather the hem over the knees while bending to put the basket down.
   skirt.position.set(sway,lift,seat)
   hem.position.set(.55*sway+cloth.drag,lift+.42*dip,.15*dip+.013*(cloth.left+cloth.right))
   hem.scale.set(1+.36*dip,1-.39*dip,1+.21*dip)
   hem.rotation.y=-.46*twist+.63*cloth.hang
   torso.rotation.set(lean,twist,roll+.49*sway)
   torso.position.copy(waist).applyQuaternion(torso.quaternion)
   torso.position.x+=sway
   torso.position.y+=1.015+lift
   torso.position.z+=seat
   face.position.copy(neck).negate().applyQuaternion(torso.quaternion).add(torso.position)
   face.rotation.set(lean*.56+nod,turn,roll*.36)
   head.quaternion.copy(face.quaternion)
   head.position.copy(neck).applyQuaternion(head.quaternion).add(face.position)
  },
  side(sign,hip,knee,ankle,shoulder,elbow,hand,pivot=0,arc=0,lift=0,pitch=0,sole,grip){
   const [thigh,calf,boot,upper,lower,palm]=leg[sign>0?1:0]
   const x=sign*.108,a=sign*.207
   if(basket)hem.scale.z=Math.max(hem.scale.z,Math.min(1.44,.84+2.9*knee.z))
   else{
    const side=pose[sign>0?1:0]
    side.hip=hip
    side.knee=knee
    side.elbow=elbow
    side.shoulder=shoulder
    if(sign>0)wool(time,pose,cloth)
   }
   segment(thigh,x,.84,.41,hip,knee)
   segment(calf,x,.43,.35,knee,ankle)
   boot.rotation.set(pitch+(sole?.pitch||0),pivot,sole?.bank||0,'YXZ')
   boot.position.copy(ankle).sub(offset.set(x,.08,0).applyQuaternion(boot.quaternion))
   if(basket&&grip)wrist.copy(hand)
   else wrist.subVectors(elbow,hand).setLength(.058).add(hand)
   const plane=basket?null:axis.crossVectors(offset.subVectors(wrist,elbow),delta.subVectors(elbow,shoulder)).normalize()
   segment(upper,a,1.39,.3,shoulder,elbow,plane)
   segment(lower,a,1.09,.28,elbow,wrist,plane)
   sleeves(sign,time,shoulder,elbow,wrist)
   palm.quaternion.copy((basket&&grip)||lower.quaternion)
   if(!basket){
    // Rest beside the thigh, turn the fingers over the fleece, or
    // bring them to the wool brim. Keep the wrist seated in the cuff.
    palm.rotateY(-sign*1.11+(sign>0?1.56*touch-1.93*pet:0))
    if(sign>0)palm.rotateX(.36*pet)
   }
   palm.position.set(-a,-.813,0).applyQuaternion(palm.quaternion).add(wrist)
  }
 }
}
