import * as T from 'three'
import {drape} from './drape.mjs'
import {expression} from './expression.mjs'
import {provisions} from './equipment.js'

const sides=['L','R']
const bind=(x,y)=>new T.Vector3(-x,-y,0)
const down=new T.Vector3(0,-1,0)
const up=new T.Vector3(0,1,0)

/** Pose the fitted wool, hood and Rocketbox head from the lightweight actor's targets. */
export function fitResident(group,id){
 const face=group.getObjectByName('Face'),body=group.getObjectByName('Garment')
 const skeleton=body?.skeleton
 const joint=name=>{
  const bone=skeleton?.getBoneByName(name)
  if(!bone)throw Error('Missing joint '+name)
  return bone
 }
 if(!face?.isMesh)throw Error('Missing resident face')
 const animate=expression(face,id)
 const basket=id==='carrier'?provisions():null
 if(basket)group.add(basket)
 // The actor moves inside the original bind sphere when kneeling.
 body.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.23)
 const head=joint('Head'),torso=joint('Torso'),belt=joint('Belt'),skirt=joint('Skirt'),hem=joint('Hem')
 const leg=sides.map(s=>['Thigh','Calf','Boot','Upper','Lower','Hand'].map(k=>joint(k+s)))
 const delta=new T.Vector3(),offset=new T.Vector3(),wrist=new T.Vector3()
 const neck=bind(0,1.51),waist=bind(0,1.015)
 function segment(bone,x,y,length,a,b){
  delta.subVectors(b,a)
  bone.scale.y=delta.length()/length
  bone.quaternion.setFromUnitVectors(down,delta.normalize())
  bone.position.set(-x,-y*bone.scale.y,0).applyQuaternion(bone.quaternion).add(a)
 }
 let cloth={left:0,right:0,drag:0,hang:0}
 return {
  drape(t,path){cloth=drape(t,path,basket?.3:1)},
  basket,
  body(lift,lean,turn,dip=0,seat=0,t=0,twist=0,nod=0,carry=0,sway=0,tilt=0,raise=0,roll=0,bank=0,yawHip=0){
   animate(t,dip,turn)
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
  side(sign,hip,knee,ankle,shoulder,elbow,hand,pivot=0,arc=0,lift=0,pitch=0){
   const [thigh,calf,boot,upper,lower,palm]=leg[sign>0?1:0]
   const x=sign*.108,a=sign*.207
   // Open the hem on the leading knee without moving the waistband.
   hem.scale.z=Math.max(hem.scale.z,Math.min(1.44,.84+2.9*knee.z))
   segment(thigh,x,.84,.41,hip,knee)
   segment(calf,x,.43,.35,knee,ankle)
   boot.rotation.set(pitch,pivot,0,'YXZ')
   boot.position.copy(ankle).sub(offset.set(x,.08,0).applyQuaternion(boot.quaternion))
   wrist.subVectors(elbow,hand).setLength(.058).add(hand)
   segment(upper,a,1.39,.3,shoulder,elbow)
   segment(lower,a,1.09,.28,elbow,wrist)
   palm.quaternion.setFromUnitVectors(up,delta.negate())
   palm.position.set(-a,-.813,0).applyQuaternion(palm.quaternion).add(wrist)
  }
 }
}
